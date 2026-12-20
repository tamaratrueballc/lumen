import { useState } from 'react';
import { View } from 'react-native';
import { useTranslation } from 'react-i18next';
import {
  checkDevotional,
  citedBooks,
  formatReference,
  parseBody,
  parseDailyVerse,
  verseExists,
  type MonthProblem,
} from '@lumen/core';
import { saveDay } from './api';
import { loadBooks } from './bible';
import { storedFromDay, type DayRow } from './calendar-state';
import { useProblemText } from './MonthUpload';
import { Button, Card, Field, Text } from './ui';

/**
 * Create or edit the texts of one day (D-41). The verse, the devotional or both; the same
 * checks as a month file. Saving replaces what the day had.
 */
export function DayEditor({
  day,
  heading,
  initial,
  onSaved,
  onCancel,
}: {
  day: string;
  heading: string;
  initial?: DayRow;
  onSaved: () => void;
  onCancel: () => void;
}) {
  const { t } = useTranslation();
  const problemText = useProblemText();
  const [verse, setVerse] = useState(initial?.verse ? formatReference(initial.verse) : '');
  const [title, setTitle] = useState(initial?.devotional?.title ?? '');
  const [passage, setPassage] = useState(initial?.devotional?.passage ?? '');
  const [body, setBody] = useState(initial?.devotional?.body ?? '');
  const [problems, setProblems] = useState<MonthProblem[]>([]);
  const [empty, setEmpty] = useState(false);
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);

  const save = async (status: 'draft' | 'published') => {
    setBusy(true);
    setFailed(false);
    setEmpty(false);
    try {
      const found: MonthProblem[] = [];
      const hasDevotional = [title, passage, body].some((x) => x.trim());
      if (!verse.trim() && !hasDevotional) {
        setEmpty(true);
        setProblems([]);
        return;
      }
      let ref: DayRow['verse'] = null;
      if (verse.trim()) {
        const v = parseDailyVerse(verse);
        if (!v.ok) found.push({ code: v.code, value: verse.trim() });
        else {
          const lookup = await loadBooks([{ translation: 'BSB', book: v.reference.book }]);
          if (!verseExists(v.reference, lookup('BSB', v.reference.book)))
            found.push({ code: 'verseNotInBible', value: verse.trim() });
          else ref = v.reference;
        }
      }
      if (hasDevotional) {
        const lookup = await loadBooks(citedBooks(parseBody(body).blocks));
        found.push(...checkDevotional({ title, passage, body }, lookup).problems);
      }
      setProblems(found);
      if (found.length) return;
      await saveDay(
        storedFromDay({
          day,
          verse: ref,
          devotional: hasDevotional
            ? { title: title.trim(), passage: passage.trim(), body: body.trim() }
            : null,
          status,
        }),
      );
      onSaved();
    } catch {
      setFailed(true);
    } finally {
      setBusy(false);
    }
  };

  return (
    <Card title={t('admin.calendarEditTitle', { date: heading })}>
      <Field
        label={t('admin.calendarFieldVerse')}
        value={verse}
        onChange={setVerse}
        hint={t('admin.calendarFieldVerseHint')}
      />
      <View style={{ flexDirection: 'row', gap: 12, flexWrap: 'wrap' }}>
        <View style={{ flexGrow: 2, flexBasis: 320 }}>
          <Field label={t('admin.calendarFieldTitle')} value={title} onChange={setTitle} />
        </View>
        <View style={{ flexGrow: 1, flexBasis: 220 }}>
          <Field label={t('admin.calendarFieldPassage')} value={passage} onChange={setPassage} />
        </View>
      </View>
      <Field
        label={t('admin.calendarFieldBody')}
        value={body}
        onChange={setBody}
        multiline
        hint={t('admin.calendarFieldBodyHint')}
      />
      {empty ? <Text tone="error">{t('admin.calendarEditEmpty')}</Text> : null}
      {problems.map((p, i) => (
        <Text key={i} tone="error">
          {t('admin.calendarBullet', { text: problemText(p) })}
        </Text>
      ))}
      {failed ? <Text tone="error">{t('admin.saveFailed')}</Text> : null}
      {busy ? <Text tone="secondary">{t('admin.calendarSaving')}</Text> : null}
      <View style={{ flexDirection: 'row', gap: 10, flexWrap: 'wrap' }}>
        <Button
          label={t('admin.calendarSavePublish')}
          disabled={busy}
          onPress={() => void save('published')}
        />
        <Button
          label={t('admin.calendarSaveDraft')}
          variant="secondary"
          disabled={busy}
          onPress={() => void save('draft')}
        />
        <Button label={t('admin.calendarCancel')} variant="secondary" onPress={onCancel} />
      </View>
    </Card>
  );
}
