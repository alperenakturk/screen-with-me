import { router } from 'expo-router';
import { useState } from 'react';
import { Image, Platform, Pressable, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Defs, LinearGradient, Path, Rect, Stop } from 'react-native-svg';
import { feel } from '../games/feel.ts';
import { useLanguage, wardrobe } from '../phone.ts';
import { t } from '../texts/index.ts';
import { Icon } from '../ui/icon.tsx';
import { letters as families, LETTERS, LOOKS, looks, type Letters, type Look } from '../ui/looks.ts';
import { Page } from '../ui/page.tsx';
import { dressed, stub } from '../ui/pictures.ts';
import { Tabs } from '../ui/tabs.tsx';
import { color, font, sheet, size as sizes } from '../ui/theme.ts';
import { useWorn } from '../ui/use-worn.ts';
import { Words } from '../ui/words.tsx';

const GAP = 10;

/** A small cinema in this look: its ground, its light, its seats. */
function Hall({ look, w, h }: { look: Look; w: number; h: number }) {
  const { color: its, beam } = looks[look];
  const seat = w * 0.23;
  return (
    <Svg width={w} height={h} accessible={false}>
      <Defs>
        <LinearGradient id="hall" x1="0" y1="0" x2="0.45" y2="1"><Stop offset="0" stopColor={its.top} /><Stop offset="1" stopColor={its.night} /></LinearGradient>
        <LinearGradient id="ray" x1="0" y1="0" x2="1" y2="0"><Stop offset="0" stopColor={beam.core} /><Stop offset="0.45" stopColor={beam.warm} /><Stop offset="1" stopColor={beam.edge} /></LinearGradient>
      </Defs>
      <Rect width={w} height={h} fill="url(#hall)" />
      <Path d={`M0 ${h * 0.3}L${w} ${h * 0.06}V${h * 0.7}L0 ${h * 0.4}z`} fill="url(#ray)" opacity={0.9} />
      {[0.04, 0.29, 0.54, 0.79].map((x, i) => <Rect key={x} x={x * w - w * 0.02} y={h * 0.84} width={seat} height={h * 0.3} rx={seat * 0.24} fill={i === 1 ? its.warm : its.seat} />)}
    </Svg>
  );
}

function LookCard({ look, on, w, h, onPress }: { look: Look; on: boolean; w: number; h: number; onPress(): void }) {
  const stands = h * 0.84;
  return (
    <Pressable accessibilityRole="radio" accessibilityState={{ checked: on }} accessibilityLabel={t(`look.${look}`)} onPress={onPress} style={({ pressed }) => [styles.card, { width: w }, pressed && styles.pressed]}>
      <View style={[styles.hall, on && styles.on]}>
        <Hall look={look} w={w - 6} h={h} />
        <Image source={look === 'own' ? stub.happy : dressed[look]} style={{ position: 'absolute', left: (w - 6 - stands) / 2, top: h * 0.02, width: stands, height: stands }} fadeDuration={0} accessible={false} />
        {on && <View style={styles.tick}><Icon name="check" size={16} tint={color.ink} /></View>}
      </View>
      <Words kind="smallStrong" tone={on ? 'gold' : 'cream'} center lines={2} max={1.3} style={styles.name}>{t(`look.${look}`)}</Words>
    </Pressable>
  );
}

function LettersRow({ id, on, w, onPress }: { id: Letters; on: boolean; w: number; onPress(): void }) {
  const { title, text } = families[id];
  return (
    <Pressable accessibilityRole="radio" accessibilityState={{ checked: on }} accessibilityLabel={t(`letters.${id}`)} onPress={onPress} style={({ pressed }) => [styles.row, { width: w }, on && styles.rowOn, pressed && styles.pressed]}>
      <View style={styles.grow}>
        <Words tone={on ? 'gold' : 'cream'} lines={1} max={1.4} style={{ fontFamily: title, fontSize: 20, lineHeight: 26 }}>{t(`letters.${id}`)}</Words>
        <Words tone="soft" lines={1} max={1.4} style={{ fontFamily: text, fontSize: sizes.small, lineHeight: 21 }}>{t('looks.sample')}</Words>
      </View>
      {on && <Icon name="check" tint={color.gold} />}
    </Pressable>
  );
}

/** How this phone's app looks: the app's own look or one of the website's, and the letters. What is touched is on at once, on this page too. */
export default function Looks() {
  useLanguage();
  const now = useWorn();
  const [tab, setTab] = useState<'colors' | 'letters'>('colors');
  const { width, height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const whole = width - insets.left - insets.right - 44;
  const place = Math.min(900, whole);
  /** The way back stands beside the title or, on a wide screen, out at the edge. */
  const apart = whole - place > 100;
  const columns = place > 640 ? 6 : place > 460 ? 4 : 3;
  const w = Math.floor((place - GAP * (columns - 1)) / columns);
  /** All eleven stand on the smallest phone without scrolling. */
  const h = Math.round(w * (height < 760 ? 0.76 : 0.92));
  return (
    <Page onBack={() => router.back()} top={10} whole>
      <View style={[styles.all, { width: place }]}>
        <Words kind="title" header lines={1} least={0.7} max={1.3} style={[styles.title, !apart && styles.beside]}>{t('looks.title')}</Words>
        <View style={{ width: Math.min(460, place) + 44, marginLeft: -22 }}><Tabs<'colors' | 'letters'> look="raise" now={tab} onChange={setTab} tabs={[{ name: 'colors', label: t('looks.colors') }, { name: 'letters', label: t('looks.letters') }]} /></View>
        {tab === 'colors' ? (
          <View accessibilityRole="radiogroup" accessibilityLabel={t('looks.colors')} style={styles.cards}>
            {LOOKS.map((look) => <LookCard key={look} look={look} on={look === now.look} w={w} h={h} onPress={() => { feel('tick'); wardrobe.look(look); }} />)}
          </View>
        ) : (
          <View accessibilityRole="radiogroup" accessibilityLabel={t('looks.letters')} style={styles.rows}>
            {LETTERS.filter((id) => id !== 'device' || Platform.OS === 'android').map((id) => <LettersRow key={id} id={id} on={id === now.letters} w={place > 640 ? (place - GAP) / 2 : place} onPress={() => { feel('tick'); wardrobe.letters(id); }} />)}
          </View>
        )}
        <Words kind="small" tone="soft" center>{t('looks.mine')}</Words>
      </View>
    </Page>
  );
}

const styles = sheet(() => ({
  all: { alignSelf: 'center', gap: 12 },
  title: { fontFamily: font.title, marginBottom: 4 },
  beside: { marginLeft: 44 },
  cards: { flexDirection: 'row', flexWrap: 'wrap', gap: GAP },
  card: { gap: 4 },
  hall: { borderRadius: 16, borderWidth: 3, borderColor: 'transparent', overflow: 'hidden' },
  on: { borderColor: color.gold },
  tick: { position: 'absolute', right: 5, bottom: 5, width: 24, height: 24, borderRadius: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: color.gold },
  name: { lineHeight: 18 },
  rows: { flexDirection: 'row', flexWrap: 'wrap', columnGap: GAP, rowGap: 8 },
  row: { minHeight: 62, flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 18, paddingVertical: 6, borderRadius: 18, backgroundColor: color.raise, borderWidth: 2, borderColor: 'transparent' },
  rowOn: { borderColor: color.gold },
  grow: { flex: 1 },
  pressed: { opacity: 0.82 },
}));
