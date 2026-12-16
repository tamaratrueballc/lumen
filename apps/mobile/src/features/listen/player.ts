import { useEffect } from 'react';
import {
  createAudioPlayer,
  setAudioModeAsync,
  useAudioPlayerStatus,
  type AudioPlayer,
} from 'expo-audio';
import { create } from 'zustand';
import type { MusicTrack } from '@lumen/core';
import { audioSource, getTrack } from './music';
import { useServerSongsStore } from './server-songs';
import { remoteSongSource, type SongSourceError } from './song-files';

/** How far the back and forward buttons jump, in seconds. */
export const SKIP_SECONDS = 15;

/**
 * One player for the whole app, so the mini player, the Listen tab and the player screen
 * all show the same song. Nothing about what someone listens to leaves the device.
 */
let shared: AudioPlayer | null = null;
let modeSet = false;

export function getPlayer(): AudioPlayer {
  shared ??= createAudioPlayer(null, { updateInterval: 500 });
  return shared;
}

interface PlayerState {
  trackId: string | null;
  /** Why a song from the server could not start (no connection and no kept copy, …). */
  sourceError: SongSourceError | null;
  setTrackId: (id: string | null) => void;
}

/** The song loaded in the player (not persisted: the app starts silent). */
export const usePlayerStore = create<PlayerState>()((set) => ({
  trackId: null,
  sourceError: null,
  setTrackId: (trackId) => set({ trackId, sourceError: null }),
}));

/** A bundled song, or one from the server list kept on the device. */
export function findTrack(id: string | null | undefined): MusicTrack | undefined {
  if (!id) return undefined;
  return getTrack(id) ?? useServerSongsStore.getState().tracks.find((t) => t.id === id);
}

function announce(track: MusicTrack, player: AudioPlayer) {
  try {
    // Lock screen and notification controls (needed on Android to keep playing in the background).
    player.setActiveForLockScreen?.(true, { title: track.title, artist: track.artist });
  } catch {
    // Not available on this platform (web preview).
  }
}

async function startRemote(track: MusicTrack, player: AudioPlayer) {
  const source = await remoteSongSource(track);
  // Someone may have chosen another song meanwhile.
  if (usePlayerStore.getState().trackId !== track.id) return;
  if ('error' in source) {
    usePlayerStore.setState({ sourceError: source.error });
    return;
  }
  player.replace(source);
  announce(track, player);
  player.play();
}

async function prepareAudio() {
  if (modeSet) return;
  modeSet = true;
  try {
    await setAudioModeAsync({
      playsInSilentMode: true,
      shouldPlayInBackground: true,
      interruptionMode: 'doNotMix',
    });
  } catch {
    modeSet = false; // try again with the next song
  }
}

/**
 * Loads a song and starts it; the same song again just resumes. A song from the server
 * starts once its file is ready: the returned promise settles then (callers need not wait).
 */
export function playTrack(track: MusicTrack): Promise<void> | void {
  const player = getPlayer();
  const { trackId, setTrackId } = usePlayerStore.getState();
  const { sourceError } = usePlayerStore.getState();
  if (track.remote && (trackId !== track.id || sourceError)) {
    void prepareAudio();
    player.pause();
    setTrackId(track.id);
    return startRemote(track, player);
  }
  if (trackId !== track.id) {
    const source = audioSource(track);
    if (source === undefined) return;
    void prepareAudio();
    player.replace(source);
    setTrackId(track.id);
    announce(track, player);
  }
  player.play();
}

export function togglePlay(playing: boolean): void {
  const player = getPlayer();
  if (playing) player.pause();
  else player.play();
}

export function seekTo(seconds: number, duration: number): void {
  const end = duration > 0 ? duration : seconds;
  void getPlayer().seekTo(Math.min(Math.max(0, seconds), end));
}

/** The loaded song and the player's state, updated about twice a second. */
export function useNowPlaying() {
  const player = getPlayer();
  const status = useAudioPlayerStatus(player);
  const trackId = usePlayerStore((s) => s.trackId);
  const sourceError = usePlayerStore((s) => s.sourceError);
  const serverTracks = useServerSongsStore((s) => s.tracks);
  const track = getTrack(trackId) ?? serverTracks.find((t) => t.id === trackId);
  // A finished song goes back to the start, ready to play again.
  useEffect(() => {
    if (status.didJustFinish) void player.seekTo(0);
  }, [status.didJustFinish, player]);
  return {
    track,
    playing: status.playing,
    loading: !!track && !sourceError && !status.isLoaded,
    sourceError,
    position: status.currentTime,
    duration: status.duration > 0 ? status.duration : (track?.duration ?? 0),
  };
}
