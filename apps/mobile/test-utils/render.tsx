import type { ReactElement } from 'react';
import { render } from '@testing-library/react-native';
import { I18nextProvider } from 'react-i18next';
import { initI18n } from '@/lib/i18n';
import { ThemeProvider } from '@/theme/ThemeProvider';

const i18n = initI18n();

export async function renderWithProviders(ui: ReactElement) {
  return render(
    <I18nextProvider i18n={i18n}>
      <ThemeProvider>{ui}</ThemeProvider>
    </I18nextProvider>,
  );
}
