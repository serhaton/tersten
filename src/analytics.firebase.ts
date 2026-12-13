/**
 * Firebase Analytics behind analytics.ts. Only App.tsx calls `startAnalytics`, once at launch; the
 * game sends its events through `track` in analytics.ts.
 *
 * Collection is off in development builds (running with Metro) and in store-screenshot builds, so
 * test sessions never mix with real players' data. Expo Go has no Firebase native code: there,
 * analytics simply stays off.
 */
import { isRunningInExpoGo } from 'expo';
import { setAnalyticsBackend } from './analytics';
import { SHOTS } from './shot';

/**
 * Parameters registered as text dimensions in Google Analytics (scripts/analytics/ga_definitions.py).
 * A number sent for a dimension shows up empty there, so these are sent as text; metrics stay numbers.
 */
const DIMENSION_PARAMS = new Set([
  'mode',
  'theme',
  'rounds',
  'part',
  'reason',
  'round',
  'result',
  'word',
  'slow',
  'step',
  'mid_round',
  'setting',
  'choice',
  'action',
  'from',
]);

export function toFirebaseParams(params: Record<string, string | number>): Record<string, string | number> {
  const out: Record<string, string | number> = {};
  for (const [key, value] of Object.entries(params)) {
    out[key] = DIMENSION_PARAMS.has(key) ? String(value) : value;
  }
  return out;
}

let started = false;

export function startAnalytics(): void {
  if (started || isRunningInExpoGo()) return;
  started = true;
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports -- must not load in Expo Go
    const fa = require('@react-native-firebase/analytics') as typeof import('@react-native-firebase/analytics');
    const analytics = fa.getAnalytics();
    void fa.setAnalyticsCollectionEnabled(analytics, !__DEV__ && !SHOTS).catch(() => undefined);
    setAnalyticsBackend({
      log: (event, params) => fa.logEvent(analytics, event, toFirebaseParams(params)),
      setUserProps: props => fa.setUserProperties(analytics, props),
      screen: name => fa.logScreenView(analytics, { screen_name: name, screen_class: name }),
    });
  } catch {
    // No Firebase in this build (an old development client, say): analytics stays off.
  }
}
