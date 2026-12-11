import { useNetInfo } from '@react-native-community/netinfo';

/** True only when the device is known to be offline (unknown counts as online). */
export function useIsOffline(): boolean {
  const { isConnected } = useNetInfo();
  return isConnected === false;
}
