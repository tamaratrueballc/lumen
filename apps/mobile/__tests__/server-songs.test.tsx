import { act, fireEvent, screen, waitFor } from '@testing-library/react-native';
import { onlineManager } from '@tanstack/react-query';
import * as ExpoAudio from 'expo-audio';
import * as FileSystem from 'expo-file-system';
import PlayerScreen from '../app/player';
import { PassageSongs } from '@/features/listen/PassageSongs';
import { playTrack, usePlayerStore } from '@/features/listen/player';
import { tracksFromRows, useServerSongsStore, type SongRow } from '@/features/listen/server-songs';
import { renderWithProviders } from '../test-utils/render';

const mockInvoke = jest.fn();
jest.mock('@/lib/supabase', () => ({
  supabase: { functions: { invoke: (...args: unknown[]) => mockInvoke(...args) } },
}));
jest.mock('@tanstack/react-query', () => {
  const actual = jest.requireActual('@tanstack/react-query');
  // The list itself is not fetched in these tests: it is put in the kept store directly.
  return { ...actual, useQuery: () => ({ data: undefined }) };
});
jest.mock('expo-router', () => ({
  router: { push: jest.fn(), navigate: jest.fn(), back: jest.fn() },
  Stack: { Screen: () => null },
  useLocalSearchParams: () => ({}),
}));

const audio = ExpoAudio as unknown as {
  __mockPlayer: Record<'replace' | 'play' | 'pause', jest.Mock>;
};
const files = FileSystem as unknown as { __kept: Set<string> };

const ID = '6f1c1d4e-1b7a-4c55-9a51-2f0f8d3c9a10';
const row: SongRow = {
  id: ID,
  title: 'The Good Shepherd',
  artist: 'Echoes of the Psalms',
  lyrics: '[Verse 1]\nThe Lord is my shepherd\n\n[Chorus]\nI shall not want',
  audio_key: `songs/${ID}/the-good-shepherd.mp3`,
  duration_seconds: 245,
  song_passages: [
    { book_code: 'PSA', start_chapter: 23, start_verse: null, end_chapter: 23, end_verse: null },
    { book_code: 'JHN', start_chapter: 10, start_verse: 11, end_chapter: 10, end_verse: 18 },
  ],
};
const [song] = tracksFromRows([row]);

beforeEach(() => {
  usePlayerStore.setState({ trackId: null, sourceError: null });
  useServerSongsStore.setState({ tracks: [song!] });
  Object.values(audio.__mockPlayer).forEach((m) => m.mockClear());
  mockInvoke.mockReset();
  files.__kept.clear();
  onlineManager.setOnline(true);
});

describe('songs from the server', () => {
  it('become tracks with every passage, and rows without audio are left out', () => {
    expect(song).toMatchObject({
      id: ID,
      remote: true,
      audio: 'the-good-shepherd.mp3',
      duration: 245,
      passage: { book: 'PSA', startChapter: 23 },
    });
    expect(song!.passages).toHaveLength(2);
    expect(song!.lyrics.map((s) => s.label)).toEqual(['Verse 1', 'Chorus']);
    expect(tracksFromRows([{ ...row, audio_key: null }])).toEqual([]);
    expect(tracksFromRows([{ ...row, song_passages: [] }])).toEqual([]);
  });

  it('show under every chapter they sing, in any book', async () => {
    const view = await renderWithProviders(<PassageSongs book="JHN" chapter={10} />);
    expect(screen.getByText('The Good Shepherd')).toBeTruthy();
    await view.unmount();
    await renderWithProviders(<PassageSongs book="JHN" chapter={11} />);
    expect(screen.queryByText('The Good Shepherd')).toBeNull();
  });

  it('play through a short-lived link, then from the copy kept in the app', async () => {
    mockInvoke.mockResolvedValue({ data: { url: 'https://r2.example/signed' }, error: null });
    await act(() => playTrack(song!) as Promise<void>);
    expect(mockInvoke).toHaveBeenCalledWith('song-audio', {
      body: { action: 'play', songId: ID },
    });
    expect(audio.__mockPlayer.replace).toHaveBeenCalledWith({ uri: 'https://r2.example/signed' });
    expect(audio.__mockPlayer.play).toHaveBeenCalled();
    expect(files.__kept.size).toBe(1);

    // Later, without a connection: the kept copy plays and the server is not asked.
    usePlayerStore.setState({ trackId: null });
    mockInvoke.mockClear();
    onlineManager.setOnline(false);
    await act(() => playTrack(song!) as Promise<void>);
    expect(mockInvoke).not.toHaveBeenCalled();
    expect(audio.__mockPlayer.replace).toHaveBeenLastCalledWith({
      uri: `file:///documents/songs/${ID}-the-good-shepherd.mp3`,
    });
  });

  it('without a connection and no kept copy, the player says so and offers to try again', async () => {
    onlineManager.setOnline(false);
    await act(() => playTrack(song!) as Promise<void>);
    expect(usePlayerStore.getState().sourceError).toBe('offline');
    expect(audio.__mockPlayer.replace).not.toHaveBeenCalled();
    await renderWithProviders(<PlayerScreen />);
    expect(screen.getByText(/needs a connection the first time/)).toBeTruthy();

    onlineManager.setOnline(true);
    mockInvoke.mockResolvedValue({ data: { url: 'https://r2.example/signed' }, error: null });
    await fireEvent.press(screen.getByRole('button', { name: 'Try again' }));
    await waitFor(() =>
      expect(audio.__mockPlayer.replace).toHaveBeenCalledWith({ uri: 'https://r2.example/signed' }),
    );
    expect(usePlayerStore.getState().sourceError).toBeNull();
  });
});

describe('synced lyrics', () => {
  const synced = tracksFromRows([
    {
      ...row,
      song_cues: [
        {
          line_index: 0,
          line_text: 'The Lord is my shepherd',
          starts_at_ms: 12000,
          book_code: 'PSA',
          chapter: 23,
          verse: 1,
        },
        {
          line_index: 1,
          line_text: 'Old words, since changed',
          starts_at_ms: 20000,
          book_code: null,
          chapter: null,
          verse: null,
        },
      ],
    },
  ])[0]!;

  it('keep only the lines that still match the lyrics', () => {
    expect(synced.cues).toEqual([
      {
        at: 12,
        line: 0,
        text: 'The Lord is my shepherd',
        verse: { book: 'PSA', chapter: 23, verse: 1 },
      },
    ]);
    expect(song!.cues).toBeUndefined();
  });

  it('highlight the verse being sung, open it, and jump to a line', async () => {
    const status = (ExpoAudio as unknown as { __mockStatus: { currentTime: number } }).__mockStatus;
    status.currentTime = 13;
    useServerSongsStore.setState({ tracks: [synced] });
    usePlayerStore.setState({ trackId: ID });
    await renderWithProviders(<PlayerScreen />);
    expect(screen.getByText('Now singing · Psalm 23:1')).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: 'Read Psalm 23:1' }));
    const { router } = jest.requireMock('expo-router') as { router: { navigate: jest.Mock } };
    expect(router.navigate).toHaveBeenCalledWith('/bible');
    await fireEvent.press(screen.getByRole('button', { name: 'The Lord is my shepherd' }));
    expect(
      (ExpoAudio as unknown as { __mockPlayer: { seekTo: jest.Mock } }).__mockPlayer.seekTo,
    ).toHaveBeenLastCalledWith(12);
    status.currentTime = 0;
  });
});
