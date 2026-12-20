import { useState } from 'react';
import { View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { monthBooks, parseMonthFile, type MonthProblem, type ParsedMonth } from '@lumen/core';
import { replaceMonth } from './api';
import { loadBooks } from './bible';
import { storedFromDay, type DayRow } from './calendar-state';
import { Button, Card, Text } from './ui';

export function monthLabel(month: string, language: string): string {
  const [y, m] = month.split('-').map(Number) as [number, number];
  return new Date(y, m - 1, 1, 12).toLocaleDateString(language, { month: 'long', year: 'numeric' });
}

/** One problem as a sentence, with the day and line it is on. */
export function useProblemText() {
  const { t, i18n } = useTranslation();
  return (p: MonthProblem) => {
    const day = p.day
      ? new Date(`${p.day}T12:00:00`).toLocaleDateString(i18n.language, {
          day: 'numeric',
          month: 'long',
        })
      : '';
    const where =
      day && p.line
        ? t('admin.calendarAtDayLine', { day, line: p.line })
        : day
          ? t('admin.calendarAtDay', { day })
          : p.line
            ? t('admin.calendarAtLine', { line: p.line })
            : '';
    const { code, ...params } = p;
    // The problem's own fields (value, cite, expected…) fill the sentence.
    const say = t as unknown as (key: string, options: object) => string;
    const text = say(`admin.calendarProblem.${code}`, params);
    return where ? `${where}: ${text}` : text;
  };
}

/**
 * «Subir mes» (D-41): reads the month’s file, checks it like the content tools do (verses in
 * the BSB, quotations word for word, every day present) and shows it in the calendar before
 * anything is saved. Publishing replaces the whole month in one step.
 */
export function MonthUpload({
  onPreview,
  onClose,
  onSaved,
}: {
  onPreview: (month: string, rows: Map<string, DayRow>) => void;
  onClose: () => void;
  onSaved: (month: string) => void;
}) {
  const { t, i18n } = useTranslation();
  const problemText = useProblemText();
  const [file, setFile] = useState('');
  const [parsed, setParsed] = useState<ParsedMonth | null>(null);
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  const [copied, setCopied] = useState(false);

  const read = async (f: File) => {
    setBusy(true);
    setFailed(false);
    setCopied(false);
    setParsed(null);
    setFile(f.name);
    try {
      const text = await f.text();
      const lookup = await loadBooks(monthBooks(text));
      const result = parseMonthFile(text, lookup);
      setParsed(result);
      if (result.problems.length === 0)
        onPreview(
          result.month,
          new Map(
            result.days.map((d) => [
              d.day,
              {
                day: d.day,
                verse: d.verse ?? null,
                devotional: d.devotional ?? null,
                status: 'draft',
              },
            ]),
          ),
        );
    } finally {
      setBusy(false);
    }
  };

  const save = async (status: 'draft' | 'published') => {
    if (!parsed) return;
    setBusy(true);
    setFailed(false);
    try {
      await replaceMonth(
        parsed.month,
        parsed.days.map((d) =>
          storedFromDay({
            day: d.day,
            verse: d.verse ?? null,
            devotional: d.devotional ?? null,
            status,
          }),
        ),
      );
      onSaved(parsed.month);
    } catch {
      setFailed(true);
    } finally {
      setBusy(false);
    }
  };

  const ok = parsed && parsed.problems.length === 0;
  const label = parsed?.month ? monthLabel(parsed.month, i18n.language) : '';

  return (
    <Card title={t('admin.calendarUploadTitle')}>
      <Text tone="secondary">{t('admin.calendarUploadHint')}</Text>
      <Text bold size={15}>
        {t('admin.calendarUploadChoose')}
      </Text>
      <input
        type="file"
        aria-label={t('admin.calendarUploadChoose')}
        accept=".md,.txt,text/markdown,text/plain"
        disabled={busy}
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) void read(f);
        }}
        style={{ fontSize: 17 }}
      />
      {busy ? <Text tone="secondary">{t('admin.calendarUploadChecking')}</Text> : null}
      {ok ? (
        <View style={{ gap: 4 }}>
          <Text tone="success" bold>
            {t('admin.calendarUploadOk', { month: label })}
          </Text>
          <Text tone="success">
            {t('admin.calendarUploadSummary', {
              days: parsed.days.length,
              devotionals: parsed.days.filter((d) => d.devotional).length,
              verses: parsed.days.filter((d) => d.verse).length,
              quotes: parsed.quotations,
            })}
          </Text>
        </View>
      ) : null}
      {parsed && !ok ? (
        <View
          style={{ gap: 6, padding: 12, borderRadius: 12, backgroundColor: '#F6E1DF' }}
          accessibilityRole="alert"
        >
          <Text tone="error" bold>
            {t('admin.calendarUploadErrors', { count: parsed.problems.length })}
          </Text>
          {parsed.problems.map((p, i) => (
            <Text key={i} tone="error">
              {t('admin.calendarBullet', { text: problemText(p) })}
            </Text>
          ))}
        </View>
      ) : null}
      {failed ? <Text tone="error">{t('admin.saveFailed')}</Text> : null}
      <View style={{ flexDirection: 'row', gap: 10, flexWrap: 'wrap', alignItems: 'center' }}>
        {ok ? (
          <>
            <Button
              label={t('admin.calendarUploadPublish', { month: label })}
              disabled={busy}
              onPress={() => void save('published')}
            />
            <Button
              label={t('admin.calendarUploadDraft')}
              variant="secondary"
              disabled={busy}
              onPress={() => void save('draft')}
            />
          </>
        ) : null}
        {parsed && !ok ? (
          <Button
            label={copied ? t('admin.calendarCopied') : t('admin.calendarCopyErrors')}
            variant="secondary"
            onPress={() => {
              const text = [
                t('admin.calendarCopyHeader', { file }),
                ...parsed.problems.map((p) => `- ${problemText(p)}`),
              ].join('\n');
              void navigator.clipboard?.writeText(text).then(() => setCopied(true));
            }}
          />
        ) : null}
        <Button label={t('admin.calendarCancel')} variant="secondary" onPress={onClose} />
        {ok ? (
          <Text tone="secondary" size={15}>
            {t('admin.calendarUploadReplaces')}
          </Text>
        ) : null}
      </View>
    </Card>
  );
}
