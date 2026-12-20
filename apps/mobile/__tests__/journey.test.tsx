import { fireEvent, screen } from '@testing-library/react-native';
import JourneyScreen from '../app/journey/index';
import JourneyDayScreen from '../app/journey/[day]';
import { JOURNEY, journeyDay } from '@/features/journey/content';
import { JourneyCard } from '@/features/journey/JourneyCard';
import { progressOf, useJourneyStore } from '@/features/journey/journey-store';
import { useReaderStore } from '@/features/bible/reader-store';
import { useAccessStore } from '@/features/paywall/access';
import { renderWithProviders } from '../test-utils/render';

const mockPush = jest.fn();
const mockReplace = jest.fn();
const mockNavigate = jest.fn();
let mockParams: Record<string, string> = {};
jest.mock('expo-router', () => ({
  router: {
    push: (p: unknown) => mockPush(p),
    replace: (p: unknown) => mockReplace(p),
    navigate: (p: unknown) => mockNavigate(p),
    back: jest.fn(),
  },
  Stack: { Screen: () => null },
  useLocalSearchParams: () => mockParams,
}));

const free = () =>
  useAccessStore.setState({ userId: null, access: { premium: false, source: null } });

beforeEach(() => {
  useJourneyStore.setState({ marks: {} });
  useAccessStore.setState({ userId: 'u', access: { premium: true, source: 'invitation' } });
  mockPush.mockClear();
  mockReplace.mockClear();
  mockNavigate.mockClear();
});

describe('journey content shipped in the app', () => {
  it('has the days in order, each naming its reviewer', () => {
    expect(JOURNEY.formatVersion).toBe(1);
    JOURNEY.days.forEach((d, i) => {
      if (i) expect(d.day).toBeGreaterThan(JOURNEY.days[i - 1]!.day);
      expect(d.reviewer).not.toBe('');
      if (!d.pending) expect(d.reviewedAt).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    });
    expect(JOURNEY.includesPending).toBe(JOURNEY.days.some((d) => d.pending));
  });
});

describe('Psalms journey', () => {
  it('suggests the first day not done', async () => {
    useJourneyStore.setState({ marks: { '1': { completedOn: '2026-12-20', updatedAt: 'x' } } });
    await renderWithProviders(<JourneyCard />);
    await fireEvent.press(screen.getByRole('button', { name: /Day 2 · Psalm 2/ }));
    expect(mockPush).toHaveBeenCalledWith('/journey/2');
  });

  it('shows a day: the psalm, its question, and marks it done', async () => {
    mockParams = { day: '23' };
    await renderWithProviders(<JourneyDayScreen />);
    const text = journeyDay(23);
    if (text) expect(screen.getByText(text.prompt)).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole('button', { name: 'Read Psalm 23' }));
    expect(useReaderStore.getState().position).toMatchObject({ book: 'PSA', chapter: 23 });
    expect(mockNavigate).toHaveBeenCalledWith('/bible');

    await fireEvent.press(screen.getByRole('button', { name: 'Write in my journal' }));
    expect(mockPush).toHaveBeenCalledWith(expect.objectContaining({ pathname: '/journal-entry' }));

    await fireEvent.press(screen.getByRole('button', { name: 'Mark this day as done' }));
    expect(progressOf(useJourneyStore.getState().marks)[23]).toBeDefined();
    await fireEvent.press(screen.getByRole('button', { name: 'Done · tap to undo' }));
    expect(progressOf(useJourneyStore.getState().marks)[23]).toBeUndefined();
  });

  it('keeps the first seven days free for everyone', async () => {
    free();
    mockParams = { day: '7' };
    await renderWithProviders(<JourneyDayScreen />);
    expect(screen.getByRole('button', { name: 'Read Psalm 7' })).toBeOnTheScreen();
  });

  it('locks the later days without LUMEN Plus, never as a dead end', async () => {
    free();
    mockParams = { day: '8' };
    await renderWithProviders(<JourneyDayScreen />);
    expect(screen.queryByRole('button', { name: 'Read Psalm 8' })).toBeNull();
    expect(screen.getByText('Continue the journey with LUMEN Plus')).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'See LUMEN Plus' })).toBeOnTheScreen();
  });

  it('lists all 150 days with progress', async () => {
    useJourneyStore.setState({ marks: { '1': { completedOn: '2026-12-20', updatedAt: 'x' } } });
    await renderWithProviders(<JourneyScreen />);
    expect(screen.getByText('1 of 150 days done')).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: /^Day 150 · Psalm 150/ })).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole('button', { name: 'Continue with day 2' }));
    expect(mockPush).toHaveBeenCalledWith('/journey/2');
  });

  it('answers a day outside the journey with a way back', async () => {
    mockParams = { day: '151' };
    await renderWithProviders(<JourneyDayScreen />);
    expect(screen.getByText('This day isn’t part of the journey.')).toBeOnTheScreen();
  });
});
