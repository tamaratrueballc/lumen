import { fireEvent, screen } from '@testing-library/react-native';
import NoteScreen from '../app/note';
import NotesScreen from '../app/notes';
import { useNotesStore } from '@/features/bible/notes-store';
import { noteRowsToEntries } from '@/features/bible/notes-sync';
import { VerseActionsSheet } from '@/features/bible/VerseActionsSheet';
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
  useNotesStore.getState().clearAll();
  mockPush.mockClear();
  mockBack.mockClear();
});

describe('notes store (private, by reference)', () => {
  it('saves, edits and deletes a note on a verse', () => {
    const s = useNotesStore.getState();
    s.saveNote('ROM', 8, 28, '  All things  ');
    const first = useNotesStore.getState().notes['ROM.8.28'];
    expect(first?.body).toBe('All things');
    useNotesStore.getState().saveNote('ROM', 8, 28, 'Changed');
    const edited = useNotesStore.getState().notes['ROM.8.28'];
    expect(edited?.body).toBe('Changed');
    expect(edited?.createdAt).toBe(first?.createdAt);
    useNotesStore.getState().deleteNote('ROM', 8, 28);
    expect(useNotesStore.getState().notes['ROM.8.28']?.deleted).toBe(true);
  });

  it('keeps the server id when a synced note is edited', () => {
    useNotesStore.setState({
      notes: { 'PSA.23.1': { body: 'a', createdAt: 't', updatedAt: 't', remoteId: 'r1' } },
    });
    useNotesStore.getState().saveNote('PSA', 23, 1, 'b');
    expect(useNotesStore.getState().notes['PSA.23.1']?.remoteId).toBe('r1');
  });

  it('maps server rows to the newest note per verse', () => {
    const out = noteRowsToEntries([
      {
        id: 'old',
        book_code: 'JHN',
        chapter: 3,
        start_verse: 16,
        body: 'old',
        created_at: 'a',
        updated_at: '2026-01-01',
      },
      {
        id: 'new',
        book_code: 'JHN',
        chapter: 3,
        start_verse: 16,
        body: 'new',
        created_at: 'a',
        updated_at: '2026-02-01',
      },
    ]);
    expect(out['JHN.3.16']).toMatchObject({ body: 'new', remoteId: 'new' });
  });
});

describe('note editor', () => {
  it('saves a new note and explains who can see it', async () => {
    mockParams = { book: 'JHN', chapter: '3', verse: '16' };
    await renderWithProviders(<NoteScreen />);
    expect(
      screen.getByText(/^Only you can see your notes\. They are kept on this device\./),
    ).toBeOnTheScreen();
    expect(screen.getByText(/For God so loved the world/)).toBeOnTheScreen();
    await fireEvent.changeText(screen.getByLabelText('Your note'), 'He gave');
    await fireEvent.press(screen.getByRole('button', { name: 'Save note' }));
    expect(useNotesStore.getState().notes['JHN.3.16']?.body).toBe('He gave');
    expect(mockBack).toHaveBeenCalled();
  });

  it('asks twice before deleting', async () => {
    useNotesStore.getState().saveNote('JHN', 3, 16, 'Mine');
    mockParams = { book: 'JHN', chapter: '3', verse: '16' };
    await renderWithProviders(<NoteScreen />);
    await fireEvent.press(screen.getByRole('button', { name: 'Delete note' }));
    expect(useNotesStore.getState().notes['JHN.3.16']?.deleted).toBeUndefined();
    await fireEvent.press(screen.getByRole('button', { name: 'Tap again to delete' }));
    expect(useNotesStore.getState().notes['JHN.3.16']?.deleted).toBe(true);
  });

  it('refuses a broken link', async () => {
    mockParams = { book: 'x', chapter: '0', verse: '1' };
    await renderWithProviders(<NoteScreen />);
    expect(screen.getByText("This note can't be opened")).toBeOnTheScreen();
  });
});

describe('notes list and verse panel', () => {
  it('lists notes and has an empty state', async () => {
    await renderWithProviders(<NotesScreen />);
    expect(screen.getByText('No notes yet')).toBeOnTheScreen();
    useNotesStore.getState().saveNote('PSA', 23, 1, 'My shepherd');
    await renderWithProviders(<NotesScreen />);
    expect(screen.getByText('My shepherd')).toBeOnTheScreen();
  });

  it('offers to add or edit a note from a verse', async () => {
    await renderWithProviders(
      <VerseActionsSheet
        translation="BSB"
        book="GEN"
        chapter={1}
        verse={1}
        text="In the beginning"
        onClose={() => {}}
      />,
    );
    await fireEvent.press(screen.getByRole('button', { name: 'Add a private note' }));
    expect(mockPush).toHaveBeenCalledWith({
      pathname: '/note',
      params: { book: 'GEN', chapter: '1', verse: '1' },
    });
  });
});
