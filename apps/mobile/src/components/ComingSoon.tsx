import { useTranslation } from 'react-i18next';
import type { LucideIcon } from 'lucide-react-native';
import { EmptyState } from './EmptyState';

/** Shown for every feature not yet built — a clear state, never a dead button. */
export function ComingSoon({
  title,
  body,
  icon,
}: {
  title: string;
  body: string;
  icon?: LucideIcon;
}) {
  const { t } = useTranslation();
  return (
    <EmptyState
      eyebrow={t('common.comingSoon')}
      title={title}
      body={body}
      {...(icon ? { icon } : {})}
    />
  );
}
