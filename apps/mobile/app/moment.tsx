import { useState } from 'react';
import { Linking, Pressable, View } from 'react-native';
import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { Check, Minus, Plus } from 'lucide-react-native';
import {
  doneOn,
  localDateKey,
  MOMENT_ACTIVITIES,
  shiftReminder,
  type MomentActivity,
  type ReminderTime,
} from '@lumen/core';
import { spacing, touchTarget } from '@lumen/ui-tokens';
import { Banner, Button, Card, IconButton, Screen, StackHeader, Text, Toggle } from '@/components';
import { useMomentStore } from '@/features/moment/moment-store';
import {
  remindersSupported,
  scheduleMomentReminder,
  type ReminderResult,
} from '@/features/moment/reminder';
import { useTheme } from '@/theme/ThemeProvider';

/** Where each activity is done in the app; praying needs no screen. */
const PLACES: Partial<Record<MomentActivity, '/bible' | '/listen' | '/journal-entry'>> = {
  read: '/bible',
  listen: '/listen',
  write: '/journal-entry',
};

export function formatTime(time: ReminderTime, language: string) {
  return new Date(2000, 0, 1, time.hour, time.minute).toLocaleTimeString(language, {
    hour: 'numeric',
    minute: '2-digit',
  });
}

/** My daily moment (D-38): today's small things, what they are, and a daily reminder. */
export default function MomentScreen() {
  const { t, i18n } = useTranslation();
  const { activities, reminder, reminderOn, today } = useMomentStore();
  const { toggleActivity, setReminder, setReminderOn, setDone } = useMomentStore.getState();
  const [result, setResult] = useState<ReminderResult | null>(null);
  const done = doneOn(today, localDateKey(new Date()), activities);
  const time = formatTime(reminder, i18n.language);

  const schedule = async (on: boolean, at: ReminderTime) => {
    const text = {
      title: t('moment.notificationTitle'),
      body: t('moment.notificationBody'),
      channel: t('moment.channelName'),
    };
    const r = await scheduleMomentReminder(on ? at : null, text);
    setResult(r);
    setReminderOn(r === 'scheduled');
  };
  const move = (steps: number) => {
    const next = shiftReminder(reminder, steps);
    setReminder(next);
    if (reminderOn) void schedule(true, next);
  };

  return (
    <Screen edges={[]}>
      <StackHeader title={t('moment.title')} />
      <Text variant="body" tone="secondary">
        {t('moment.intro')}
      </Text>

      <View style={{ gap: spacing.xs }}>
        <Text variant="heading">{t('moment.todayTitle')}</Text>
        {activities.length === 0 ? (
          <Text variant="body" tone="secondary">
            {t('moment.noneChosen')}
          </Text>
        ) : (
          activities.map((a) => (
            <TodayRow
              key={a}
              activity={a}
              done={done.includes(a)}
              onToggle={() => setDone(a, !done.includes(a))}
            />
          ))
        )}
      </View>

      <View style={{ gap: spacing.xs }}>
        <View>
          <Text variant="heading">{t('moment.chooseTitle')}</Text>
          <Text variant="caption" tone="secondary">
            {t('moment.chooseHint')}
          </Text>
        </View>
        {MOMENT_ACTIVITIES.map((a) => (
          <Toggle
            key={a}
            label={t(`moment.activities.${a}`)}
            description={t(`moment.hints.${a}`)}
            value={activities.includes(a)}
            onValueChange={() => toggleActivity(a)}
          />
        ))}
      </View>

      <Card>
        <Text variant="heading">{t('moment.reminderTitle')}</Text>
        {remindersSupported ? (
          <>
            <Toggle
              label={t('moment.reminderToggle')}
              description={t('moment.reminderDescription')}
              value={reminderOn}
              onValueChange={(on) => void schedule(on, reminder)}
            />
            <View
              style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm }}
              accessibilityRole="adjustable"
            >
              <IconButton
                icon={Minus}
                accessibilityLabel={t('moment.earlier')}
                onPress={() => move(-1)}
              />
              <Text
                variant="heading"
                style={{ flex: 1, textAlign: 'center' }}
                accessibilityLabel={t('moment.timeValue', { time })}
              >
                {time}
              </Text>
              <IconButton
                icon={Plus}
                accessibilityLabel={t('moment.later')}
                onPress={() => move(1)}
              />
            </View>
            {result === 'denied' ? (
              <Banner
                tone="warning"
                title={t('moment.reminderDenied')}
                action={{
                  label: t('moment.openSettings'),
                  onPress: () => void Linking.openSettings(),
                }}
              />
            ) : null}
          </>
        ) : (
          <Text variant="body" tone="secondary">
            {t('moment.reminderUnsupported')}
          </Text>
        )}
      </Card>

      <Text variant="caption" tone="secondary">
        {t('moment.privacyNote')}
      </Text>
    </Screen>
  );
}

function TodayRow({
  activity,
  done,
  onToggle,
}: {
  activity: MomentActivity;
  done: boolean;
  onToggle: () => void;
}) {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const name = t(`moment.activities.${activity}`);
  const place = PLACES[activity];
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm }}>
      <Pressable
        accessibilityRole="checkbox"
        accessibilityState={{ checked: done }}
        accessibilityLabel={
          done
            ? t('moment.doneA11y', { activity: name })
            : t('moment.notDoneA11y', { activity: name })
        }
        accessibilityHint={t('moment.markHint')}
        onPress={onToggle}
        style={({ pressed }) => ({
          flex: 1,
          flexDirection: 'row',
          alignItems: 'center',
          gap: spacing.sm,
          minHeight: touchTarget,
          opacity: pressed ? 0.7 : 1,
        })}
      >
        <View
          style={{
            width: 32,
            height: 32,
            borderRadius: 16,
            borderWidth: 2,
            borderColor: colors.primary,
            backgroundColor: done ? colors.primary : 'transparent',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          {done ? <Check color={colors.onPrimary} size={18} strokeWidth={2.5} /> : null}
        </View>
        <View style={{ flex: 1 }}>
          <Text variant="body">{name}</Text>
          <Text variant="caption" tone="secondary">
            {t(`moment.hints.${activity}`)}
          </Text>
        </View>
      </Pressable>
      {place ? (
        <Button
          label={t('moment.go')}
          variant="secondary"
          fullWidth={false}
          accessibilityLabel={t('moment.goA11y', { activity: name })}
          onPress={() => router.push(place)}
        />
      ) : null}
    </View>
  );
}
