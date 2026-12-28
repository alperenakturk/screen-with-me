import { View } from 'react-native';
import type { Moment } from '../core/moments.ts';
import { momentSign } from '../room/recap/words.ts';
import { t } from '../texts/index.ts';
import { Face } from './face.tsx';
import { color, font, sheet } from './theme.ts';
import { TicketFoot, TicketTop } from './ticket.tsx';
import { Words } from './words.tsx';

export interface Halves { top: number; foot: number }

const HEAD = 62;
/** One of them, and the most air it gets when there are few. */
const LINE = 70;
const AIRY = 92;

/** The other side of a ticket: the loud moments the evening's recap told (card APP45). As large as the front, so it can be turned over. */
export function EveningBack({ loud, width, high }: { loud: readonly Moment[]; width: number; high: Halves }) {
  const whole = high.top + high.foot;
  const free = high.top - HEAD - 12;
  const some = loud.slice(0, Math.max(1, Math.floor(free / LINE)));
  const row = Math.min(AIRY, Math.floor(free / some.length));
  return (
    <View style={{ width }}>
      <TicketTop width={width} height={high.top} whole={whole}>
        <View style={styles.list}>
          <Words tone="print" max={1.1} lines={1} style={styles.title}>{t('evening.loud')}</Words>
          {some.map((moment, i) => {
            const { kicker, big, sub, line, who } = momentSign(moment);
            return (
              <View key={i} style={[styles.line, { minHeight: row - 4 }]} accessible accessibilityLabel={[kicker, big, sub].filter(Boolean).join(', ')}>
                {who ? <Face avatar={who.avatar} name={who.name} size={44} /> : <Words max={1} style={styles.emoji}>{big}</Words>}
                <View style={styles.words}>
                  <Words kind="small" tone="print" max={1.1} lines={1}>{kicker}</Words>
                  <Words kind="strong" tone="print" max={1.1} lines={1}>{who ? who.name : sub}</Words>
                  {who && <Words kind="small" tone="print" max={1.1} lines={1}>{line ?? sub}</Words>}
                </View>
              </View>
            );
          })}
        </View>
      </TicketTop>
      <View style={styles.foot}>
        <TicketFoot width={width} height={high.foot} whole={whole}>
          <View style={styles.end}><Words tone="print" center max={1} style={styles.name}>Moviemigo</Words></View>
        </TicketFoot>
      </View>
    </View>
  );
}

const styles = sheet(() => ({
  list: { flex: 1, paddingHorizontal: 28, paddingTop: 22 },
  title: { fontFamily: font.title, fontSize: 21, lineHeight: 28, marginBottom: 6 },
  line: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  emoji: { width: 44, fontSize: 32, lineHeight: 42, textAlign: 'center' },
  words: { flex: 1 },
  foot: { marginTop: -1 },
  end: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  name: { fontFamily: font.title, fontSize: 25, lineHeight: 32, color: color.ink },
}));
