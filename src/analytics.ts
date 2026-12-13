/**
 * Anonymous gameplay events, to learn how the game is played (which themes are picked, how long a
 * match is, where recording goes wrong, where players leave). Screens never call the analytics
 * library directly, only `track` here: the event names live in one place, and the provider behind
 * them (Firebase Analytics, see analytics.firebase.ts) can change without touching the game.
 *
 * Until a provider is connected with `setAnalyticsBackend`, events are dropped. Analytics must never
 * break the game: every error is swallowed.
 *
 * Nothing personal is sent: no recordings, no secret words, no player names, no free text.
 */

import type { ConceptId } from './concepts';

export type GameMode = 'duo' | 'solo' | 'intro';
/** word: player 1 says the word. copy: the backwards sound is imitated. */
export type TakePart = 'word' | 'copy';

/** Events and their values. Names follow Firebase's rules (lower case, underscores, at most 40 characters). */
export interface AnalyticsEvents {
  /** A game screen opened. `rounds` is the match length (two-player games only, 0 otherwise). */
  game_start: { mode: GameMode; theme: ConceptId; rounds: number };
  /** A recording was kept. `seconds` is its length after the silence is trimmed. */
  take: { mode: GameMode; part: TakePart; seconds: number };
  /** A recording failed. */
  take_error: { mode: GameMode; part: TakePart; reason: 'mic_denied' | 'too_short' | 'start_failed' | 'read_failed' };
  /**
   * A round was played to the end: judged in a two-player game, the copy heard back in solo.
   * `word`: how the secret word was chosen. `retakes`: takes thrown away with "Again" in this round.
   * `listens`: taps on the backwards sound. `slow`: "Slow" was on at some point. `seconds`: round length.
   */
  round_end: {
    mode: GameMode;
    theme: ConceptId;
    round: number;
    result: 'correct' | 'wrong' | 'solo';
    word: 'suggested' | 'typed' | 'none';
    suggests: number;
    retakes: number;
    listens: number;
    slow: boolean;
    seconds: number;
  };
  /** "Restart round" in the middle of a round. */
  round_restart: { mode: GameMode; step: string };
  /** The last round of a two-player match was judged. `margin`: score difference. `named`: player names typed (0-2). */
  match_end: { rounds: number; result: 'win' | 'draw'; margin: number; named: number };
  /** Back to the home screen from a game. */
  game_exit: { mode: GameMode; theme: ConceptId; rounds_done: number; mid_round: boolean; seconds: number };
  /** The try-out ended: played through, or skipped at `step`. */
  intro_end: { result: 'done' | 'skipped'; step: string };
  theme_select: { theme: ConceptId };
  rounds_change: { rounds: number };
  setting_change: { setting: 'language' | 'sound' | 'howto'; choice: string };
  /** The New Year's Eve reminder row. denied: notifications are off for the app. */
  reminder: { action: 'set' | 'cancel' | 'denied' };
  /** A full-screen ad came up. `from`: the moment it was shown at. */
  ad_interstitial: { from: 'score' | 'next' | 'restart' | 'exit' };
  /** The rating prompt was asked for (iOS decides whether it shows). `count`: rounds finished so far. */
  review_prompt: { count: number };
}

export type AnalyticsEvent = keyof AnalyticsEvents;

/** Lasting properties, to group players (all anonymous). */
export interface AnalyticsUserProps {
  app_lang?: string;
  sound?: string;
  rounds_pref?: string;
  /** Rounds finished across launches, in buckets: 0, 1-2, 3-9, 10-29, 30+. */
  rounds_total?: string;
}

export interface AnalyticsBackend {
  log(event: string, params: Record<string, string | number>): void | Promise<void>;
  setUserProps(props: Record<string, string>): void | Promise<void>;
  screen(name: string): void | Promise<void>;
}

let backend: AnalyticsBackend | null = null;

export function setAnalyticsBackend(next: AnalyticsBackend | null): void {
  backend = next;
}

function safely(run: (backend: AnalyticsBackend) => void | Promise<void>): void {
  if (!backend) return;
  try {
    void Promise.resolve(run(backend)).catch(() => undefined);
  } catch {
    // An analytics error never reaches the game.
  }
}

export function track<E extends AnalyticsEvent>(event: E, params: AnalyticsEvents[E]): void {
  safely(b => {
    const flat: Record<string, string | number> = {};
    for (const [key, value] of Object.entries(params)) {
      flat[key] = typeof value === 'boolean' ? (value ? 1 : 0) : (value as string | number);
    }
    return b.log(event, flat);
  });
}

export function setUserProps(props: AnalyticsUserProps): void {
  safely(b => b.setUserProps(props as Record<string, string>));
}

export function trackScreen(name: string): void {
  safely(b => b.screen(name));
}

/** Bucket for the `rounds_total` user property. */
export function roundsBucket(n: number): string {
  return n <= 0 ? '0' : n <= 2 ? '1-2' : n <= 9 ? '3-9' : n <= 29 ? '10-29' : '30+';
}
