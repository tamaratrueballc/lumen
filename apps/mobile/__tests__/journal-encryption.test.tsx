import { fireEvent, screen, waitFor } from '@testing-library/react-native';
import { sealEntry } from '@lumen/core';
import JournalSecurityScreen from '../app/journal-security';
import { secureRandom as randomBytes, useJournalLock } from '@/features/journal/journal-lock';
import { journalRowsToEntries } from '@/features/journal/journal-sync';
import { renderWithProviders } from '../test-utils/render';

let mockKeyRow: Record<string, unknown> | null = null;
const mockInsert = jest.fn();
let mockUserId: string | null = 'u';

jest.mock('@/lib/supabase', () => ({
  supabase: {
    schema: () => ({
      from: () => ({
        select: () => ({ maybeSingle: async () => ({ data: mockKeyRow, error: null }) }),
        insert: async (row: Record<string, unknown>) => {
          mockInsert(row);
          mockKeyRow = row;
          return { error: null };
        },
      }),
    }),
  },
}));
jest.mock('@/features/account/auth', () => ({
  useSession: () => ({
    session: mockUserId ? { user: { id: mockUserId } } : null,
    loading: false,
  }),
}));
jest.mock('expo-router', () => ({
  router: { push: jest.fn(), navigate: jest.fn(), back: jest.fn() },
  Stack: { Screen: () => null },
  useLocalSearchParams: () => ({}),
}));

beforeEach(() => {
  mockKeyRow = null;
  mockUserId = 'u';
  mockInsert.mockClear();
  useJournalLock.setState({ userId: null, status: 'unknown', wrapped: null, key: null });
});

describe('sealed journal rows', () => {
  const row = (sealed: string) => ({
    client_id: 'sealed-01',
    title: null,
    body: null,
    sealed,
    entry_date: '2026-12-20',
    created_at: '2026-12-20T08:00:00Z',
    updated_at: '2026-12-20T08:00:00Z',
  });

  it('opens with the key and stays hidden without it', () => {
    const key = randomBytes(32);
    const sealed = sealEntry(key, { title: 'Psalm 23', body: 'Green pastures' }, randomBytes);
    expect(journalRowsToEntries([row(sealed)], key)['sealed-01']).toMatchObject({
      title: 'Psalm 23',
      body: 'Green pastures',
    });
    expect(journalRowsToEntries([row(sealed)], null)).toEqual({});
    expect(journalRowsToEntries([row(sealed)], randomBytes(32))).toEqual({});
  });
});

describe('journal encryption screen', () => {
  it('asks for an account first', async () => {
    mockUserId = null;
    await renderWithProviders(<JournalSecurityScreen />);
    expect(screen.getByRole('button', { name: 'Create a free account' })).toBeOnTheScreen();
  });

  it('turns encryption on only after the recovery code is noted', async () => {
    await renderWithProviders(<JournalSecurityScreen />);
    await waitFor(() => expect(useJournalLock.getState().status).toBe('off'));
    await fireEvent.changeText(screen.getByLabelText('New passphrase'), 'my quiet garden');
    await fireEvent.changeText(screen.getByLabelText('Repeat the passphrase'), 'my quiet garden');
    await fireEvent.press(screen.getByRole('button', { name: 'Continue' }));
    await waitFor(() => expect(screen.getByText('Your recovery code')).toBeOnTheScreen(), {
      timeout: 15000,
    });
    expect(mockInsert).not.toHaveBeenCalled();
    expect(screen.getByRole('button', { name: 'Turn on encryption' })).toBeDisabled();
    await fireEvent(screen.getByRole('switch'), 'valueChange', true);
    await fireEvent.press(screen.getByRole('button', { name: 'Turn on encryption' }));
    await waitFor(() => expect(mockInsert).toHaveBeenCalled());
    const saved = mockInsert.mock.calls[0]![0] as Record<string, string>;
    expect(JSON.stringify(saved)).not.toContain('my quiet garden');
    expect(useJournalLock.getState().status).toBe('unlocked');
  }, 30000);
});
