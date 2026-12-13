import { useEffect, useMemo, useState } from 'react';
import { Linking, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as Haptics from 'expo-haptics';
import Wallpaper from './Wallpaper';
import SettingsButton from './SettingsSheet';
import type { Concept } from './concepts';
import { type Reminder, cancelReminder, reminderState, setReminder } from './reminder';
import { themes } from './season';
import { MAX_ROUNDS, MIN_ROUNDS, useSettings } from './settings';
import { Button, Text, font, ink, useSize } from './ui';
import { sfx } from './sfx';
import { track } from './analytics';

type Props = {
  /** The word theme that is picked; its wallpaper is the background. */
  concept: Concept;
  onConcept: (c: Concept) => void;
  onPlay: (mode: 'duo' | 'solo') => void;
};

/** First screen: play straight away; the word theme is a choice underneath, not a gate. */
export default function Home({ concept, onConcept, onPlay }: Props) {
  const insets = useSafeAreaInsets();
  const { t, lang, rounds, setRounds } = useSettings();
  const { width, onLayout } = useSize();
  // Tablets and other wide windows get the same screen, scaled up.
  const k = width >= 700 ? 1.35 : 1;
  const styles = useMemo(() => makeStyles(k), [k]);
  const accent = concept.accent;
  const list = useMemo(() => themes(), []);
  /** The New Year's Eve reminder row; null hides it. */
  const [reminder, setRem] = useState<Reminder | null>(null);
  useEffect(() => { reminderState().then(setRem); }, []);
  const onReminder = () => {
    Haptics.selectionAsync();
    if (reminder === 'set') { cancelReminder().then(setRem); track('reminder', { action: 'cancel' }); return; }
    if (reminder === 'off') Linking.openSettings();
    // Asked again after a trip to Settings, too: the answer may have changed there.
    setReminder(t).then(r => {
      setRem(r);
      if (r === 'set' || r === 'off') track('reminder', { action: r === 'set' ? 'set' : 'denied' });
    });
  };

  return (
    <View style={styles.fill} onLayout={onLayout}>
      {/* Keyed, so the stickers are laid out again for the new theme. */}
      <Wallpaper key={concept.id} colors={concept.colors} stickers={concept.stickers} theme={concept.id === 'karisik' ? 'picker' : concept.id} home />
      <ScrollView alwaysBounceVertical={false} contentContainerStyle={[styles.content, { paddingTop: insets.top + 8, paddingBottom: insets.bottom + 24 }]}>
        <View style={styles.top}>
          <SettingsButton accent={accent} />
        </View>
        <View style={styles.body}>
          <Text style={styles.logo} numberOfLines={1} adjustsFontSizeToFit>{t.appName}</Text>
          <Text style={styles.sub}>{t.tagline}</Text>

          <View style={styles.card}>
            <Button label={`▶  ${t.play}`} color={accent} height={76} scale={k} onPress={() => onPlay('duo')} />
            {/* One line: who plays, then the length of the two-player game, picked right where it starts. */}
            <View style={styles.rounds}>
              <Text style={styles.hint} numberOfLines={1} adjustsFontSizeToFit>{t.playSub} · {t.rounds}</Text>
              {([-1, 1] as const).map(d => {
                const off = d < 0 ? rounds <= MIN_ROUNDS : rounds >= MAX_ROUNDS;
                const step = (
                  <Pressable
                    key={d}
                    disabled={off}
                    onPress={() => { Haptics.selectionAsync(); setRounds(rounds + d); track('rounds_change', { rounds: rounds + d }); }}
                    hitSlop={8}
                    style={[styles.step, { borderColor: accent }, off && styles.stepOff]}
                    accessibilityRole="button"
                    accessibilityLabel={`${t.rounds} ${d < 0 ? '−' : '+'}`}
                  >
                    {/* Drawn as bars: a font's plus and minus do not sit in the middle of the circle. */}
                    <View style={[styles.bar, { backgroundColor: accent }]} />
                    {d > 0 && <View style={[styles.bar, styles.barUp, { backgroundColor: accent }]} />}
                  </Pressable>
                );
                // The number sits between the two buttons.
                return d < 0 ? [step, <Text key="n" style={styles.roundsValue} accessibilityLabel={`${t.rounds}: ${rounds}`}>{rounds}</Text>] : step;
              })}
            </View>
            <Button label={t.solo} color={accent} outline height={52} scale={k} onPress={() => onPlay('solo')} />

            <View style={styles.line} />
            <Text style={styles.label}>{t.topic}</Text>
            <View style={styles.chips}>
              {list.map(c => {
                const on = c.id === concept.id;
                return (
                  <Pressable
                    key={c.id}
                    onPress={() => { Haptics.selectionAsync(); sfx.tap(c.id, 0.5); onConcept(c); if (!on) track('theme_select', { theme: c.id }); }}
                    style={[styles.chip, on && { backgroundColor: c.accent }]}
                    accessibilityRole="button"
                    accessibilityState={{ selected: on }}
                    accessibilityLabel={c.title[lang]}
                  >
                    <Text style={[styles.chipText, on && styles.chipOn]} numberOfLines={1}>{c.emoji} {c.title[lang]}</Text>
                  </Pressable>
                );
              })}
            </View>

            {reminder && (
              <Pressable
                onPress={onReminder}
                style={[styles.reminder, { borderColor: accent }, reminder === 'set' && styles.reminderSet]}
                accessibilityRole="button"
                accessibilityLabel={reminder === 'set' ? `${t.remindSet}. ${t.remindUndo}` : undefined}
              >
                <Text style={[styles.reminderText, { color: reminder === 'set' ? '#5A6690' : accent }]} numberOfLines={1} adjustsFontSizeToFit>
                  {reminder === 'set' ? `✓  ${t.remindSet}` : reminder === 'off' ? `🔕  ${t.remindOff}` : `🔔  ${t.remind}`}
                </Text>
                {/* A second tap takes the reminder back. */}
                {reminder === 'set' && <Text style={[styles.reminderUndo, { color: accent }]}>{t.remindUndo}</Text>}
              </Pressable>
            )}
          </View>
        </View>
      </ScrollView>
    </View>
  );
}

const makeStyles = (k: number) => StyleSheet.create({
  fill: { flex: 1 },
  content: { flexGrow: 1, paddingHorizontal: 16, alignItems: 'center' },
  top: { flexDirection: 'row', justifyContent: 'flex-end', width: '100%', maxWidth: 460 * k },
  body: { flexGrow: 1, justifyContent: 'center', width: '100%', maxWidth: 460 * k, alignItems: 'center', paddingBottom: 24 },
  logo: {
    fontFamily: font.black, fontSize: 60 * k, lineHeight: 70 * k, color: '#fff', textAlign: 'center',
    textShadowColor: 'rgba(0,0,0,0.25)', textShadowOffset: { width: 0, height: 4 }, textShadowRadius: 0,
  },
  sub: { fontFamily: font.medium, fontSize: 17 * k, lineHeight: 24 * k, color: '#fff', textAlign: 'center', marginBottom: 16 * k },
  card: {
    alignSelf: 'stretch', backgroundColor: 'rgba(255,255,255,0.95)', borderRadius: 30 * k, padding: 18 * k, gap: 10 * k,
    shadowColor: '#000', shadowOpacity: 0.22, shadowRadius: 14, shadowOffset: { width: 0, height: 8 },
  },
  hint: { fontFamily: font.medium, fontSize: 14 * k, lineHeight: 20 * k, color: '#5A6690', flexShrink: 1 },
  rounds: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6 * k, marginTop: -2 * k },
  roundsValue: { fontFamily: font.black, fontSize: 18 * k, lineHeight: 26 * k, color: ink, minWidth: 16 * k, textAlign: 'center' },
  step: { width: 30 * k, height: 30 * k, borderRadius: 15 * k, borderWidth: 2, alignItems: 'center', justifyContent: 'center', backgroundColor: '#fff' },
  stepOff: { opacity: 0.3 },
  bar: { position: 'absolute', width: 12 * k, height: 2.5 * k, borderRadius: 2 * k },
  barUp: { transform: [{ rotate: '90deg' }] },
  line: { height: 1, backgroundColor: '#E3E6F2', marginVertical: 4 * k },
  label: { fontFamily: font.bold, fontSize: 15 * k, lineHeight: 22 * k, color: '#5A6690' },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 * k },
  chip: { height: 44 * k, borderRadius: 22 * k, paddingHorizontal: 14 * k, justifyContent: 'center', backgroundColor: '#EEF1FA' },
  chipText: { fontFamily: font.bold, fontSize: 16 * k, lineHeight: 24 * k, color: ink },
  chipOn: { color: '#fff' },
  reminder: { height: 46 * k, borderRadius: 16 * k, borderWidth: 2, borderStyle: 'dashed', flexDirection: 'row', gap: 10 * k, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 12 * k, marginTop: 4 * k },
  reminderSet: { borderColor: 'transparent', backgroundColor: '#EEF1FA' },
  reminderText: { fontFamily: font.bold, fontSize: 16 * k, lineHeight: 24 * k, flexShrink: 1 },
  reminderUndo: { fontFamily: font.black, fontSize: 15 * k, lineHeight: 24 * k, textDecorationLine: 'underline' },
});
