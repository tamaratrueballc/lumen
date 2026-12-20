import { Platform } from 'react-native';
import {
  AndroidImportance,
  cancelScheduledNotificationAsync,
  getPermissionsAsync,
  requestPermissionsAsync,
  scheduleNotificationAsync,
  SchedulableTriggerInputTypes,
  setNotificationChannelAsync,
} from 'expo-notifications';
import type { ReminderTime } from '@lumen/core';

/** One reminder, always under this id, so a new time replaces the old one. */
const REMINDER_ID = 'lumen-daily-moment';
const CHANNEL_ID = 'daily-moment';

export type ReminderResult = 'scheduled' | 'off' | 'denied' | 'unsupported';

export const remindersSupported = Platform.OS === 'ios' || Platform.OS === 'android';

/**
 * Schedules (or cancels, with null) the daily reminder. Local to the phone: no push service,
 * no token, nothing sent anywhere. The text is the app's own, never anything the person wrote.
 */
export async function scheduleMomentReminder(
  time: ReminderTime | null,
  text: { title: string; body: string; channel: string },
): Promise<ReminderResult> {
  if (!remindersSupported) return 'unsupported';
  try {
    await cancelScheduledNotificationAsync(REMINDER_ID);
    if (!time) return 'off';
    let permission = await getPermissionsAsync();
    if (!permission.granted && permission.canAskAgain) permission = await requestPermissionsAsync();
    if (!permission.granted) return 'denied';
    if (Platform.OS === 'android')
      await setNotificationChannelAsync(CHANNEL_ID, {
        name: text.channel,
        importance: AndroidImportance.DEFAULT,
      });
    await scheduleNotificationAsync({
      identifier: REMINDER_ID,
      content: { title: text.title, body: text.body },
      trigger: {
        type: SchedulableTriggerInputTypes.DAILY,
        hour: time.hour,
        minute: time.minute,
        ...(Platform.OS === 'android' ? { channelId: CHANNEL_ID } : {}),
      },
    });
    return 'scheduled';
  } catch {
    return 'unsupported';
  }
}
