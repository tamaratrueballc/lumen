import { fireEvent, screen } from '@testing-library/react-native';
import JournalScreen from '../app/journal';
import JournalEntryScreen from '../app/journal-entry';
import { journalList, newEntryId, useJournalStore } from '@/features/journal/journal-store';
import { journalRowsToEntries } from '@/features/journal/journal-sync';
import { renderWithProviders } from '../test-utils/render';

const mockPush = jest.fn();
const mockBack = jest.fn();
let mockParams: Record<string, string> = {};
jest.mock('expo-router', () => ({
  router: {
    push: (p: unknown) => mockPush(p),
    back: () => mockBack(),
    navigate: jest.fn(),
  },
  Stack: { Screen: () => null },
  useLocalSearchParams: () => mockParams,
}));

beforeEach(() => {
  useJournalStore.getState().clearAll();
  mockPush.mockClear();
  mockBack.mockClear();
  mockParams = {};
});

describe('journal store (private)', () => {
  it('creates, edits and deletes an entry', () => {
    const id = useJournalStore.getState().saveEntry(null, '  Thanks ', '  For today  ')!;
    expect(id.length).toBeGreaterThanOrEqual(8);
    const first = useJournalStore.getState().entries[id]!;
    expect(first.title).toBe('Thanks');
    expect(first.body).toBe('For today');
    expect(first.entryDate).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    useJournalStore.getState().saveEntry(id, '', 'Changed');
    const edited = useJournalStore.getState().entries[id]!;
    expect(edited.title).toBeUndefined();
    expect(edited.createdAt).toBe(first.createdAt);
    useJournalStore.getState().deleteEntry(id);
    expect(useJournalStore.getState().entries[id]?.deleted).toBe(true);
    expect(journalList(useJournalStore.getState().entries)).toHaveLength(0);
  });

  it('does not save an empty entry, and emptying one deletes it', () => {
    expect(useJournalStore.getState().saveEntry(null, 'Title', '   ')).toBeNull();
    expect(Object.keys(useJournalStore.getState().entries)).toHaveLength(0);
    const id = useJournalStore.getState().saveEntry(null, '', 'x')!;
    useJournalStore.getState().saveEntry(id, '', '');
    expect(useJournalStore.getState().entries[id]?.deleted).toBe(true);
  });

  it('makes distinct ids within the server limits', () => {
    const ids = new Set(Array.from({ length: 50 }, newEntryId));
    expect(ids.size).toBe(50);
    for (const id of ids) expect(id.length).toBeLessThanOrEqual(64);
  });

  it('lists newest day first and maps server rows', () => {
    const entries = journalRowsToEntries([
      {
        client_id: 'aaaaaaaa',
        title: null,
        body: 'older',
        entry_date: '2026-12-01',
        created_at: '2026-12-01T08:00:00Z',
        updated_at: '2026-12-01T08:00:00Z',
      },
      {
        client_id: 'bbbbbbbb',
        title: 'Newer',
        body: 'newer',
        entry_date: '2026-12-10',
        created_at: '2026-12-10T08:00:00Z',
        updated_at: '2026-12-10T08:00:00Z',
      },
    ]);
    expect(entries.aaaaaaaa?.title).toBeUndefined();
    expect(journalList(entries).map(([id]) => id)).toEqual(['bbbbbbbb', 'aaaaaaaa']);
  });
});

describe('journal screens', () => {
  it('shows the empty state and opens a new entry', async () => {
    await renderWithProviders(<JournalScreen />);
    expect(screen.getByText('Your journal is empty')).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: 'New entry' }));
    expect(mockPush).toHaveBeenCalledWith('/journal-entry');
  });

  it('lists entries and opens one', async () => {
    const id = useJournalStore.getState().saveEntry(null, 'Morning', 'Grateful for rest')!;
    await renderWithProviders(<JournalScreen />);
    expect(screen.getByText('Morning')).toBeTruthy();
    await fireEvent.press(screen.getByText('Grateful for rest'));
    expect(mockPush).toHaveBeenCalledWith({ pathname: '/journal-entry', params: { id } });
  });

  it('writes a new entry', async () => {
    await renderWithProviders(<JournalEntryScreen />);
    await fireEvent.changeText(screen.getByLabelText('What is on your heart?'), 'Lord, thank you');
    await fireEvent.press(screen.getByRole('button', { name: 'Save entry' }));
    const list = journalList(useJournalStore.getState().entries);
    expect(list).toHaveLength(1);
    expect(list[0]![1].body).toBe('Lord, thank you');
    expect(mockBack).toHaveBeenCalled();
  });

  it('deletes an entry only after a second tap', async () => {
    const id = useJournalStore.getState().saveEntry(null, '', 'To delete')!;
    mockParams = { id };
    await renderWithProviders(<JournalEntryScreen />);
    await fireEvent.press(screen.getByRole('button', { name: 'Delete entry' }));
    expect(useJournalStore.getState().entries[id]?.deleted).toBeUndefined();
    await fireEvent.press(screen.getByRole('button', { name: 'Tap again to delete' }));
    expect(useJournalStore.getState().entries[id]?.deleted).toBe(true);
  });

  it('says when an entry cannot be found', async () => {
    mockParams = { id: 'missing-entry' };
    await renderWithProviders(<JournalEntryScreen />);
    expect(screen.getByText("This entry can't be found")).toBeTruthy();
  });
});
