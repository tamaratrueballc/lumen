import { Redirect } from 'expo-router';
import { useSettingsStore } from '@/lib/settings-store';

export default function Index() {
  const onboardingCompleted = useSettingsStore((s) => s.onboardingCompleted);
  return <Redirect href={onboardingCompleted ? '/today' : '/welcome'} />;
}
