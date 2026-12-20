import { fireEvent, screen } from '@testing-library/react-native';
import * as ExpoAudio from 'expo-audio';
import Lists from '../app/lists/index';
import ListScreen from '../app/lists/[id]';
import AddToList from '../app/add-to-list';
import { MUSIC, audioSource } from '@/features/listen/music';
import { playNextInQueue, usePlayerStore } from '@/features/listen/player';
import { activeLists, useListsStore } from '@/features/lists/lists-store';
import { verseText } from '@/features/bible/text';
import { useReaderStore } from '@/features/bible/reader-store';
import { useAccessStore } from '@/features/paywall/access';
import { renderWithProviders } from '../test-utils/render';

const mockPush = jest.fn();
const mockReplace = jest.fn();
const mockNavigate = jest.fn();
let mockParams: Record<string, string> = {};
jest.mock('expo-router', () => ({
  router: {
    push: (p: unknown) => mockPush(p),
    replace: (p: unknown) => mockReplace(p),
    navigate: (p: unknown) => mockNavigate(p),
    back: jest.fn(),
  },
  Stack: { Screen: () => null },
  useLocalSearchParams: () => mockParams,
}));

const audio = ExpoAudio as unknown as { __mockPlayer: Record<'replace' | 'play', jest.Mock> };
const demo = MUSIC.tracks.find((t) => t.id === 'demo-test-tone')!;
const psalm23 = verseText('BSB', 'PSA', 23, 1)!;

beforeEach(() => {
  useListsStore.setState({ lists: {} });
  useAccessStore.setState({ userId: 'u', access: { premium: true, source: 'invitation' } });
  usePlayerStore.setState({ trackId: null, sourceError: null, queue: null });
  Object.values(audio.__mockPlayer).forEach((m) => m.mockClear());
  mockPush.mockClear();
  mockReplace.mockClear();
  mockParams = {};
});

describe('my lists', () => {
  it('starts empty and creates a list', async () => {
    await renderWithProviders(<Lists />);
    expect(screen.getByText('No lists yet')).toBeOnTheScreen();
    await fireEvent.changeText(screen.getByLabelText('New list'), '  Morning  ');
    await fireEvent.press(screen.getByRole('button', { name: 'Create list' }));
    const [id, list] = activeLists(useListsStore.getState().lists)[0]!;
    expect(list.name).toBe('Morning');
    expect(mockPush).toHaveBeenCalledWith(`/lists/${id}`);
  });

  it('adds a verse and a song, and takes one out again', async () => {
    const id = useListsStore.getState().createList('Morning')!;
    mockParams = { kind: 'verse', book: 'PSA', chapter: '23', verse: '1' };
    await renderWithProviders(<AddToList />);
    await fireEvent.press(screen.getByRole('checkbox', { name: 'Morning' }));
    expect(useListsStore.getState().lists[id]!.items).toEqual([
      { kind: 'verse', book: 'PSA', chapter: 23, verse: 1 },
    ]);
    await fireEvent.changeText(screen.getByLabelText('New list'), 'Evening');
    await fireEvent.press(screen.getByRole('button', { name: 'Create and add' }));
    expect(activeLists(useListsStore.getState().lists)).toHaveLength(2);
    await fireEvent.press(screen.getByRole('checkbox', { name: 'Morning' }));
    expect(useListsStore.getState().lists[id]!.items).toEqual([]);
  });

  it('refuses a malformed item', async () => {
    mockParams = { kind: 'verse', book: 'NOPE', chapter: '1', verse: '1' };
    await renderWithProviders(<AddToList />);
    expect(screen.getByText('This list is not here any more')).toBeOnTheScreen();
  });

  it('shows the verse from the Bible in the app and opens it', async () => {
    const id = useListsStore.getState().createList('Morning')!;
    useListsStore.getState().toggleItem(id, { kind: 'verse', book: 'PSA', chapter: 23, verse: 1 });
    mockParams = { id };
    await renderWithProviders(<ListScreen />);
    await fireEvent.press(screen.getByText(`“${psalm23}”`));
    expect(useReaderStore.getState().position).toEqual({ book: 'PSA', chapter: 23 });
    expect(mockNavigate).toHaveBeenCalledWith('/bible');
  });

  it('plays the songs in order and reorders items', async () => {
    const id = useListsStore.getState().createList('Morning')!;
    const { toggleItem } = useListsStore.getState();
    toggleItem(id, { kind: 'verse', book: 'PSA', chapter: 23, verse: 1 });
    toggleItem(id, { kind: 'song', id: demo.id });
    mockParams = { id };
    await renderWithProviders(<ListScreen />);
    await fireEvent.press(screen.getByRole('button', { name: 'Play the songs in order' }));
    expect(audio.__mockPlayer.replace).toHaveBeenCalledWith(audioSource(demo));
    expect(usePlayerStore.getState().queue).toEqual({ name: 'Morning', ids: [demo.id], index: 0 });
    await fireEvent.press(screen.getByRole('button', { name: 'Move up: DEMO · Test tone' }));
    expect(useListsStore.getState().lists[id]!.items[0]).toEqual({ kind: 'song', id: demo.id });
    await fireEvent.press(screen.getByRole('button', { name: 'Remove from the list: Psalm 23:1' }));
    expect(useListsStore.getState().lists[id]!.items).toHaveLength(1);
  });

  it('deletes a list only after asking', async () => {
    const id = useListsStore.getState().createList('Morning')!;
    mockParams = { id };
    await renderWithProviders(<ListScreen />);
    await fireEvent.press(screen.getByRole('button', { name: 'Delete this list' }));
    expect(useListsStore.getState().lists[id]!.deleted).toBeUndefined();
    await fireEvent.press(screen.getByRole('button', { name: 'Delete list' }));
    expect(useListsStore.getState().lists[id]!.deleted).toBe(true);
    expect(mockReplace).toHaveBeenCalledWith('/lists');
  });
});

describe('play in order', () => {
  it('skips songs that are gone and stops at the end', () => {
    usePlayerStore.setState({
      trackId: 'first',
      queue: { name: 'L', ids: ['first', 'gone', demo.id], index: 0 },
    });
    expect(playNextInQueue()).toBe(true);
    expect(audio.__mockPlayer.replace).toHaveBeenCalledWith(audioSource(demo));
    expect(usePlayerStore.getState().queue?.index).toBe(2);
    expect(playNextInQueue()).toBe(false);
    expect(usePlayerStore.getState().queue).toBeNull();
  });

  it('choosing another song ends the queue', () => {
    usePlayerStore.setState({ trackId: demo.id, queue: { name: 'L', ids: [demo.id], index: 0 } });
    usePlayerStore.getState().setTrackId('other');
    expect(usePlayerStore.getState().queue).toBeNull();
  });
});
