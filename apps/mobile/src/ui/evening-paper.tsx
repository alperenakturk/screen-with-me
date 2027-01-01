import { Image, View } from 'react-native';
import { dayOf, howLong, month, names, onlyOne, roomOf, whatWasOn } from '@swm/shared/evening-words';
import type { Evening } from '@swm/shared/evenings';
import { thumbnail } from '../room/pictures.ts';
import { getLanguage, t } from '../texts/index.ts';
import type { Halves } from './evening-back.tsx';
import { FaceRow } from './face.tsx';
import { titleSize } from './fit.ts';
import { Stub } from './stub.tsx';
import { font, paper, sheet } from './theme.ts';
import { PaperTicket } from './ticket.tsx';
import { Words } from './words.tsx';

/** So many faces stand in a row; the others are a number. */
const FACES = 5;

/** The ticket of an evening that was. `toGive`: for somebody else, so without the video's picture (YouTube's, not ours to hand on). */
export function EveningPaper({ evening, width, toGive = false, onHigh }: { evening: Evening; width: number; toGive?: boolean; onHigh?: (high: Halves) => void }) {
  const language = getLanguage();
  const room = roomOf(evening, language);
  const on = whatWasOn(evening, t);
  const { best, people } = evening;
  const more = people.length - FACES;
  const size = titleSize(room, width - 60, { most: 27, least: 19, lines: 2 });
  // A picture for others looks the same on every phone, however large this one's letters are.
  const most = (max: number) => (toGive ? 1 : max);
  return (
    <PaperTicket
      width={width}
      onHigh={onHigh}
      top={(
        <View style={styles.upper}>
          <View style={styles.stub}><Stub pose="happy" size={104} /></View>
          <View style={styles.date}>
            <Words tone="print" max={1} style={styles.day}>{String(dayOf(evening).getDate())}</Words>
            <Words tone="print" max={most(1.2)} style={styles.month}>{month(evening, language)}</Words>
          </View>
          <Words tone="print" max={most(1.2)} style={{ fontFamily: font.title, fontSize: size, lineHeight: Math.round(size * 1.08) }}>{room}</Words>
          <View style={styles.people}>
            <FaceRow people={people.slice(0, FACES)} size={52} edge={paper.gold} />
            {more > 0 && <Words kind="bold" tone="print" max={most(1.3)}>{`+${more}`}</Words>}
          </View>
          <View>
            <Words tone="print" max={most(1.6)} lines={2}>{names(evening, t)}</Words>
            <Words kind="strong" tone="print" max={most(1.6)}>{howLong(evening, t)}</Words>
            {best && on && <Words tone="print" max={most(1.6)}>{on}</Words>}
          </View>
        </View>
      )}
      foot={(
        <View style={styles.lower}>
          {best ? (
            <>
              <Words kind="smallStrong" tone="print" max={most(1.6)}>{t(onlyOne(evening) ? 'evening.best.one' : 'evening.best')}</Words>
              <View style={styles.best}>
                {best.video && !toGive && <Image source={{ uri: thumbnail(best.video) }} style={styles.picture} fadeDuration={0} accessible={false} />}
                <Words tone="print" max={most(1.4)} lines={2} style={styles.grow}>{best.title}</Words>
              </View>
            </>
          ) : <Words tone="print" max={most(1.4)} style={styles.only}>{on ?? t('evening.talk')}</Words>}
        </View>
      )}
    />
  );
}

const styles = sheet(() => ({
  upper: { paddingHorizontal: 28, paddingTop: 24, paddingBottom: 26, gap: 12 },
  stub: { position: 'absolute', right: 16, top: 16 },
  date: { flexDirection: 'column', marginRight: 112 },
  day: { fontFamily: font.title, fontSize: 64, lineHeight: 64 },
  month: { fontFamily: font.title, fontSize: 23, lineHeight: 28 },
  people: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 4 },
  lower: { paddingHorizontal: 28, paddingTop: 22, paddingBottom: 24, gap: 10 },
  best: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  picture: { width: 96, height: 54, borderRadius: 10, backgroundColor: paper.amber },
  only: { fontFamily: font.title, fontSize: 21, lineHeight: 27 },
  grow: { flex: 1 },
}));
