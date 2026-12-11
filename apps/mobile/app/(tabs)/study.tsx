import { useTranslation } from 'react-i18next';
import { Library } from 'lucide-react-native';
import { ComingSoon, Screen } from '@/components';

export default function Study() {
  const { t } = useTranslation();
  return (
    <Screen title={t('study.title')}>
      <ComingSoon
        icon={Library}
        title={t('study.comingSoonTitle')}
        body={t('study.comingSoonBody')}
      />
    </Screen>
  );
}
