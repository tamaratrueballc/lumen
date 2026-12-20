import { fireEvent, screen } from '@testing-library/react-native';
import * as Notifications from 'expo-notifications';
import MomentScreen from '../app/moment';
import MyFaith from '../app/(tabs)/my-faith';
import { DEFAULT_REMINDER } from '@lumen/core';
import { useMomentStore } from '@/features/moment/moment-store';
import { renderWithProviders } from '../test-utils/render';

const mockPush = jest.fn();
jest.mock('expo-router', () => ({
  router: { push: (p: unknown) => mockPush(p), replace: jest.fn(), navigate: jest.fn() },
  Stack: { Screen: () => null },
  useLocalSearchParams: () => ({}),
}));

const notifications = Notifications as unknown as {
  __scheduled: Map<string, { content: { title: string; body: string }; trigger: unknown }>;
  __permission: { granted: boolean; canAskAgain: boolean };
};

beforeEach(() => {
  useMomentStore.setState({
    activities: [],
    reminder: DEFAULT_REMINDER,
    reminderOn: false,
    today: null,
  });
  notifications.__scheduled.clear();
  notifications.__permission.granted = true;
  mockPush.mockClear();
});

describe('my daily moment', () => {
  it('invites to set it up from My faith', async () => {
    await renderWithProviders(<MyFaith />);
    await fireEvent.press(screen.getByRole('button', { name: 'Set up my daily moment' }));
    expect(mockPush).toHaveBeenCalledWith('/moment');
  });

  it('chooses activities and marks them done today, with no streak', async () => {
    await renderWithProviders(<MomentScreen />);
    expect(screen.getByText('Choose something to do each day below.')).toBeOnTheScreen();
    await fireEvent(screen.getByRole('switch', { name: 'Pray' }), 'valueChange', true);
    await fireEvent(screen.getByRole('switch', { name: 'Read the Bible' }), 'valueChange', true);
    expect(useMomentStore.getState().activities).toEqual(['read', 'pray']);
    await fireEvent.press(screen.getByRole('checkbox', { name: 'Pray: not done yet' }));
    expect(screen.getByRole('checkbox', { name: 'Pray: done today' })).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole('button', { name: 'Open: Read the Bible' }));
    expect(mockPush).toHaveBeenCalledWith('/bible');
    expect(screen.queryByText(/in a row|day streak/i)).toBeNull();
  });

  it('shows progress on My faith', async () => {
    useMomentStore.setState({ activities: ['read', 'pray'] });
    useMomentStore.getState().setDone('pray', true);
    await renderWithProviders(<MyFaith />);
    expect(screen.getByText('1 of 2 done today')).toBeOnTheScreen();
  });

  it('schedules one local reminder, moves it and turns it off', async () => {
    await renderWithProviders(<MomentScreen />);
    await fireEvent(
      screen.getByRole('switch', { name: 'Remind me each day' }),
      'valueChange',
      true,
    );
    const first = notifications.__scheduled.get('lumen-daily-moment')!;
    expect(first.trigger).toMatchObject({ type: 'daily', hour: 8, minute: 0 });
    expect(first.content.title).toBe('Your daily moment');
    expect(useMomentStore.getState().reminderOn).toBe(true);
    await fireEvent.press(screen.getByRole('button', { name: '15 minutes later' }));
    expect(notifications.__scheduled.get('lumen-daily-moment')!.trigger).toMatchObject({
      hour: 8,
      minute: 15,
    });
    expect(notifications.__scheduled.size).toBe(1);
    await fireEvent(
      screen.getByRole('switch', { name: 'Remind me each day' }),
      'valueChange',
      false,
    );
    expect(notifications.__scheduled.size).toBe(0);
    expect(useMomentStore.getState().reminderOn).toBe(false);
  });

  it('explains when notifications are off', async () => {
    notifications.__permission.granted = false;
    notifications.__permission.canAskAgain = false;
    await renderWithProviders(<MomentScreen />);
    await fireEvent(
      screen.getByRole('switch', { name: 'Remind me each day' }),
      'valueChange',
      true,
    );
    expect(screen.getByText(/Notifications are off for LUMEN/)).toBeOnTheScreen();
    expect(useMomentStore.getState().reminderOn).toBe(false);
  });
});
