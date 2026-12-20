import { fireEvent, screen } from '@testing-library/react-native';
import { localDateKey } from '@lumen/core';
import ArticleScreen from '../app/article/[id]';
import StudyScreen from '../app/(tabs)/study';
import ThemeScreen from '../app/theme/[key]';
import { useReaderStore } from '@/features/bible/reader-store';
import { VerseActionsSheet } from '@/features/bible/VerseActionsSheet';
import { EDITORIAL, getEditorialItem } from '@/features/study/content';
import { ReviewSignature } from '@/features/study/ReviewSignature';
import { useAccessStore } from '@/features/paywall/access';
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
  useAccessStore.setState({ userId: 'u', access: { premium: true, source: 'invitation' } });
  mockPush.mockClear();
  mockNavigate.mockClear();
});

describe('content shipped in the app', () => {
  it('marks every DEMO sample and every unpublished draft', () => {
    expect(EDITORIAL.formatVersion).toBe(1);
    for (const item of EDITORIAL.items) {
      if (item.reviewer) expect(item.reviewer).not.toBe(item.author);
      if (item.demo) expect(item.title.startsWith('DEMO')).toBe(true);
    }
    expect(EDITORIAL.includesDemo).toBe(EDITORIAL.items.some((i) => i.demo));
    expect(EDITORIAL.includesPending).toBe(EDITORIAL.items.some((i) => i.pending));
  });
});

describe('Study tab', () => {
  it('lists introductions, explanations and devotionals, and opens one', async () => {
    await renderWithProviders(<StudyScreen />);
    expect(screen.getByRole('header', { name: 'Explanations' })).toBeOnTheScreen();
    expect(screen.getByRole('header', { name: 'Book introductions' })).toBeOnTheScreen();
    expect(screen.getByRole('header', { name: 'Devotionals' })).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole('button', { name: 'The Lord is my shepherd' }));
    expect(mockPush).toHaveBeenCalledWith('/article/psalm-23');
  });

  it('shows only themes that have something written', async () => {
    await renderWithProviders(<StudyScreen />);
    expect(screen.getByRole('button', { name: 'Finding peace' })).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Grace and forgiveness' })).toBeOnTheScreen();
  });

  it('a theme lists its items, and an empty theme says so', async () => {
    mockParams = { key: 'rest' };
    await renderWithProviders(<ThemeScreen />);
    expect(screen.getByRole('button', { name: 'The Lord is my shepherd' })).toBeOnTheScreen();
    mockParams = { key: 'joy' };
    await renderWithProviders(<ThemeScreen />);
    expect(screen.getByText('Nothing on this theme yet')).toBeOnTheScreen();
  });
});

describe('article screen', () => {
  it('without LUMEN Plus, shows the summary and the way to LUMEN Plus instead of the text', async () => {
    useAccessStore.setState({ userId: null, access: { premium: false, source: null } });
    mockParams = { id: 'john-3-16-21' };
    await renderWithProviders(<ArticleScreen />);
    expect(screen.getByText('Read it with LUMEN Plus')).toBeOnTheScreen();
    expect(screen.queryByRole('header', { name: 'Sources' })).toBeNull();
    await fireEvent.press(screen.getByRole('button', { name: 'See LUMEN Plus' }));
    expect(mockPush).toHaveBeenCalledWith('/subscribe');
  });

  it('shows the text and its sources, with no AI or review label', async () => {
    mockParams = { id: 'john-3-16-21' };
    await renderWithProviders(<ArticleScreen />);
    expect(screen.getByText('God so loved the world')).toBeOnTheScreen();
    expect(screen.queryByText(/AI assistance|review/i)).toBeNull();
    expect(screen.queryByText('Not published yet')).toBeNull();
    expect(screen.getByRole('header', { name: 'Sources' })).toBeOnTheScreen();
    expect(screen.getByText('John 3:16, BSB')).toBeOnTheScreen();
  });

  it('opens the passage in the reader at its first verse', async () => {
    mockParams = { id: 'john-3-16-21' };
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
    expect(mockPush).toHaveBeenCalledWith('/article/psalm-23');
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
    expect(getEditorialItem('john')?.kind).toBe('introduction');
  });
});

describe('review signature', () => {
  const base = getEditorialItem('psalm-23')!;
  it('says what the reviewer did, with the date', async () => {
    await renderWithProviders(
      <ReviewSignature
        item={{ ...base, pending: undefined, reviewer: 'Paul', reviewedAt: '2026-12-14' }}
      />,
    );
    expect(screen.getByText('Reviewed and approved by Paul · December 14, 2026')).toBeOnTheScreen();
    await renderWithProviders(
      <ReviewSignature
        item={{
          ...base,
          pending: undefined,
          reviewer: 'Paul',
          reviewedAt: '2026-12-14',
          review: 'edited',
        }}
      />,
    );
    expect(screen.getByText('Edited and approved by Paul · December 14, 2026')).toBeOnTheScreen();
  });

  it('shows nothing for a text published without review (D-40)', async () => {
    await renderWithProviders(
      <ReviewSignature
        item={{ ...base, pending: undefined, reviewer: '', reviewedAt: '', aiDrafted: true }}
      />,
    );
    expect(screen.queryByText(/approved|AI/)).toBeNull();
  });
});
