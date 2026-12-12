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
