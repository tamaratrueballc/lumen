import { screen } from '@testing-library/react-native';
import SubscribeScreen from '../app/subscribe';
import { useAccessStore } from '@/features/paywall/access';
import { renderWithProviders } from '../test-utils/render';

jest.mock('expo-router', () => ({
  router: { push: jest.fn(), navigate: jest.fn(), back: jest.fn() },
  Stack: { Screen: () => null },
  useLocalSearchParams: () => ({}),
}));

let mockUserId: string | null = null;
jest.mock('@/features/account/auth', () => ({
  useSession: () => ({
    session: mockUserId ? { user: { id: mockUserId, email: 'friend@example.test' } } : null,
    loading: false,
  }),
}));

beforeEach(() => {
  mockUserId = 'u';
});

describe('LUMEN Plus screen', () => {
  it('without access, says what is free and that subscriptions open soon, with no dead button', async () => {
    mockUserId = null;
    useAccessStore.setState({ userId: null, access: { premium: false, source: null } });
    await renderWithProviders(<SubscribeScreen />);
    expect(screen.getByText('Subscriptions open soon')).toBeOnTheScreen();
    expect(screen.getByRole('header', { name: 'Always free' })).toBeOnTheScreen();
    expect(screen.getByText(/first 7 days are free/)).toBeOnTheScreen();
    expect(screen.queryByRole('button', { name: /subscribe|trial|buy/i })).toBeNull();
  });

  it('shows an invitation and when it ends', async () => {
    useAccessStore.setState({
      userId: 'u',
      access: { premium: true, source: 'invitation', endsOn: '2999-06-30' },
    });
    await renderWithProviders(<SubscribeScreen />);
    expect(screen.getByText('You have LUMEN Plus')).toBeOnTheScreen();
    expect(screen.getByText(/You have an invitation until .*2999/)).toBeOnTheScreen();
  });

  it('drops the kept access when the person signs out', async () => {
    mockUserId = null;
    useAccessStore.setState({ userId: 'u', access: { premium: true, source: 'invitation' } });
    await renderWithProviders(<SubscribeScreen />);
    expect(useAccessStore.getState().access.premium).toBe(false);
  });

  it('forgets an invitation that has ended, even offline', async () => {
    useAccessStore.setState({
      userId: 'u',
      access: { premium: true, source: 'invitation', endsOn: '2000-01-01' },
    });
    await renderWithProviders(<SubscribeScreen />);
    expect(screen.queryByText('You have LUMEN Plus')).toBeNull();
  });
});
