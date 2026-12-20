import { useEffect, useMemo, useState } from 'react';
import { Pressable, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { radii, spacing } from '@lumen/ui-tokens';
import { localDateKey } from '@lumen/core';
import { deleteDay, listDailyTexts } from './api';
import { verseWords } from './bible';
import { DayEditor } from './DayEditor';
import data from './generated/calendar.json';
import { MonthUpload } from './MonthUpload';
import {
  dayFromStored,
  dayPlan,
  monthGrid,
  monthStats,
  type CalendarData,
  type DayPlan,
  type DayRow,
  type SlotState,
} from './calendar-state';
import { Button, Card, Text, colors } from './ui';

const DATA = data as CalendarData;
const WEEKDAYS = ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'] as const;

/** Pill colours per state. Text colours keep at least 4.5:1 on their fill (WCAG AA). */
const TONE: Record<SlotState, { bg: string; fg: string; dot: string }> = {
  ready: { bg: '#E3EEE4', fg: colors.successText, dot: colors.success },
  pending: { bg: '#F6EBD3', fg: '#6E5210', dot: '#C99A2E' },
  none: { bg: '#F6E1DF', fg: colors.errorText, dot: colors.error },
};

const capitalise = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

const sameDay = (a: Date, b: Date) =>
  a.getFullYear() === b.getFullYear() &&
  a.getMonth() === b.getMonth() &&
  a.getDate() === b.getDate();

/**
 * Calendar (D-40, D-41): at a glance, which devotional and which verse of the day the app
 * shows on each date. Texts are uploaded here a month at a time («Subir mes») or day by day,
 * and can be edited or deleted; a day with nothing uploaded uses the app's built-in texts.
 */
export function Calendar() {
  const { t, i18n } = useTranslation();
  const today = useMemo(() => new Date(), []);
  const [month, setMonth] = useState({ y: today.getFullYear(), m: today.getMonth() });
  const [selected, setSelected] = useState<Date>(today);
  const [reading, setReading] = useState(false);
  const [rows, setRows] = useState<Map<string, DayRow>>(new Map());
  const [loadFailed, setLoadFailed] = useState(false);
  const [reload, setReload] = useState(0);
  const [preview, setPreview] = useState<{ month: string; rows: Map<string, DayRow> } | null>(null);
  const [uploading, setUploading] = useState(false);
  const [editing, setEditing] = useState(false);

  const monthKey = `${month.y}-${String(month.m + 1).padStart(2, '0')}`;
  useEffect(() => {
    let live = true;
    const last = new Date(month.y, month.m + 1, 0, 12);
    listDailyTexts(`${monthKey}-01`, localDateKey(last))
      .then((list) => {
        if (!live) return;
        setLoadFailed(false);
        setRows(new Map(list.map((r) => [r.day, dayFromStored(r)])));
      })
      .catch(() => live && setLoadFailed(true));
    return () => {
      live = false;
    };
  }, [month, monthKey, reload]);

  const rowFor = (key: string) =>
    preview && key.startsWith(preview.month) ? preview.rows.get(key) : rows.get(key);
  const weeks = useMemo(() => monthGrid(month.y, month.m), [month]);
  const plans = new Map(
    weeks
      .flat()
      .filter((d): d is Date => !!d)
      .map((d) => [d.getDate(), dayPlan(DATA, d, rowFor(localDateKey(d)))]),
  );
  const stats = monthStats([...plans.values()]);
  const plan = dayPlan(DATA, selected, rowFor(localDateKey(selected)));
  const rotating = DATA.devotionals.filter((d) => d.status === 'published' && !d.date).length;

  const title = capitalise(
    new Date(month.y, month.m, 1, 12).toLocaleDateString(i18n.language, {
      month: 'long',
      year: 'numeric',
    }),
  );
  const go = (delta: number) => {
    const d = new Date(month.y, month.m + delta, 1, 12);
    setMonth({ y: d.getFullYear(), m: d.getMonth() });
  };
  const pick = (d: Date) => {
    setSelected(d);
    setReading(false);
    setEditing(false);
  };
  const showMonth = (key: string) => {
    const [y, m] = key.split('-').map(Number) as [number, number];
    setMonth({ y, m: m - 1 });
    setSelected(new Date(y, m - 1, 1, 12));
  };

  return (
    <View style={{ gap: spacing.md }}>
      <View style={{ gap: spacing.xs }}>
        <Text size={24} bold>
          {t('admin.calendarTitle')}
        </Text>
        <Text tone="secondary">{t('admin.calendarIntro')}</Text>
      </View>

      <View
        style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm, flexWrap: 'wrap' }}
      >
        <Button label="‹" variant="secondary" onPress={() => go(-1)} />
        <View style={{ minWidth: 220, alignItems: 'center' }}>
          <Text size={24} bold>
            {title}
          </Text>
        </View>
        <Button label="›" variant="secondary" onPress={() => go(1)} />
        <View style={{ flex: 1 }} />
        <Button
          label={t('admin.calendarToday')}
          variant="secondary"
          onPress={() => {
            setMonth({ y: today.getFullYear(), m: today.getMonth() });
            pick(today);
          }}
        />
        <Button
          label={t('admin.calendarUpload')}
          onPress={() => {
            setUploading(true);
            setEditing(false);
          }}
        />
      </View>

      {uploading ? (
        <MonthUpload
          onPreview={(m, r) => {
            setPreview({ month: m, rows: r });
            showMonth(m);
          }}
          onClose={() => {
            setUploading(false);
            setPreview(null);
          }}
          onSaved={(m) => {
            setUploading(false);
            setPreview(null);
            showMonth(m);
            setReload((n) => n + 1);
          }}
        />
      ) : null}
      {preview && preview.month === monthKey ? (
        <Text bold style={{ color: TONE.pending.fg }}>
          {t('admin.calendarPreview')}
        </Text>
      ) : null}
      {loadFailed ? <Text tone="error">{t('admin.loadFailed')}</Text> : null}

      <View style={{ flexDirection: 'row', gap: spacing.sm, flexWrap: 'wrap' }}>
        <Stat
          value={stats.devotionalReady}
          label={t('admin.calendarStatDevotionalReady')}
          tone="ready"
        />
        <Stat
          value={stats.devotionalPending}
          label={t('admin.calendarStatDevotionalPending')}
          tone="pending"
        />
        <Stat value={stats.verseReady} label={t('admin.calendarStatVerseReady')} tone="ready" />
        <Stat value={stats.missing} label={t('admin.calendarStatMissing')} tone="none" />
      </View>

      <View style={{ flexDirection: 'row', gap: spacing.lg, flexWrap: 'wrap' }}>
        <Legend tone="ready" label={t('admin.calendarLegendReady')} />
        <Legend tone="pending" label={t('admin.calendarLegendPending')} />
        <Legend tone="none" label={t('admin.calendarLegendMissing')} />
      </View>

      <View
        style={{
          borderWidth: 1,
          borderColor: colors.border,
          borderRadius: radii.card,
          backgroundColor: colors.surface,
          overflow: 'hidden',
        }}
      >
        <View style={{ flexDirection: 'row', backgroundColor: colors.surfaceSecondary }}>
          {WEEKDAYS.map((w) => (
            <View key={w} style={{ flex: 1, padding: spacing.sm }}>
              <Text size={15} bold tone="secondary">
                {t(`admin.calendarWeekdays.${w}`)}
              </Text>
            </View>
          ))}
        </View>
        {weeks.map((week, wi) => (
          <View key={wi} style={{ flexDirection: 'row' }}>
            {week.map((d, di) => {
              const p = d ? plans.get(d.getDate()) : undefined;
              return (
                <View
                  key={di}
                  style={{
                    flex: 1,
                    minHeight: 118,
                    borderTopWidth: 1,
                    borderLeftWidth: di ? 1 : 0,
                    borderColor: colors.border,
                    backgroundColor: d ? colors.surface : colors.background,
                  }}
                >
                  {d && p ? (
                    <DayCell
                      plan={p}
                      today={sameDay(d, today)}
                      selected={sameDay(d, selected)}
                      onPress={() => pick(d)}
                    />
                  ) : null}
                </View>
              );
            })}
          </View>
        ))}
      </View>

      <DayDetail
        key={plan.key}
        plan={plan}
        reading={reading}
        onRead={() => setReading((r) => !r)}
        editing={editing}
        onEdit={(on) => {
          setEditing(on);
          if (on) setUploading(false);
        }}
        onEditDone={() => {
          setEditing(false);
          setReload((n) => n + 1);
        }}
        canChange={!preview}
        onChanged={() => setReload((n) => n + 1)}
      />

      <Card>
        <Text tone="secondary">{t('admin.calendarRotation', { count: rotating })}</Text>
        <Text tone="secondary">{t('admin.calendarJourney')}</Text>
      </Card>
    </View>
  );
}

