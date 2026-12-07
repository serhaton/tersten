import { type ReactNode, useEffect, useMemo, useState } from 'react';
import { Animated, Easing, StyleSheet, View } from 'react-native';
import { Text, useSize } from './ui';
import { LinearGradient } from 'expo-linear-gradient';
import Svg, { Circle, G, Line, Path, Polygon, Rect } from 'react-native-svg';
import type { ConceptId } from './concepts';

type Props = {
  colors: [string, string, string];
  stickers: string[];
  theme?: ConceptId | 'picker';
  /** Home screen: leaves out decor that sits where the title is, such as the Christmas star. */
  home?: boolean;
};

/** A small seeded random, so every concept always gets the same wallpaper. */
function rng(seed: number) {
  return () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
}

export default function Wallpaper({ colors, stickers, theme = 'picker', home }: Props) {
  const { width: w, height: h, onLayout } = useSize();

  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none" onLayout={onLayout}>
      <LinearGradient colors={colors} style={StyleSheet.absoluteFill} start={{ x: 0.1, y: 0 }} end={{ x: 0.9, y: 1 }} />
      <Svg width={w} height={h} style={StyleSheet.absoluteFill}>
        <Decor theme={theme} w={w} h={h} home={home} />
      </Svg>
      <Stickers stickers={stickers} w={w} h={h} seed={theme.length * 977 + stickers.length} />
    </View>
  );
}

function Decor({ theme, w, h, home }: { theme: Props['theme']; w: number; h: number; home?: boolean }) {
  const rand = rng(42);
  switch (theme) {
    case 'futbol': {
      // Mowed pitch stripes with the halfway line and centre circle.
      const stripe = h / 9;
      return (
        <G>
          {Array.from({ length: 9 }, (_, i) =>
            i % 2 ? <Rect key={i} x={0} y={i * stripe} width={w} height={stripe} fill="#fff" opacity={0.07} /> : null,
          )}
          <G stroke="#fff" strokeWidth={4} opacity={0.35} fill="none">
            <Line x1={0} y1={h / 2} x2={w} y2={h / 2} />
            <Circle cx={w / 2} cy={h / 2} r={w * 0.22} />
            <Circle cx={w / 2} cy={h / 2} r={5} fill="#fff" />
            <Rect x={w * 0.2} y={-4} width={w * 0.6} height={h * 0.12} />
            <Rect x={w * 0.2} y={h * 0.88} width={w * 0.6} height={h * 0.12 + 4} />
          </G>
        </G>
      );
    }
    case 'noel': {
      // Falling snow, a big star, and snowy hills with pine trees. The star sits under the score row of the game.
      const snow = Array.from({ length: 70 }, () => [rand() * w, rand() * h * 0.85, rand() * 2.6 + 1]);
      const tree = (x: number, y: number, s: number) => (
        <G key={`${x}`} fill="#0A2F2B" opacity={0.85}>
          <Polygon points={`${x},${y - s * 2.2} ${x - s * 0.7},${y - s * 1.2} ${x + s * 0.7},${y - s * 1.2}`} />
          <Polygon points={`${x},${y - s * 1.7} ${x - s * 0.95},${y - s * 0.55} ${x + s * 0.95},${y - s * 0.55}`} />
          <Polygon points={`${x},${y - s * 1.1} ${x - s * 1.2},${y + s * 0.15} ${x + s * 1.2},${y + s * 0.15}`} />
          <Rect x={x - s * 0.16} y={y + s * 0.15} width={s * 0.32} height={s * 0.4} />
        </G>
      );
      return (
        <G>
          {snow.map(([x, y, r], i) => <Circle key={i} cx={x} cy={y} r={r} fill="#fff" opacity={0.75} />)}
          {!home && (
            <G>
              <Circle cx={w * 0.13} cy={h * 0.235} r={w * 0.1} fill="#fff" opacity={0.08} />
              <Polygon
                points={Array.from({ length: 10 }, (_, i) => {
                  const a = (Math.PI / 5) * i - Math.PI / 2, r = (i % 2 ? 0.023 : 0.05) * w;
                  return `${w * 0.13 + Math.cos(a) * r},${h * 0.235 + Math.sin(a) * r}`;
                }).join(' ')}
                fill="#FFD76A" opacity={0.95}
              />
            </G>
          )}
          {tree(w * 0.14, h * 0.84, w * 0.07)}
          {tree(w * 0.86, h * 0.83, w * 0.085)}
          {tree(w * 0.67, h * 0.86, w * 0.05)}
          <Path d={`M0 ${h * 0.87} Q ${w * 0.3} ${h * 0.8} ${w * 0.6} ${h * 0.86} T ${w} ${h * 0.84} V ${h} H 0 Z`} fill="#fff" opacity={0.92} />
          <Path d={`M0 ${h * 0.93} Q ${w * 0.4} ${h * 0.88} ${w} ${h * 0.94} V ${h} H 0 Z`} fill="#E6F0FA" opacity={0.95} />
        </G>
      );
    }
    case 'unluler': {
      // Spotlight beams from the top and sparkles.
      const sparkles = Array.from({ length: 16 }, () => [rand() * w, rand() * h, rand() * 6 + 4]);
      return (
        <G>
          <Polygon points={`${w * 0.15},0 ${w * 0.25},0 ${w * 0.65},${h} ${-w * 0.25},${h}`} fill="#fff" opacity={0.1} />
          <Polygon points={`${w * 0.75},0 ${w * 0.85},0 ${w * 1.25},${h} ${w * 0.35},${h}`} fill="#fff" opacity={0.1} />
          {sparkles.map(([x, y, s], i) => (
            <Path key={i} d={`M${x} ${y - s} L${x + s * 0.3} ${y - s * 0.3} L${x + s} ${y} L${x + s * 0.3} ${y + s * 0.3} L${x} ${y + s} L${x - s * 0.3} ${y + s * 0.3} L${x - s} ${y} L${x - s * 0.3} ${y - s * 0.3} Z`} fill="#FFF3B0" opacity={0.8} />
          ))}
        </G>
      );
    }
    case 'arabalar': {
      // A tilted chequered flag band and speed lines.
      const size = 22;
      const cols = Math.ceil((w * 1.6) / size);
      return (
        <G>
          <G transform={`rotate(-12 ${w / 2} ${h * 0.2})`} opacity={0.22}>
            {Array.from({ length: cols * 3 }, (_, i) => {
              const c = i % cols, r = Math.floor(i / cols);
              return (c + r) % 2 ? null : <Rect key={i} x={-w * 0.3 + c * size} y={h * 0.16 + r * size} width={size} height={size} fill="#fff" />;
            })}
          </G>
          <G stroke="#fff" strokeLinecap="round" opacity={0.18}>
            {Array.from({ length: 14 }, (_, i) => {
              const y = h * 0.4 + rand() * h * 0.55, x = rand() * w * 0.6, len = 60 + rand() * 140;
              return <Line key={i} x1={x} y1={y} x2={x + len} y2={y} strokeWidth={3 + rand() * 5} />;
            })}
          </G>
        </G>
      );
    }
    case 'hayvanlar': {
      // Savanna: big sun and rolling hills.
      return (
        <G>
          <Circle cx={w * 0.25} cy={h * 0.14} r={w * 0.2} fill="#FFF4C2" opacity={0.5} />
          <Circle cx={w * 0.25} cy={h * 0.14} r={w * 0.13} fill="#FFF4C2" opacity={0.6} />
          <Path d={`M0 ${h * 0.78} Q ${w * 0.35} ${h * 0.68} ${w * 0.7} ${h * 0.76} T ${w} ${h * 0.74} V ${h} H 0 Z`} fill="#8A3B0E" opacity={0.35} />
          <Path d={`M0 ${h * 0.88} Q ${w * 0.4} ${h * 0.8} ${w} ${h * 0.9} V ${h} H 0 Z`} fill="#6B2C08" opacity={0.4} />
        </G>
      );
    }
    case 'yemekler': {
      const dots = Array.from({ length: 30 }, () => [rand() * w, rand() * h, rand() * 16 + 6]);
      return <G>{dots.map(([x, y, r], i) => <Circle key={i} cx={x} cy={y} r={r} fill="#fff" opacity={0.12} />)}</G>;
    }
    case 'diger': {
      // Colourful confetti pieces.
      const palette = ['#FFE14D', '#FF5DA2', '#7CFFB2', '#FFFFFF', '#FF9F1C'];
      const bits = Array.from({ length: 45 }, () => [rand() * w, rand() * h, rand() * 10 + 6, rand() * 180]);
      return (
        <G>
          {bits.map(([x, y, s, a], i) => (
            <Rect key={i} x={x} y={y} width={s} height={s * 0.45} rx={2} fill={palette[i % palette.length]} opacity={0.5}
              transform={`rotate(${a} ${x} ${y})`} />
          ))}
        </G>
      );
    }
    default: {
      // Picker: soft confetti blobs.
      const blobs = Array.from({ length: 22 }, () => [rand() * w, rand() * h, rand() * 30 + 10]);
      return <G>{blobs.map(([x, y, r], i) => <Circle key={i} cx={x} cy={y} r={r} fill="#fff" opacity={0.1} />)}</G>;
    }
  }
}

