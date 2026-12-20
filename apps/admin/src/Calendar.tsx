import { useMemo, useState } from 'react';
import { Pressable, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { radii, spacing } from '@lumen/ui-tokens';
import data from './generated/calendar.json';
import {
  dayPlan,
  monthGrid,
  monthStats,
  type CalendarData,
  type DayPlan,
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
 * Calendar (D-40): at a glance, which devotional and which verse of the day the app shows on
 * each date, and whether any day is missing a text. Read-only: nothing here needs approving.
 */
export function Calendar() {
  const { t, i18n } = useTranslation();
  const today = useMemo(() => new Date(), []);
  const [month, setMonth] = useState({ y: today.getFullYear(), m: today.getMonth() });
  const [selected, setSelected] = useState<Date>(today);
  const [reading, setReading] = useState(false);

  const weeks = useMemo(() => monthGrid(month.y, month.m), [month]);
  const plans = useMemo(
    () =>
      new Map(
        weeks
          .flat()
          .filter((d): d is Date => !!d)
          .map((d) => [d.getDate(), dayPlan(DATA, d)]),
      ),
    [weeks],
  );
  const stats = monthStats([...plans.values()]);
  const plan = dayPlan(DATA, selected);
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
      </View>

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

      <DayDetail plan={plan} reading={reading} onRead={() => setReading((r) => !r)} />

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

function DayDetail({
  plan,
  reading,
  onRead,
}: {
  plan: DayPlan;
  reading: boolean;
  onRead: () => void;
}) {
  const { t, i18n } = useTranslation();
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
  return (
    <View style={{ gap: spacing.sm }}>
      <Text size={24} bold>
        {heading}
      </Text>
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
                <Text>{verse.text}</Text>
              </>
            ) : null}
          </Card>
        </View>
      </View>
    </View>
  );
}
