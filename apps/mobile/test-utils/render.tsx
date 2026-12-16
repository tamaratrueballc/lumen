import type { ReactElement } from 'react';
import { render } from '@testing-library/react-native';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { I18nextProvider } from 'react-i18next';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { initI18n } from '@/lib/i18n';
import { ThemeProvider } from '@/theme/ThemeProvider';

const i18n = initI18n();

// Fixed sizes so components that read safe-area insets (sheets, screens) render in tests.
const metrics = {
  frame: { x: 0, y: 0, width: 390, height: 844 },
  insets: { top: 47, left: 0, right: 0, bottom: 34 },
};

export async function renderWithProviders(ui: ReactElement) {
  // A fresh query cache per test, without retries.
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={queryClient}>
      <SafeAreaProvider initialMetrics={metrics}>
        <I18nextProvider i18n={i18n}>
          <ThemeProvider>{ui}</ThemeProvider>
        </I18nextProvider>
      </SafeAreaProvider>
    </QueryClientProvider>,
  );
}
