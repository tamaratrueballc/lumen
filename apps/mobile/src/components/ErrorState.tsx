import { useTranslation } from 'react-i18next';
import { CircleAlert, WifiOff } from 'lucide-react-native';
import { EmptyState } from './EmptyState';

export interface ErrorStateProps {
  onRetry: () => void;
  offline?: boolean;
  title?: string;
  body?: string;
}

export function ErrorState({ onRetry, offline = false, title, body }: ErrorStateProps) {
  const { t } = useTranslation();
  return (
    <EmptyState
      icon={offline ? WifiOff : CircleAlert}
      title={title ?? (offline ? t('states.offlineTitle') : t('states.errorTitle'))}
      body={body ?? (offline ? t('states.offlineBody') : t('states.errorBody'))}
      action={{ label: t('common.retry'), onPress: onRetry }}
    />
  );
}
