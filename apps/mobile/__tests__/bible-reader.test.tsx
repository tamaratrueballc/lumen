import { fireEvent, screen } from '@testing-library/react-native';
import type { BundledChapter } from '@lumen/core';
import { activeEntries, useAnnotationsStore } from '@/features/bible/annotations-store';
import { removedElsewhere, rowsToEntries } from '@/features/bible/annotations-sync';
import { ChapterText, toBlocks } from '@/features/bible/ChapterText';
import { loadChapter } from '@/features/bible/text';
import { renderWithProviders } from '../test-utils/render';

describe('annotations store (saved by reference, never text)', () => {
  beforeEach(() => useAnnotationsStore.getState().clearAll());

  it('toggles a favourite and keeps a tombstone for sync', () => {
    const s = useAnnotationsStore.getState();
    s.toggleFavorite('JHN', 3, 16);
    expect(activeEntries(useAnnotationsStore.getState().favorites).map(([k]) => k)).toEqual([
      'JHN.3.16',
    ]);
    useAnnotationsStore.getState().toggleFavorite('JHN', 3, 16);
    const fav = useAnnotationsStore.getState().favorites['JHN.3.16'];
    expect(fav?.deleted).toBe(true);
    expect(activeEntries(useAnnotationsStore.getState().favorites)).toEqual([]);
  });

  it('stores only the reference and colour of a highlight', () => {
    useAnnotationsStore.getState().setHighlight('PSA', 23, 1, 'sage');
    const entry = useAnnotationsStore.getState().highlights['PSA.23.1'];
    expect(Object.keys(entry ?? {}).sort()).toEqual(['color', 'updatedAt']);
    useAnnotationsStore.getState().setHighlight('PSA', 23, 1, null);
    expect(useAnnotationsStore.getState().highlights['PSA.23.1']?.deleted).toBe(true);
  });

  it('ignores removing a highlight that does not exist', () => {
    useAnnotationsStore.getState().setHighlight('PSA', 1, 1, null);
    expect(useAnnotationsStore.getState().highlights).toEqual({});
  });

  it('merges server copies when they are newer (last change wins)', () => {
    useAnnotationsStore.setState({
      highlights: { 'GEN.1.1': { color: 'gold', updatedAt: '2026-01-02T00:00:00Z' } },
    });
    useAnnotationsStore.getState().mergeRemote({
      favorites: {},
      highlights: {
        'GEN.1.1': { color: 'rose', updatedAt: '2026-01-01T00:00:00Z' },
        'GEN.1.2': { color: 'sky', updatedAt: '2026-01-03T00:00:00Z' },
      },
    });
    const h = useAnnotationsStore.getState().highlights;
    expect(h['GEN.1.1']?.color).toBe('gold');
    expect(h['GEN.1.2']?.color).toBe('sky');
  });

  it('drops only tombstones the server has applied', () => {
    useAnnotationsStore.setState({
      favorites: {
        'GEN.1.1': { updatedAt: 'a', deleted: true },
        'GEN.1.2': { updatedAt: 'b' },
      },
    });
    useAnnotationsStore.getState().dropTombstones('favorites', ['GEN.1.1', 'GEN.1.2']);
    expect(Object.keys(useAnnotationsStore.getState().favorites)).toEqual(['GEN.1.2']);
  });
});

describe('annotations sync helpers', () => {
  it('maps server rows to entries, skipping chapter bookmarks and unknown colours', () => {
    const out = rowsToEntries(
      [
        { book_code: 'JHN', chapter: 3, verse: 16, updated_at: 't1' },
        { book_code: 'JHN', chapter: 3, verse: null, updated_at: 't2' },
      ],
      [
        { book_code: 'PSA', chapter: 23, verse: 1, updated_at: 't3', color: 'gold' },
        { book_code: 'PSA', chapter: 23, verse: 2, updated_at: 't4', color: 'purple' },
      ],
    );
    expect(out.favorites).toEqual({ 'JHN.3.16': { updatedAt: 't1' } });
    expect(out.highlights).toEqual({ 'PSA.23.1': { color: 'gold', updatedAt: 't3' } });
  });

  it('detects entries removed on another device since the last sync', () => {
    const local = {
      'A.1.1': { updatedAt: '2026-01-01' }, // synced before, now gone on the server
      'A.1.2': { updatedAt: '2026-03-01' }, // made after the last sync: upload it
      'A.1.3': { updatedAt: '2026-01-01' }, // still on the server
    };
    expect(removedElsewhere(local, { 'A.1.3': {} }, '2026-02-01')).toEqual(['A.1.1']);
    expect(removedElsewhere(local, {}, null)).toEqual([]);
  });
});

describe('chapter layout', () => {
  const chapter: BundledChapter = {
    n: 1,
    v: [
      { n: 1, t: 'One.', h: 'Heading', p: 1 },
      { n: 2, t: 'Two.' },
      { n: 3, t: 'Line one', q: 1 },
      { n: 4, t: 'Line two', q: 2 },
      { n: 5, t: 'Prose again.', p: 1 },
    ],
  };

  it('groups paragraphs, headings and poetry lines without changing words', () => {
    const blocks = toBlocks(chapter);
    expect(blocks.map((b) => b.verses.map((v) => v.n))).toEqual([[1, 2], [3], [4], [5]]);
    expect(blocks[0]?.heading).toBe('Heading');
    expect(blocks[2]?.indent).toBe(2);
    expect(blocks.flatMap((b) => b.verses.map((v) => v.t))).toEqual(chapter.v.map((v) => v.t));
  });
});

describe('ChapterText', () => {
  it('shows the bundled BSB text of John 3:16 and lets a verse be chosen', async () => {
    const john3 = loadChapter('BSB', 'JHN', 3);
    expect(john3).not.toBeNull();
    const onSelect = jest.fn();
    await renderWithProviders(
      <ChapterText
        book="JHN"
        chapter={john3!}
        highlights={{}}
        selectedVerse={null}
        onSelectVerse={onSelect}
      />,
    );
    const verse = screen.getByRole('link', { name: /^Verse 16: For God so loved the world/ });
    await fireEvent.press(verse);
    expect(onSelect).toHaveBeenCalledWith(16);
  });
});
