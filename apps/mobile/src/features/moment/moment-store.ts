import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import {
  DEFAULT_REMINDER,
  localDateKey,
  markDone,
  toggleActivity,
  type MomentActivity,
  type MomentDay,
  type ReminderTime,
} from '@lumen/core';

/** My daily moment (D-38). Only on this device: nothing about it goes to the server. */
interface MomentState {
  activities: MomentActivity[];
  /** The reminder's time, and whether it is on. */
  reminder: ReminderTime;
  reminderOn: boolean;
  today: MomentDay | null;
  toggleActivity: (activity: MomentActivity) => void;
  setReminder: (time: ReminderTime) => void;
  setReminderOn: (on: boolean) => void;
  setDone: (activity: MomentActivity, done: boolean) => void;
}

export const useMomentStore = create<MomentState>()(
  persist(
    (set) => ({
      activities: [],
      reminder: DEFAULT_REMINDER,
      reminderOn: false,
      today: null,
      toggleActivity: (activity) =>
        set((s) => ({ activities: toggleActivity(s.activities, activity) })),
      setReminder: (reminder) => set({ reminder }),
      setReminderOn: (reminderOn) => set({ reminderOn }),
      setDone: (activity, done) =>
        set((s) => ({ today: markDone(s.today, localDateKey(new Date()), activity, done) })),
    }),
    { name: 'lumen.moment', storage: createJSONStorage(() => AsyncStorage) },
  ),
);
