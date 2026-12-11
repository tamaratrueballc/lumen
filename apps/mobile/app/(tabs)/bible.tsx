import { useTranslation } from 'react-i18next';
import { BookOpen } from 'lucide-react-native';
import { Card, ComingSoon, Screen } from '@/components';
import { TranslationNotice } from '@/features/bible/TranslationNotice';
import { TranslationPicker } from '@/features/bible/TranslationPicker';

export default function Bible() {
  const { t } = useTranslation();
  return (
    <Screen title={t('bible.title')}>
      <TranslationNotice />
      <Card>
        <TranslationPicker />
      </Card>
      <ComingSoon
        icon={BookOpen}
        title={t('bible.comingSoonTitle')}
        body={t('bible.comingSoonBody')}
      />
    </Screen>
  );
}