function DayCell({
  plan,
  today,
  selected,
  onPress,
}: {
  plan: DayPlan;
  today: boolean;
  selected: boolean;
  onPress: () => void;
}) {
  const { t, i18n } = useTranslation();
  const dev = plan.devotional;
  const verse = plan.verse;
  const devLabel = dev.item
    ? t('admin.calendarPillDevotional', { title: dev.item.title })
    : t('admin.calendarPillDevotionalMissing');
  const verseLabel = verse.item
    ? t('admin.calendarPillVerse', { reference: verse.item.reference })
    : t('admin.calendarPillVerseMissing');
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected }}
      accessibilityLabel={`${plan.date.toLocaleDateString(i18n.language, { day: 'numeric', month: 'long' })}. ${devLabel}. ${verseLabel}.`}
      onPress={onPress}
      style={({ pressed }) => ({
        flex: 1,
        padding: spacing.xs,
        gap: 4,
        borderWidth: 2,
        borderColor: selected ? colors.primary : 'transparent',
        opacity: pressed ? 0.8 : 1,
      })}
    >
      <View
        style={{
          alignSelf: 'flex-start',
          minWidth: 28,
          paddingHorizontal: 6,
          borderRadius: 14,
          backgroundColor: today ? colors.primary : 'transparent',
          alignItems: 'center',
        }}
      >
        <Text bold tone={today ? 'onPrimary' : 'primary'}>
          {plan.date.getDate()}
        </Text>
      </View>
      <Pill state={dev.state} label={devLabel} />
      <Pill state={verse.state} label={verseLabel} />
    </Pressable>
  );
}

