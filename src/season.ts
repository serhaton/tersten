import { CONCEPTS, MIX, type Concept } from './concepts';

/**
 * The New Year season, 1 December to 6 January in the device's own time. It comes back by itself
 * every year: there are no over-the-air updates, so nothing seasonal may need a release to end.
 */
export function inSeason(now = new Date()) {
  const m = now.getMonth(), d = now.getDate();
  return m === 11 || (m === 0 && d <= 6);
}

/** 8 pm on this season's New Year's Eve; null out of season and once it has passed. */
export function newYearsEve(now = new Date()): Date | null {
  if (now.getMonth() !== 11) return null;
  const eve = new Date(now.getFullYear(), 11, 31, 20, 0, 0);
  return now < eve ? eve : null;
}

const NOEL = CONCEPTS.find(c => c.id === 'noel')!;

/** The theme the app opens on: New Year in season, the mix otherwise. */
export const startConcept = (): Concept => (inSeason() ? NOEL : MIX);

/** The themes in the order the home screen lists them: New Year leads in season. */
export const themes = (): Concept[] =>
  inSeason() ? [NOEL, MIX, ...CONCEPTS.filter(c => c !== NOEL)] : [MIX, ...CONCEPTS];
