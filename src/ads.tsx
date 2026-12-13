import { createContext, type ReactNode, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { Platform, StyleSheet, View } from 'react-native';
import { isRunningInExpoGo } from 'expo';
import { type AnalyticsEvents, track } from './analytics';

// Your real AdMob ad unit IDs go here (AdMob console > Apps > Ad units).
// Debug builds always use Google's test ads, so you never click your own real ads.
const AD_UNITS = {
  banner: Platform.select({ ios: 'ca-app-pub-4475107857161348/5488945951', default: 'ca-app-pub-xxxxxxxxxxxxxxxx/xxxxxxxxxx' }),
  interstitial: Platform.select({ ios: 'ca-app-pub-4475107857161348/6362421808', default: 'ca-app-pub-xxxxxxxxxxxxxxxx/xxxxxxxxxx' }),
};

/**
 * Full-screen ads come after every third finished round and at the end of a two-player match, with
 * two rules so they never follow each other closely:
 * - a match-end ad needs at least MIN_GAP rounds since the last ad (matters for one-round matches);
 * - a third-round ad is left out when the match ends in the next round: the match-end ad comes instead.
 */
const ROUNDS_PER_INTERSTITIAL = 3;
const MIN_GAP = 2;

// Expo Go has no AdMob native code, so ads stay off there instead of crashing.
// EXPO_PUBLIC_NO_ADS=1 builds an ad-free copy for family devices (never set it for the store build).
const Ads: typeof import('react-native-google-mobile-ads') | null = isRunningInExpoGo() || process.env.EXPO_PUBLIC_NO_ADS === '1'
  ? null
  // eslint-disable-next-line @typescript-eslint/no-require-imports -- must not load in Expo Go
  : require('react-native-google-mobile-ads');

const unit = (key: keyof typeof AD_UNITS) => {
  if (!Ads) return null;
  if (__DEV__) return key === 'banner' ? Ads.TestIds.BANNER : Ads.TestIds.INTERSTITIAL;
  const id = AD_UNITS[key];
  return id.includes('xxxx') ? null : id; // not filled in yet: no ads in release builds
};

type AdsApi = {
  enabled: boolean;
  /** A full-screen ad is on screen right now. */
  showing: boolean;
  /**
   * Call once when a round ends (the answer is revealed). `left` is the number of rounds still to
   * play in the two-player match, 0 for its last round; leave it out where there is no match (solo).
   */
  roundFinished: (left?: number) => void;
  /**
   * Shows the full-screen ad when one is due and loaded, and says whether it did. Called the moment a
   * two-player round ends, and again before the next round in case the ad was not loaded by then.
   * `from` names the moment, for analytics.
   */
  showIfDue: (from: AnalyticsEvents['ad_interstitial']['from']) => boolean;
};

const AdsContext = createContext<AdsApi>({ enabled: false, showing: false, roundFinished: () => {}, showIfDue: () => false });

const noInterstitial = () => ({ status: 'idle' as const, show: () => {}, load: () => {} });
const useInterstitial = Ads ? Ads.useInterstitialAd : noInterstitial;

export function AdsProvider({ children }: { children: ReactNode }) {
  const [ready, setReady] = useState(false);
  /** Rounds finished since the last ad became due. */
  const since = useRef(0);
  const due = useRef(false);

  useEffect(() => {
    if (!Ads) return;
    const ads = Ads;
    (async () => {
      // Shows Google's consent form where the law requires it (EEA, UK); a no-op elsewhere.
      let canRequest = true;
      try {
        const info = await ads.AdsConsent.gatherConsent();
        canRequest = info.canRequestAds;
      } catch {}
      if (!canRequest) return;
      // Family party game: only ads suitable for general audiences with parental guidance.
      await ads.default().setRequestConfiguration({ maxAdContentRating: ads.MaxAdContentRating.PG });
      await ads.default().initialize();
      setReady(true);
    })().catch(() => {});
  }, []);

  const interstitial = useInterstitial({ adUnitId: unit('interstitial'), autoLoad: ready });
  const { status, load, show } = interstitial;

  // Get the next one ready as soon as the last one is dismissed.
  useEffect(() => {
    if (status === 'closed') load();
  }, [status, load]);

  const api = useMemo<AdsApi>(() => ({
    enabled: ready,
    showing: status === 'showing',
    roundFinished: (left = Infinity) => {
      since.current += 1;
      const matchEnd = left === 0 && since.current >= MIN_GAP;
      const third = since.current >= ROUNDS_PER_INTERSTITIAL && left !== 1;
      if (matchEnd || third) { due.current = true; since.current = 0; }
    },
    showIfDue: from => {
      if (!due.current || status !== 'loaded') return false;
      due.current = false;
      show();
      track('ad_interstitial', { from });
      return true;
    },
  }), [ready, status, show]);

  return <AdsContext.Provider value={api}>{children}</AdsContext.Provider>;
}

export const useAds = () => useContext(AdsContext);

/** Banner pinned under the game screen. Renders nothing while ads are off. */
export function BannerSlot({ bottomInset }: { bottomInset: number }) {
  const { enabled } = useAds();
  const id = unit('banner');
  if (!Ads || !enabled || !id) return null;
  const { BannerAd, BannerAdSize } = Ads;
  return (
    <View style={[styles.banner, { paddingBottom: bottomInset }]}>
      {/* Fixed 320x50: the taller adaptive sizes would push the game cards off screen. */}
      <BannerAd unitId={id} size={BannerAdSize.BANNER} />
    </View>
  );
}

const styles = StyleSheet.create({
  banner: { alignItems: 'center', backgroundColor: 'rgba(0,0,0,0.35)' },
});
