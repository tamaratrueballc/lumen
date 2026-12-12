import type { EditorialBundle, EditorialItem, EditorialKind } from '@lumen/core';
import bundle from '../../../assets/content/editorial.json';

/**
 * Explanations, introductions and devotionals written and reviewed by people, built from
 * `content/` by `pnpm content:build`. Shipped inside the app: no server, works offline.
 */
export const EDITORIAL = bundle as unknown as EditorialBundle;

const BY_ID = new Map(EDITORIAL.items.map((i) => [i.id, i]));

export function getEditorialItem(id: string): EditorialItem | undefined {
  return BY_ID.get(id);
}

export function itemsOfKind(kind: EditorialKind, items = EDITORIAL.items): EditorialItem[] {
  return items.filter((i) => i.kind === kind);
}

/** Path of the screen that shows an item. */
export const articleHref = (id: string) => `/article/${encodeURIComponent(id)}` as const;
