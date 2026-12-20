import type { JourneyBundle, JourneyDay } from '@lumen/core';
import bundle from '../../../assets/content/journey-psalms.json';

/** The Psalms journey texts, built from `content/journeys/psalms/` by `pnpm content:build`. */
export const JOURNEY = bundle as unknown as JourneyBundle;
const BY_DAY = new Map(JOURNEY.days.map((d) => [d.day, d]));

/** The reviewed text of a day, if it has one yet. Without it the day still shows its psalm. */
export const journeyDay = (day: number): JourneyDay | undefined => BY_DAY.get(day);

export const journeyHref = (day: number) => `/journey/${day}` as const;
