import { fireEvent, screen, waitFor } from '@testing-library/react-native';
import { localDateKey } from '@lumen/core';
import SubscribeScreen from '../app/subscribe';
import { useAccessStore } from '@/features/paywall/access';
import { usePlayerStore } from '@/features/listen/player';
import { renderWithProviders } from '../test-utils/render';

const mockRpc = jest.fn();
const mockReplace = jest.fn();
let mockUserId: string | null = 'u';

jest.mock('@/lib/env', () => ({ isBackendConfigured: true }));
jest.mock('@/lib/supabase', () => ({
  supabase: { schema: () => ({ rpc: (...args: unknown[]) => mockRpc(...args) }) },
}));
jest.mock('@/features/account/auth', () => ({
  useSession: () => ({
    session: mockUserId ? { user: { id: mockUserId, email: 'free@example.test' } } : null,
    loading: false,
  }),
}));
jest.mock('expo-router', () => ({
  router: {
    push: jest.fn(),
    navigate: jest.fn(),
    back: jest.fn(),
    replace: (p: string) => mockReplace(p),
  },
  Stack: { Screen: () => null },
  useLocalSearchParams: () => ({ song: 'demo-test-tone' }),
}));

const today = localDateKey(new Date());

let mockServerUnlocks: unknown[] = [];

beforeEach(() => {
  mockUserId = 'u';
  mockServerUnlocks = [];
  mockRpc.mockReset();
  // The server's answer to my_access, and to unlock_today (which it then remembers).
  mockRpc.mockImplementation(async (name: string, args: Record<string, string>) => {
    if (name === 'unlock_today') {
      const unlock = { date: args.p_date, kind: args.p_kind, id: args.p_item_id };
      mockServerUnlocks = [unlock];
      return { data: unlock, error: null };
    }
    return { data: { premium: false, source: null, unlocks: mockServerUnlocks }, error: null };
  });
  mockReplace.mockClear();
  usePlayerStore.setState({ trackId: null, sourceError: null });
  useAccessStore.setState({ userId: 'u', access: { premium: false, source: null } });
});

describe('daily free unlock', () => {
  it('opens a locked song for today and plays it', async () => {
    await renderWithProviders(<SubscribeScreen />);
    expect(screen.getByText(/comes with LUMEN Plus/)).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole('button', { name: 'Open this song free today' }));
    await waitFor(() => expect(mockReplace).toHaveBeenCalledWith('/player'));
    expect(mockRpc).toHaveBeenCalledWith('unlock_today', {
      p_date: today,
      p_kind: 'song',
      p_item_id: 'demo-test-tone',
    });
    expect(usePlayerStore.getState().trackId).toBe('demo-test-tone');
    expect(useAccessStore.getState().access.unlocks).toEqual([
      { date: today, kind: 'song', id: 'demo-test-tone' },
    ]);
  });

  it('says when today\u2019s free choice is already used', async () => {
    mockServerUnlocks = [{ date: today, kind: 'study', id: 'x' }];
    useAccessStore.setState({
      userId: 'u',
      access: { premium: false, source: null, unlocks: [{ date: today, kind: 'study', id: 'x' }] },
    });
    await renderWithProviders(<SubscribeScreen />);
    expect(await screen.findByText('Today\u2019s free choice is used')).toBeOnTheScreen();
    expect(screen.queryByRole('button', { name: /free today/ })).toBeNull();
  });

  it('asks for a free account when nobody is signed in', async () => {
    mockUserId = null;
    useAccessStore.setState({ userId: null, access: { premium: false, source: null } });
    await renderWithProviders(<SubscribeScreen />);
    expect(screen.getByRole('button', { name: 'Create a free account' })).toBeOnTheScreen();
  });

  it('shows the yearly plan with its saving', async () => {
    await renderWithProviders(<SubscribeScreen />);
    expect(screen.getByText('Save 33%')).toBeOnTheScreen();
    expect(screen.getByText('€39.99 a year')).toBeOnTheScreen();
    expect(screen.getByText('€4.99 a month')).toBeOnTheScreen();
  });
});
