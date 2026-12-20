/* global jest */
jest.mock('@react-native-async-storage/async-storage', () =>
  require('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);
jest.mock('@react-native-community/netinfo', () => ({
  useNetInfo: () => ({ isConnected: true }),
  addEventListener: () => () => {},
  default: { addEventListener: () => () => {} },
}));
// Reanimated 4's own mock boots Worklets, which cannot run under Jest's Node runtime.
// The app uses only this small surface, so it is stubbed here with plain React Native.
jest.mock('react-native-reanimated', () => {
  const { View } = require('react-native');
  return {
    __esModule: true,
    default: { View },
    useReducedMotion: () => false,
    useSharedValue: (value) => ({ value }),
    useAnimatedStyle: (factory) => factory(),
    withTiming: (value) => value,
    withRepeat: (value) => value,
    cancelAnimation: () => {},
  };
});
// expo-audio is native; tests drive a small fake player that records what was asked of it.
jest.mock('expo-audio', () => {
  const player = {
    replace: jest.fn(),
    play: jest.fn(),
    pause: jest.fn(),
    seekTo: jest.fn(() => Promise.resolve()),
    setActiveForLockScreen: jest.fn(),
  };
  const status = {
    playing: false,
    isLoaded: true,
    currentTime: 0,
    duration: 36,
    didJustFinish: false,
  };
  return {
    __mockPlayer: player,
    __mockStatus: status,
    createAudioPlayer: () => player,
    setAudioModeAsync: jest.fn(() => Promise.resolve()),
    useAudioPlayerStatus: () => ({ ...status }),
  };
});

// expo-file-system is native; songs kept on the device are a set of paths in memory.
jest.mock('expo-file-system', () => {
  const kept = new Set();
  const join = (parent, name) => `${parent.uri ?? parent}/${name}`;
  class Directory {
    constructor(parent, name) {
      this.uri = name ? join(parent, name) : String(parent);
    }
    get exists() {
      return true;
    }
    create() {}
  }
  class File {
    constructor(parent, name) {
      this.uri = join(parent, name);
    }
    get exists() {
      return kept.has(this.uri);
    }
    static downloadFileAsync = jest.fn(async (_url, file) => {
      kept.add(file.uri);
      return file;
    });
  }
  return { __kept: kept, Directory, File, Paths: { document: 'file:///documents' } };
});

// expo-crypto is native; tests use Node's secure random source.
jest.mock('expo-crypto', () => ({
  getRandomBytes: (n) => new Uint8Array(require('node:crypto').randomBytes(n)),
}));
// expo-secure-store is native (Keychain / Keystore); tests keep values in memory.
jest.mock('expo-secure-store', () => {
  const values = new Map();
  return {
    __values: values,
    getItemAsync: jest.fn(async (k) => (values.has(k) ? values.get(k) : null)),
    setItemAsync: jest.fn(async (k, v) => void values.set(k, v)),
    deleteItemAsync: jest.fn(async (k) => void values.delete(k)),
  };
});

// expo-notifications is native; tests see what was scheduled.
jest.mock('expo-notifications', () => {
  const scheduled = new Map();
  const permission = { granted: true, canAskAgain: true };
  return {
    __scheduled: scheduled,
    __permission: permission,
    AndroidImportance: { DEFAULT: 3 },
    SchedulableTriggerInputTypes: { DAILY: 'daily' },
    getPermissionsAsync: jest.fn(async () => ({ ...permission })),
    requestPermissionsAsync: jest.fn(async () => ({ ...permission })),
    setNotificationChannelAsync: jest.fn(async () => null),
    cancelScheduledNotificationAsync: jest.fn(async (id) => void scheduled.delete(id)),
    scheduleNotificationAsync: jest.fn(async (request) => {
      scheduled.set(request.identifier, request);
      return request.identifier;
    }),
  };
});

// Capturing a view and the share sheet are native; tests check what was asked of them.
jest.mock('react-native-view-shot', () => ({
  captureRef: jest.fn(() => Promise.resolve('file:///tmp/verse.png')),
}));
jest.mock('expo-sharing', () => ({
  isAvailableAsync: jest.fn(() => Promise.resolve(true)),
  shareAsync: jest.fn(() => Promise.resolve()),
}));
