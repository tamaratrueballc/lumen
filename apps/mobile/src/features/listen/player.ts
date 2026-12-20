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
  if (!shared) {
    shared = createAudioPlayer(null, { updateInterval: 500 });
    // One listener for the whole app: the next song of a list starts when one ends.
    shared.addListener?.('playbackStatusUpdate', (status) => {
      if (status.didJustFinish) playNextInQueue();
    });
  }
  return shared;
}

/** Songs playing one after another, as a list has them (D-37). */
export interface PlayerQueue {
  /** The list's name, shown on the player. */
  name: string;
  ids: string[];
  index: number;
}

interface PlayerState {
  trackId: string | null;
  /** Why a song from the server could not start (no connection and no kept copy, …). */
  sourceError: SongSourceError | null;
  queue: PlayerQueue | null;
  setTrackId: (id: string | null) => void;
}

/** The song loaded in the player (not persisted: the app starts silent). */
export const usePlayerStore = create<PlayerState>()((set) => ({
  trackId: null,
  sourceError: null,
  queue: null,
  setTrackId: (trackId) =>
    set((s) => ({
      trackId,
      sourceError: null,
      // Choosing a song that is not the queue's current one ends the queue.
      queue: s.queue && s.queue.ids[s.queue.index] === trackId ? s.queue : null,
    })),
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

/** Plays songs in order, starting with the first (only songs this person can play). */
export function playQueue(name: string, tracks: readonly MusicTrack[], start = 0) {
  const first = tracks[start];
  if (!first) return;
  usePlayerStore.setState({ queue: { name, ids: tracks.map((t) => t.id), index: start } });
  if (usePlayerStore.getState().trackId === first.id) {
    void getPlayer().seekTo(0);
    getPlayer().play();
    return;
  }
  return playTrack(first);
}

/** Moves to the next song of the queue that is still on the device or server; false at the end. */
export function playNextInQueue(): boolean {
  const { queue } = usePlayerStore.getState();
  if (!queue) return false;
  for (let i = queue.index + 1; i < queue.ids.length; i++) {
    const track = findTrack(queue.ids[i]);
    if (!track) continue;
    usePlayerStore.setState({ queue: { ...queue, index: i } });
    void playTrack(track);
    return true;
  }
  usePlayerStore.setState({ queue: null });
  return false;
}

/** The next song of the queue, to show on the player. */
export function useNextInQueue(): MusicTrack | undefined {
  const queue = usePlayerStore((s) => s.queue);
  const serverTracks = useServerSongsStore((s) => s.tracks);
  if (!queue) return undefined;
  for (const id of queue.ids.slice(queue.index + 1)) {
    const track = getTrack(id) ?? serverTracks.find((t) => t.id === id);
    if (track) return track;
  }
  return undefined;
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
  // A finished song goes back to the start, ready to play again (unless a list goes on).
  useEffect(() => {
    if (status.didJustFinish && !usePlayerStore.getState().queue) void player.seekTo(0);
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
