import { fireEvent, screen } from '@testing-library/react-native';
import * as ExpoAudio from 'expo-audio';
import { songsForChapter } from '@lumen/core';
import Listen from '../app/(tabs)/listen';
import PlayerScreen from '../app/player';
import { MiniPlayer } from '@/features/listen/MiniPlayer';
import { MUSIC, audioSource } from '@/features/listen/music';
import { PassageSongs } from '@/features/listen/PassageSongs';
import { usePlayerStore } from '@/features/listen/player';
import { renderWithProviders } from '../test-utils/render';

const mockPush = jest.fn();
const mockNavigate = jest.fn();
jest.mock('expo-router', () => ({
  router: {
    push: (p: unknown) => mockPush(p),
    navigate: (p: unknown) => mockNavigate(p),
    back: jest.fn(),
  },
  Stack: { Screen: () => null },
  useLocalSearchParams: () => ({}),
}));

const audio = ExpoAudio as unknown as {
  __mockPlayer: Record<'replace' | 'play' | 'pause' | 'seekTo', jest.Mock>;
  __mockStatus: { playing: boolean; currentTime: number };
};
const demo = MUSIC.tracks.find((t) => t.id === 'demo-test-tone')!;

beforeEach(() => {
  usePlayerStore.setState({ trackId: null, sourceError: null });
  Object.values(audio.__mockPlayer).forEach((m) => m.mockClear());
  audio.__mockStatus.playing = false;
  audio.__mockStatus.currentTime = 0;
  mockPush.mockClear();
  mockNavigate.mockClear();
});

describe('music bundled with the app', () => {
  it('has the DEMO test tone in development builds, with its audio', () => {
    expect(demo.demo).toBe(true);
    expect(audioSource(demo)).toBeDefined();
    expect(MUSIC.includesDemo).toBe(true);
  });

  it('finds the songs for a chapter', () => {
    expect(songsForChapter(MUSIC.tracks, 'PSA', 46).map((t) => t.id)).toContain('demo-test-tone');
    expect(songsForChapter(MUSIC.tracks, 'PSA', 23)).not.toContain(demo);
  });
});

describe('Listen', () => {
  it('lists songs, says they are not for release, and plays one', async () => {
    await renderWithProviders(<Listen />);
    expect(screen.getByText(/never in the store version/)).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: /DEMO · Test tone/ }));
    expect(audio.__mockPlayer.replace).toHaveBeenCalledWith(audioSource(demo));
    expect(audio.__mockPlayer.play).toHaveBeenCalled();
    expect(usePlayerStore.getState().trackId).toBe('demo-test-tone');
    expect(mockPush).toHaveBeenCalledWith('/player');
  });

  it('the same song again resumes instead of reloading', async () => {
    usePlayerStore.setState({ trackId: 'demo-test-tone' });
    await renderWithProviders(<Listen />);
    expect(screen.getByText('Now playing')).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: /DEMO · Test tone/ }));
    expect(audio.__mockPlayer.replace).not.toHaveBeenCalled();
    expect(audio.__mockPlayer.play).toHaveBeenCalled();
  });
});

describe('mini player', () => {
  it('with nothing playing, leads to Listen (no dead play button)', async () => {
    await renderWithProviders(<MiniPlayer />);
    expect(screen.queryByRole('button', { name: 'Play' })).toBeNull();
    await fireEvent.press(screen.getByRole('button', { name: /Nothing playing/ }));
    expect(mockNavigate).toHaveBeenCalledWith('/listen');
  });

  it('shows the song and pauses it', async () => {
    usePlayerStore.setState({ trackId: 'demo-test-tone' });
    audio.__mockStatus.playing = true;
    await renderWithProviders(<MiniPlayer />);
    expect(screen.getByText('DEMO · Test tone')).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: 'Pause' }));
    expect(audio.__mockPlayer.pause).toHaveBeenCalled();
    await fireEvent.press(screen.getByRole('button', { name: /Now playing: DEMO/ }));
    expect(mockPush).toHaveBeenCalledWith('/player');
  });
});

describe('player screen', () => {
  it('says when nothing is loaded', async () => {
    await renderWithProviders(<PlayerScreen />);
    expect(screen.getByText('This song is not available')).toBeTruthy();
  });

  it('shows the song, its words and the DEMO notice, and skips', async () => {
    usePlayerStore.setState({ trackId: 'demo-test-tone' });
    audio.__mockStatus.currentTime = 10;
    await renderWithProviders(<PlayerScreen />);
    expect(screen.getByText('DEMO sample')).toBeTruthy();
    expect(screen.getByText('Be still and know that I am God;')).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: 'Forward 15 seconds' }));
    expect(audio.__mockPlayer.seekTo).toHaveBeenLastCalledWith(25);
    await fireEvent.press(screen.getByRole('button', { name: 'Back 15 seconds' }));
    expect(audio.__mockPlayer.seekTo).toHaveBeenLastCalledWith(0);
    await fireEvent.press(screen.getByRole('button', { name: 'Play' }));
    expect(audio.__mockPlayer.play).toHaveBeenCalled();
    await fireEvent.press(screen.getByRole('button', { name: 'Read Psalm 46' }));
    expect(mockNavigate).toHaveBeenCalledWith('/bible');
  });
});

describe('songs under a chapter', () => {
  it('appear only under the chapter they sing', async () => {
    const view = await renderWithProviders(<PassageSongs book="PSA" chapter={46} />);
    expect(screen.getByText('Songs from this chapter')).toBeTruthy();
    await view.unmount();
    await renderWithProviders(<PassageSongs book="JHN" chapter={46} />);
    expect(screen.queryByText('Songs from this chapter')).toBeNull();
  });
});
