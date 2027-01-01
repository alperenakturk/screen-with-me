import type { Avatar } from '@swm/shared/protocol';
import { Image, Pressable, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import Svg, { Defs, LinearGradient, Path, Rect, Stop } from 'react-native-svg';
import { t } from '../texts/index.ts';
import { Icon } from './icon.tsx';
import { figures } from './pictures.ts';
import { sheet, stage } from './theme.ts';
import { Words } from './words.tsx';

/** Its height, in parts of its width. */
const SHAPE = 0.5;
const SEATS = 4;

export interface SmallScreenProps {
  name: string;
  width: number;
  /** "2 people", "empty"; nothing while it is not known. */
  there: string;
  /** Somebody is in there: the screen is lit. */
  lit: boolean;
  guests: readonly { avatar: Avatar | null }[];
  /** What is on, for a screen reader; the screen itself shows a play mark. */
  on: string | null;
  onPress(): void;
  onForget(): void;
}

/** Another room of mine: a small hall, lit while somebody sits in it. */
export function SmallScreen({ name, width, there, lit, guests, on, onPress, onForget }: SmallScreenProps) {
  const height = Math.round(width * SHAPE);
  const pitch = width / (SEATS + 0.5);
  const seat = pitch * 0.86;
  const top = height - seat * 0.62;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={[name, there, on].filter(Boolean).join('. ')}
      accessibilityActions={[{ name: 'delete', label: t('home.forget.yes') }]}
      onAccessibilityAction={onForget}
      onPress={onPress}
      onLongPress={onForget}
      style={({ pressed }) => [{ width }, pressed && styles.pressed]}
    >
      <View style={[styles.screen, { width, height }]}>
        <Svg width={width} height={height} style={styles.layer} accessible={false}>
          <Defs><LinearGradient id={lit ? 'small-on' : 'small-off'} x1="0" y1="0" x2="0" y2="1"><Stop offset="0" stopColor={lit ? stage.on : stage.off} /><Stop offset="1" stopColor={lit ? stage.onLow : stage.offLow} /></LinearGradient></Defs>
          <Rect width={width} height={height} fill={`url(#${lit ? 'small-on' : 'small-off'})`} />
          {Array.from({ length: SEATS }, (_, i) => {
            const x = (width - SEATS * pitch) / 2 + i * pitch + (pitch - seat) / 2;
            return <Path key={i} d={`M${x} ${height}V${top + seat * 0.34}Q${x} ${top} ${x + seat * 0.34} ${top}H${x + seat * 0.66}Q${x + seat} ${top} ${x + seat} ${top + seat * 0.34}V${height}z`} fill={lit ? stage.front : stage.back} stroke={lit ? stage.rim : stage.rimLow} strokeOpacity={lit ? 0.5 : 0.7} strokeWidth={1} />;
          })}
        </Svg>
        {lit && guests.slice(0, SEATS).map(({ avatar }, i) => avatar && (
          <Animated.View key={`${i}${avatar}`} entering={FadeInDown.delay(i * 60).duration(260)} style={[styles.layer, { left: (width - SEATS * pitch) / 2 + i * pitch, bottom: -pitch * 0.18 }]}>
            <Image source={figures[avatar]} style={{ width: pitch, height: pitch }} fadeDuration={0} />
          </Animated.View>
        ))}
        {on !== null && <View style={styles.play}><Icon name="play" size={18} tint={stage.words} /></View>}
      </View>
      <Words kind="smallStrong" lines={1} max={1.5} style={styles.name}>{name}</Words>
      <Words kind="smallest" tone="soft" lines={1} max={1.5}>{there || ' '}</Words>
    </Pressable>
  );
}

const styles = sheet(() => ({
  layer: { position: 'absolute' },
  screen: { borderRadius: 10, overflow: 'hidden' },
  play: { position: 'absolute', top: 3, right: 5 },
  name: { marginTop: 6 },
  pressed: { opacity: 0.75 },
}));