function Pill({ state, label }: { state: SlotState; label: string }) {
  const tone = TONE[state];
  return (
    <View
      style={{
        backgroundColor: tone.bg,
        borderRadius: 6,
        paddingHorizontal: 6,
        paddingVertical: 2,
      }}
    >
      <Text size={13} style={{ color: tone.fg }}>
        {label}
      </Text>
    </View>
  );
}

function Stat({ value, label, tone }: { value: number; label: string; tone: SlotState }) {
  return (
    <View
      style={{
        flexGrow: 1,
        flexBasis: 200,
        padding: spacing.md,
        borderRadius: radii.card,
        backgroundColor: TONE[tone].bg,
        gap: 2,
      }}
    >
      <Text size={28} bold style={{ color: TONE[tone].fg }}>
        {value}
      </Text>
      <Text size={15} style={{ color: TONE[tone].fg }}>
        {label}
      </Text>
    </View>
  );
}

function Legend({ tone, label }: { tone: SlotState; label: string }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.xs }}>
      <View style={{ width: 14, height: 14, borderRadius: 7, backgroundColor: TONE[tone].dot }} />
      <Text size={15}>{label}</Text>
    </View>
  );
}

function StateLine({ state }: { state: SlotState }) {
  const { t } = useTranslation();
  const key =
    state === 'ready'
      ? 'admin.calendarStateReady'
      : state === 'pending'
        ? 'admin.calendarStatePending'
        : 'admin.calendarStateMissing';
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.xs }}>
      <View style={{ width: 12, height: 12, borderRadius: 6, backgroundColor: TONE[state].dot }} />
      <Text size={15} style={{ color: TONE[state].fg }} bold>
        {t(key)}
      </Text>
    </View>
  );
}

function UploadedVerseText({ plan }: { plan: DayPlan }) {
  const ref = plan.verse.ref;
  const key = ref ? `${ref.book}.${ref.startChapter}.${ref.startVerse}-${ref.endVerse}` : '';
  const [words, setWords] = useState<{ key: string; text: string } | null>(null);
  useEffect(() => {
    if (!ref) return;
    let live = true;
    void verseWords('BSB', ref).then((text) => live && setWords({ key, text }));
    return () => {
      live = false;
    };
  }, [key, ref]);
  const text = words?.key === key ? words.text : '';
  return text ? <Text>{text}</Text> : null;
}