function Stickers({ stickers, w, h, seed }: { stickers: string[]; w: number; h: number; seed: number }) {
  const items = useMemo(() => {
    const rand = rng(seed);
    const cols = 4, rows = 7;
    return Array.from({ length: cols * rows }, (_, i) => {
      const c = i % cols, r = Math.floor(i / cols);
      return {
        key: i,
        emoji: stickers[(i + r) % stickers.length],
        x: (c + 0.15 + rand() * 0.6) * (w / cols) - 20,
        y: (r + 0.1 + rand() * 0.7) * (h / rows) - 20,
        size: 26 + rand() * 22,
        rotate: `${Math.round(rand() * 50 - 25)}deg`,
        delay: rand() * 2000,
      };
    });
  }, [stickers, w, h, seed]);

  return (
    <>
      {items.map(it => (
        <Floating key={it.key} delay={it.delay} left={it.x} top={it.y} rotate={it.rotate}>
          <Text style={{ fontSize: it.size, opacity: 0.3 }}>{it.emoji}</Text>
        </Floating>
      ))}
    </>
  );
}

type FloatingProps = { delay: number; left: number; top: number; rotate: string; children: ReactNode };

function Floating({ delay, left, top, rotate, children }: FloatingProps) {
  const t = useState(() => new Animated.Value(0))[0];
  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(t, { toValue: 1, duration: 2600, delay, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
        Animated.timing(t, { toValue: 0, duration: 2600, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [t, delay]);
  const translateY = t.interpolate({ inputRange: [0, 1], outputRange: [0, -10] });
  return <Animated.View style={{ position: 'absolute', left, top, transform: [{ rotate }, { translateY }] }}>{children}</Animated.View>;
}
