import { fireEvent, screen } from '@testing-library/react-native';
import { localDateKey } from '@lumen/core';
import ArticleScreen from '../app/article/[id]';
import StudyScreen from '../app/(tabs)/study';
import ThemeScreen from '../app/theme/[key]';
import { useReaderStore } from '@/features/bible/reader-store';
import { VerseActionsSheet } from '@/features/bible/VerseActionsSheet';
import { EDITORIAL, getEditorialItem } from '@/features/study/content';
import { renderWithProviders } from '../test-utils/render';

const mockPush = jest.fn();
const mockNavigate = jest.fn();
let mockParams: Record<string, string> = {};
jest.mock('expo-router', () => ({
  router: {
    push: (p: string) => mockPush(p),
    navigate: (p: string) => mockNavigate(p),
    back: jest.fn(),
  },
  Stack: { Screen: () => null },
  useLocalSearchParams: () => mockParams,
}));

beforeEach(() => {
  mockPush.mockClear();
  mockNavigate.mockClear();
});

describe('content shipped in the app', () => {
  it('contains only published, reviewed items, all clearly marked when DEMO', () => {
    expect(EDITORIAL.formatVersion).toBe(1);
    for (const item of EDITORIAL.items) {
      expect(item.reviewer).not.toBe('');
      expect(item.reviewer).not.toBe(item.author);
      if (item.demo) expect(item.title.startsWith('DEMO')).toBe(true);
    }
    expect(EDITORIAL.includesDemo).toBe(EDITORIAL.items.some((i) => i.demo));
  });
});

describe('Study tab', () => {
  it('lists introductions, explanations and devotionals, and opens one', async () => {
    await renderWithProviders(<StudyScreen />);
    expect(screen.getByRole('header', { name: 'Explanations' })).toBeOnTheScreen();
    expect(screen.getByRole('header', { name: 'Book introductions' })).toBeOnTheScreen();
    expect(screen.getByRole('header', { name: 'Devotionals' })).toBeOnTheScreen();
    await fireEvent.press(
      screen.getByRole('button', { name: 'DEMO — Sample explanation of Psalm 23' }),
    );
    expect(mockPush).toHaveBeenCalledWith('/article/demo-psalm-23');
  });

  it('shows only themes that have something written', async () => {
    await renderWithProviders(<StudyScreen />);
    expect(screen.getByRole('button', { name: 'Finding peace' })).toBeOnTheScreen();
    expect(screen.queryByRole('button', { name: 'Grace and forgiveness' })).toBeNull();
  });

  it('a theme lists its items, and an empty theme says so', async () => {
    mockParams = { key: 'rest' };
    await renderWithProviders(<ThemeScreen />);
    expect(
      screen.getByRole('button', { name: 'DEMO — Sample explanation of Psalm 23' }),
    ).toBeOnTheScreen();
    mockParams = { key: 'forgiveness' };
    await renderWithProviders(<ThemeScreen />);
    expect(screen.getByText('Nothing on this theme yet')).toBeOnTheScreen();
  });
});

describe('article screen', () => {
  it('shows the text, who wrote and reviewed it, its sources and the DEMO warning', async () => {
    mockParams = { id: 'demo-john-3-16-21' };
    await renderWithProviders(<ArticleScreen />);
    expect(screen.getByText('DEMO — Sample explanation of John 3:16–21')).toBeOnTheScreen();
    expect(screen.getByText('Written by DEMO Author')).toBeOnTheScreen();
    expect(screen.getByText(/^Reviewed by DEMO Reviewer on /)).toBeOnTheScreen();
    expect(screen.getByText('Sample text (DEMO)')).toBeOnTheScreen();
    expect(screen.getByRole('header', { name: 'Sources' })).toBeOnTheScreen();
    expect(screen.getByText('John 3:16, BSB')).toBeOnTheScreen();
  });

  it('opens the passage in the reader at its first verse', async () => {
    mockParams = { id: 'demo-john-3-16-21' };
    await renderWithProviders(<ArticleScreen />);
    await fireEvent.press(screen.getByRole('button', { name: 'Read John 3:16–21' }));
    const reader = useReaderStore.getState();
    expect(reader.position).toEqual({ book: 'JHN', chapter: 3 });
    expect(reader.focusVerse).toBe(16);
    expect(mockNavigate).toHaveBeenCalledWith('/bible');
  });

  it('explains when an item does not exist', async () => {
    mockParams = { id: 'removed-item' };
    await renderWithProviders(<ArticleScreen />);
    expect(screen.getByText('This text is not available')).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Back to Study' })).toBeOnTheScreen();
  });
});

describe('explanations from the reader', () => {
  it('offers the explanation of a verse that has one', async () => {
    const onClose = jest.fn();
    await renderWithProviders(
      <VerseActionsSheet
        translation="BSB"
        book="PSA"
        chapter={23}
        verse={1}
        text="The LORD is my shepherd; I shall not want."
        onClose={onClose}
      />,
    );
    await fireEvent.press(screen.getByRole('button', { name: 'Read the explanation' }));
    expect(onClose).toHaveBeenCalled();
    expect(mockPush).toHaveBeenCalledWith('/article/demo-psalm-23');
  });

  it('shows no link for a verse without an explanation', async () => {
    await renderWithProviders(
      <VerseActionsSheet
        translation="BSB"
        book="GEN"
        chapter={1}
        verse={1}
        text="In the beginning God created the heavens and the earth."
        onClose={() => {}}
      />,
    );
    expect(screen.queryByRole('button', { name: 'Read the explanation' })).toBeNull();
  });
});

describe('sample data sanity', () => {
  it('every devotional date is a real calendar day', () => {
    for (const item of EDITORIAL.items)
      if (item.date) expect(localDateKey(new Date(`${item.date}T12:00:00`))).toBe(item.date);
    expect(getEditorialItem('demo-john')?.kind).toBe('introduction');
  });
});