function DayDetail({
  plan,
  reading,
  onRead,
  editing,
  onEdit,
  onEditDone,
  canChange,
  onChanged,
}: {
  plan: DayPlan;
  reading: boolean;
  onRead: () => void;
  editing: boolean;
  onEdit: (on: boolean) => void;
  onEditDone: () => void;
  /** False while a month file is being previewed. */
  canChange: boolean;
  onChanged: () => void;
}) {
  const { t, i18n } = useTranslation();
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  const heading = capitalise(
    plan.date.toLocaleDateString(i18n.language, {
      weekday: 'long',
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    }),
  );
  const dev = plan.devotional.item;
  const verse = plan.verse.item;
  const source = (uploaded?: boolean) => (
    <Text tone="secondary" size={15}>
      {uploaded ? t('admin.calendarUploaded') : t('admin.calendarFromList')}
    </Text>
  );

  if (editing)
    return (
      <DayEditor
        day={plan.key}
        heading={plan.date.toLocaleDateString(i18n.language, {
          weekday: 'long',
          day: 'numeric',
          month: 'long',
          year: 'numeric',
        })}
        {...(plan.row ? { initial: plan.row } : {})}
        onSaved={onEditDone}
        onCancel={() => onEdit(false)}
      />
    );

  return (
    <View style={{ gap: spacing.sm }}>
      <View
        style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm, flexWrap: 'wrap' }}
      >
        <Text size={24} bold>
          {heading}
        </Text>
        <View style={{ flex: 1 }} />
        {canChange ? (
          <>
            <Button
              label={plan.row ? t('admin.calendarEdit') : t('admin.calendarAdd')}
              variant="secondary"
              onPress={() => onEdit(true)}
            />
            {plan.row ? (
              <Button
                label={t('admin.calendarDelete')}
                variant="secondary"
                onPress={() => setConfirming(true)}
              />
            ) : null}
          </>
        ) : null}
      </View>
      {confirming && plan.row ? (
        <Card>
          <Text>{t('admin.calendarDeleteConfirm')}</Text>
          {failed ? <Text tone="error">{t('admin.saveFailed')}</Text> : null}
          <View style={{ flexDirection: 'row', gap: spacing.sm }}>
            <Button
              label={t('admin.calendarDeleteYes')}
              variant="danger"
              disabled={busy}
              onPress={() => {
                setBusy(true);
                setFailed(false);
                deleteDay(plan.key)
                  .then(() => {
                    setConfirming(false);
                    onChanged();
                  })
                  .catch(() => setFailed(true))
                  .finally(() => setBusy(false));
              }}
            />
            <Button
              label={t('admin.calendarCancel')}
              variant="secondary"
              onPress={() => setConfirming(false)}
            />
          </View>
        </Card>
      ) : null}
      <View style={{ flexDirection: 'row', gap: spacing.md, flexWrap: 'wrap' }}>
        <View style={{ flexGrow: 1, flexBasis: 340 }}>
          <Card title={t('admin.calendarDevotional')}>
            <StateLine state={plan.devotional.state} />
            {dev ? (
              <>
                <Text size={19} bold>
                  {dev.title}
                </Text>
                <Text tone="secondary">{dev.passage}</Text>
                {source(plan.devotional.uploaded)}
                {reading
                  ? dev.paragraphs.map((p, i) => (
                      <Text key={i} style={{ marginTop: spacing.xs }}>
                        {p}
                      </Text>
                    ))
                  : null}
                <View style={{ alignSelf: 'flex-start' }}>
                  <Button
                    label={reading ? t('admin.calendarHide') : t('admin.calendarRead')}
                    variant="secondary"
                    onPress={onRead}
                  />
                </View>
              </>
            ) : null}
          </Card>
        </View>
        <View style={{ flexGrow: 1, flexBasis: 340 }}>
          <Card title={t('admin.calendarVerse')}>
            <StateLine state={plan.verse.state} />
            {verse ? (
              <>
                <Text size={19} bold>
                  {verse.reference}
                </Text>
                {plan.verse.uploaded ? (
                  <UploadedVerseText plan={plan} />
                ) : (
                  <Text>{verse.text}</Text>
                )}
                {source(plan.verse.uploaded)}
              </>
            ) : null}
          </Card>
        </View>
      </View>
    </View>
  );
}
