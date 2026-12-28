import { router } from 'expo-router';
import type { ReactNode } from 'react';
import { useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { mine, useLanguage } from '../phone.ts';
import { t } from '../texts/index.ts';
import { Face } from '../ui/face.tsx';
import { titleSize } from '../ui/fit.ts';
import { Page } from '../ui/page.tsx';
import { SameMoment } from '../ui/same-moment.tsx';
import { FACE_TOP, Seat } from '../ui/seat.tsx';
import { Slip } from '../ui/slip.tsx';
import { color, font, sheet } from '../ui/theme.ts';
import { Words } from '../ui/words.tsx';
import { useWorn } from '../ui/use-worn.ts';

const ROW = ['fairy', 'captain', 'detective'] as const;
const SEAT_SIZE = 50;

/** Three seats and what is said in them. */
const Row = () => (
  <View style={styles.row} accessible={false} importantForAccessibility="no-hide-descendants" accessibilityElementsHidden>
    <View style={styles.said}><Words kind="small" max={1.2}>{t('what.said')}</Words></View>
    <View style={styles.seats}>
      {ROW.map((avatar, i) => (
        <View key={avatar}>
          <Seat size={SEAT_SIZE} named={false} lit={i === 1} />
          <View style={styles.sitting}><Face name="" avatar={avatar} size={SEAT_SIZE} lit={i === 1} /></View>
        </View>
      ))}
    </View>
  </View>
);

/** What Moviemigo is for, in three pictures; the first can be tried out. */
export default function About() {
  useLanguage();
  useWorn();
  const { width } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const place = width - insets.left - insets.right - 44;
  const beside = place >= 620;
  const wide = beside ? Math.min(330, (place - 48) / 3) : Math.min(400, place);
  const size = titleSize(t('what.title'), Math.min(place, 1100) - 44, { most: 29, least: 19, lines: 1 });
  const part = (picture: ReactNode, title: string, body: string) => (
    <View style={[styles.part, { width: wide }]}>
      <View style={beside && styles.picture}>{picture}</View>
      <Words kind="name" header>{title}</Words>
      <Words tone="soft" style={styles.body}>{body}</Words>
    </View>
  );
  return (
    <Page onBack={() => router.back()} top={beside ? 14 : 10} whole>
      <Words header max={1.3} style={[styles.title, { fontSize: size, lineHeight: Math.round(size * 1.15) }]}>{t('what.title')}</Words>
      <View style={beside ? styles.columns : styles.parts}>
        {part(<SameMoment width={wide} me={mine.get()} />, t('what.same'), t('what.same.body'))}
        {part(<Row />, t('what.row'), t('what.row.body'))}
        {part(<View style={styles.slip}><Slip /></View>, t('what.link'), t('what.link.body'))}
      </View>
      <Words kind="small" tone="soft" style={styles.note}>{t('what.note')}</Words>
    </Page>
  );
}

const styles = sheet(() => ({
  title: { fontFamily: font.title, marginLeft: 44, marginBottom: 6 },
  parts: { gap: 26, alignItems: 'center' },
  columns: { flexDirection: 'row', justifyContent: 'center', gap: 24 },
  part: { gap: 6 },
  picture: { height: 160, justifyContent: 'flex-end', paddingBottom: 6 },
  body: { fontSize: 16, lineHeight: 22 },
  row: { alignItems: 'center', gap: 4 },
  seats: { flexDirection: 'row', gap: 10 },
  sitting: { position: 'absolute', left: 0, right: 0, top: SEAT_SIZE * FACE_TOP, alignItems: 'center' },
  said: { backgroundColor: color.raise, borderRadius: 14, borderBottomLeftRadius: 4, paddingHorizontal: 12, paddingVertical: 5, marginLeft: 46 },
  slip: { alignItems: 'center' },
  note: { alignSelf: 'center', maxWidth: 560, marginTop: 12 },
}));
