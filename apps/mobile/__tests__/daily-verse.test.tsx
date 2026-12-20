import { fireEvent, screen } from '@testing-library/react-native';
import Today from '../app/(tabs)/today';
import { DAILY_VERSES, dailyVerse } from '@/features/verses/daily-verse';
import { verseText } from '@/features/bible/text';
import { useReaderStore } from '@/features/bible/reader-store';
import { renderWithProviders } from '../test-utils/render';

const mockNavigate = jest.fn();
jest.mock('expo-router', () => ({
  router: { push: jest.fn(), replace: jest.fn(), navigate: (p: unknown) => mockNavigate(p) },
  Stack: { Screen: () => null },
  useLocalSearchParams: () => ({}),
}));

describe('verse of the day', () => {
  it('takes the words from the Bible in the app, unchanged', () => {
    expect(DAILY_VERSES.references).toHaveLength(366);
    const day = new Date(2026, 0, 1);
    const v = dailyVerse(DAILY_VERSES, 'BSB', day);
    const ref = DAILY_VERSES.references[0]!;
    expect(v.book).toBe(ref.book);
    expect(v.text.startsWith(verseText('BSB', ref.book, ref.startChapter, ref.startVerse!)!)).toBe(
      true,
    );
    expect(v.translation).toBe('BSB');
  });

  it('from 2027 the built-in list no longer applies (D-42)', () => {
    const v = dailyVerse(DAILY_VERSES, 'BSB', new Date(2027, 0, 1));
    expect(v.reference).toBe('Psalm 119:105');
  });

  it('falls back to Psalm 119:105 when no list is published', () => {
    const v = dailyVerse(
      { formatVersion: 1, includesPending: false, references: [] },
      'BSB',
      new Date(),
    );
    expect(v.text).toBe('Your word is a lamp to my feet and a light to my path.');
  });

  it('joins a range and skips verses the translation lacks', () => {
    const list = {
      formatVersion: 1 as const,
      includesPending: true,
      references: Array(366).fill({
        book: 'JHN',
        startChapter: 3,
        startVerse: 16,
        endChapter: 3,
        endVerse: 17,
      }),
    };
    const read = (_c: string, _b: string, _ch: number, v: number) => (v === 16 ? 'A.' : 'B.');
    const v = dailyVerse(list, 'WEB', new Date(), read);
    expect(v.text).toBe('A. B.');
    expect(v.pending).toBe(true);
  });

  it('Today shows it and opens it in the Bible', async () => {
    await renderWithProviders(<Today />);
    const v = dailyVerse(DAILY_VERSES, 'BSB', new Date());
    fireEvent.press(screen.getByText(`“${v.text}”`));
    expect(useReaderStore.getState().position).toEqual({ book: v.book, chapter: v.chapter });
    expect(mockNavigate).toHaveBeenCalledWith('/bible');
  });
});
