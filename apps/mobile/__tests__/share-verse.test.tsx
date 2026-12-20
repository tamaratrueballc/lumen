import { act, fireEvent, screen } from '@testing-library/react-native';
import { captureRef } from 'react-native-view-shot';
import * as Sharing from 'expo-sharing';
import { localDateKey } from '@lumen/core';
import ShareVerse, { SHARE_WIDTH } from '../app/share-verse';
import {
  dailyDevotional,
  dailyItemId,
  dailyVerseRef,
  useDailyTextsStore,
  type DailyTextRow,
} from '@/features/daily/daily-texts';
import { DAILY_VERSES, dailyVerse } from '@/features/verses/daily-verse';
import { verseText } from '@/features/bible/text';
import { renderWithProviders } from '../test-utils/render';

jest.mock('expo-router', () => ({
  router: { push: jest.fn(), replace: jest.fn(), back: jest.fn(), canGoBack: () => true },
  Stack: { Screen: () => null },
  useLocalSearchParams: () => ({}),
}));

const today = new Date();
const row: DailyTextRow = {
  day: localDateKey(today),
  verse_book: 'PSA',
  verse_chapter: 23,
  verse_start: 1,
  verse_end: 1,
  devotional_title: 'The Lord is my shepherd',
  devotional_passage: 'Psalm 23',
  devotional_body: 'David knew sheep. He knew what it is to lead them to water.\n\nRead it slowly.',
};

describe('daily texts uploaded from the calendar (D-41)', () => {
  afterEach(() => useDailyTextsStore.setState({ rows: [] }));

  it('uses the uploaded verse for its day, in the reader’s translation', () => {
    const ref = dailyVerseRef([row], today);
    expect(ref).toMatchObject({ book: 'PSA', startChapter: 23, startVerse: 1 });
    const v = dailyVerse(DAILY_VERSES, 'BSB', today, verseText, ref);
    expect(v.text).toBe(verseText('BSB', 'PSA', 23, 1));
    expect(v.pending).toBe(false);
    expect(dailyVerseRef([row], new Date(2000, 0, 1))).toBeNull();
  });

  it('turns the uploaded devotional into an article', () => {
    const item = dailyDevotional([row], today);
    expect(item?.id).toBe(dailyItemId(row.day));
    expect(item?.title).toBe('The Lord is my shepherd');
    expect(item?.blocks.length).toBeGreaterThan(0);
    expect(dailyDevotional([{ ...row, devotional_title: null }], today)).toBeUndefined();
  });
});

describe('share the verse as an image', () => {
  it('captures the picture at full size and opens the share sheet', async () => {
    useDailyTextsStore.setState({ rows: [row] });
    await renderWithProviders(<ShareVerse />);
    const words = verseText('BSB', 'PSA', 23, 1)!;
    expect(screen.getByText(`“${words}”`, { includeHiddenElements: true })).toBeTruthy();
    expect(screen.getByRole('image', { name: new RegExp(words) })).toBeTruthy();
    await fireEvent.press(screen.getByRole('tab', { name: 'Reel or story' }));
    await fireEvent.press(screen.getByRole('tab', { name: 'Cream' }));
    await act(async () => {
      await fireEvent.press(screen.getByText('Share image'));
    });
    expect(captureRef).toHaveBeenCalledWith(
      expect.anything(),
      expect.objectContaining({ format: 'png', width: SHARE_WIDTH, height: 1920 }),
    );
    expect(Sharing.shareAsync).toHaveBeenCalledWith(
      'file:///tmp/verse.png',
      expect.objectContaining({ mimeType: 'image/png' }),
    );
    useDailyTextsStore.setState({ rows: [] });
  });
});
