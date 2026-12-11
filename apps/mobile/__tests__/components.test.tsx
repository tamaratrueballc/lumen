import { fireEvent, screen } from '@testing-library/react-native';
import { Button, Chip, ComingSoon, SourceBadge, VerseText } from '@/components';
import { renderWithProviders } from '../test-utils/render';

describe('base components', () => {
  it('Button exposes its label and fires onPress', async () => {
    const onPress = jest.fn();
    await renderWithProviders(<Button label="Continue" onPress={onPress} />);
    await fireEvent.press(screen.getByRole('button', { name: 'Continue' }));
    expect(onPress).toHaveBeenCalledTimes(1);
  });

  it('Button does not fire while loading', async () => {
    const onPress = jest.fn();
    await renderWithProviders(<Button label="Save" onPress={onPress} loading />);
    await fireEvent.press(screen.getByRole('button', { name: 'Save' }));
    expect(onPress).not.toHaveBeenCalled();
  });

  it('Chip reports its checked state to assistive tech', async () => {
    await renderWithProviders(<Chip label="Prayer" selected onPress={() => {}} />);
    expect(screen.getByRole('checkbox', { name: 'Prayer' })).toBeChecked();
  });

  it('ComingSoon shows a clear "Coming soon" state and no buttons', async () => {
    await renderWithProviders(<ComingSoon title="Study is coming soon" body="Soon." />);
    expect(screen.getByText('Coming soon')).toBeOnTheScreen();
    expect(screen.queryByRole('button')).toBeNull();
  });

  it('SourceBadge names the source and licence', async () => {
    await renderWithProviders(<SourceBadge source="BSB" license="public_domain" />);
    expect(screen.getByLabelText('Source: BSB, Public domain')).toBeOnTheScreen();
  });

  it('VerseText renders the text verbatim at the requested size', async () => {
    const text = 'Your word is a lamp to my feet and a light to my path.';
    await renderWithProviders(<VerseText text={text} fontSize={28} reference="Psalms 119:105" />);
    expect(screen.getByText(text)).toHaveStyle({ fontSize: 28, lineHeight: 45 });
    expect(screen.getByText('Psalms 119:105')).toBeOnTheScreen();
  });
});
