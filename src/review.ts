import AsyncStorage from '@react-native-async-storage/async-storage';
import * as StoreReview from 'expo-store-review';
import { roundsBucket, setUserProps, track } from './analytics';

const KEY = 'tersten.roundsPlayed';
/**
 * Finished rounds, counted across launches, after which the App Store rating prompt is asked for.
 * The first comes one round before the first full-screen ad (see ads.tsx); a round that ends with an ad skips the prompt.
 * iOS itself shows the prompt at most three times a year, however often it is requested.
 */
const ASK_AT = [2, 12, 30];
/** Long enough for the result to be seen first. */
const DELAY = 1500;

/**
 * Call when a round ends. `ask` is false when a full-screen ad came up at the same moment: the round
 * still counts, but the rating prompt is not put on top of the ad. Never throws and never blocks the game.
 */
export async function roundPlayed(ask = true) {
  try {
    const n = (Number(await AsyncStorage.getItem(KEY)) || 0) + 1;
    await AsyncStorage.setItem(KEY, String(n));
    setUserProps({ rounds_total: roundsBucket(n) });
    if (!ask || !ASK_AT.includes(n) || !(await StoreReview.isAvailableAsync())) return;
    track('review_prompt', { count: n });
    setTimeout(() => { StoreReview.requestReview().catch(() => {}); }, DELAY);
  } catch {}
}
