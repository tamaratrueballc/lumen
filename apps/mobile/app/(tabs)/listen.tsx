import { useTranslation } from 'react-i18next';
import { Headphones } from 'lucide-react-native';
import { ComingSoon, Screen } from '@/components';

export default function Listen() {
  const { t } = useTranslation();
  return (
    <Screen title={t('listen.title')}>
      <ComingSoon
        icon={Headphones}
        title={t('listen.comingSoonTitle')}
        body={t('listen.comingSoonBody')}
      />
    </Screen>
  );
}
