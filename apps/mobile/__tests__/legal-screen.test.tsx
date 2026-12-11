import { screen } from '@testing-library/react-native';
import { LEGAL_DOCUMENTS } from '@lumen/i18n';
import LegalDocumentScreen from '../app/legal/[document]';
import { renderWithProviders } from '../test-utils/render';

let mockParams: { document: string } = { document: 'privacy' };
jest.mock('expo-router', () => ({
  router: { back: jest.fn() },
  // The title goes to the native header, which is not rendered in tests.
  Stack: { Screen: () => null },
  useLocalSearchParams: () => mockParams,
}));
jest.mock('@/lib/network', () => ({ useIsOffline: () => false }));

describe('legal document screen', () => {
  it('shows the privacy policy with its version and sections', async () => {
    mockParams = { document: 'privacy' };
    await renderWithProviders(<LegalDocumentScreen />);
    const doc = LEGAL_DOCUMENTS.privacy;
    expect(
      screen.getByText(`Last updated ${doc.updated} · version ${doc.version}`),
    ).toBeOnTheScreen();
    expect(screen.getByText('Religious beliefs (special category data)')).toBeOnTheScreen();
  });

  it('explains when a document does not exist, with a way back', async () => {
    mockParams = { document: 'cookies' };
    await renderWithProviders(<LegalDocumentScreen />);
    expect(screen.getByText('Document not found')).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Back' })).toBeOnTheScreen();
  });
});
