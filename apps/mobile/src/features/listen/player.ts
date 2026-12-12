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
  setTrackId: (id: string | null) => void;
}

/** The song loaded in the player (not persisted: the app starts silent). */
export const usePlayerStore = create<PlayerState>()((set) => ({
  trackId: null,
  setTrackId: (trackId) => set({ trackId }),
}));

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

/** Loads a song and starts it; the same song again just resumes. */
export function playTrack(track: MusicTrack): void {
  const player = getPlayer();
  const { trackId, setTrackId } = usePlayerStore.getState();
  if (trackId !== track.id) {
    const source = audioSource(track);
    if (source === undefined) return;
    void prepareAudio();
    player.replace(source);
    setTrackId(track.id);
    try {
      // Lock screen and notification controls (needed on Android to keep playing in the background).
      player.setActiveForLockScreen?.(true, { title: track.title, artist: track.artist });
    } catch {
      // Not available on this platform (web preview).
    }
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
  const track = getTrack(usePlayerStore((s) => s.trackId));
  // A finished song goes back to the start, ready to play again.
  useEffect(() => {
    if (status.didJustFinish) void player.seekTo(0);
  }, [status.didJustFinish, player]);
  return {
    track,
    playing: status.playing,
    loading: !!track && !status.isLoaded,
    position: status.currentTime,
    duration: status.duration > 0 ? status.duration : (track?.duration ?? 0),
  };
}
