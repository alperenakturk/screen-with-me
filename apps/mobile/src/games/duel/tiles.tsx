import { useEffect, useRef } from 'react';
import { Animated, Easing, StyleSheet, View } from 'react-native';
import { letters, MAX_TRIES, upper, WORD_LENGTH, type Lang, type Mark } from '@swm/shared/games/five-frames';
import { Icon } from '../../ui/icon.tsx';
import { color, sheet } from '../../ui/theme.ts';
import { Words } from '../../ui/words.tsx';
import { board } from '../look.ts';
import { say } from './words.ts';

export interface BoardRow { word?: string; marks?: readonly Mark[] }

const gapOf = (cell: number) => (cell >= 36 ? 5 : cell >= 22 ? 3 : 2);
/** One square turns after the other. */
const LATE_MS = 110;

/** What a mark says besides its colour: a check, a dot, a cross. */
export function Sign({ mark, size }: { mark: Mark; size: number }) {
  if (mark === 'near') return <View style={{ width: size * 0.62, height: size * 0.62, margin: size * 0.19, borderRadius: size, backgroundColor: color.amber }} />;
  return <Icon name={mark === 'hit' ? 'check' : 'x'} size={size} tint={mark === 'hit' ? color.ink : color.soft} />;
}

const ground = (mark: Mark) => (mark === 'hit' ? styles.hit : mark === 'near' ? styles.near : styles.miss);

function Tile({ letter, mark, cell, fresh, late, still }: { letter: string; mark?: Mark; cell: number; /** Judged just now: it turns. */ fresh: boolean; late: number; still: boolean }) {
  const size = cell - gapOf(cell);
  const round = { width: size, height: size, borderRadius: Math.round(size * 0.24) };
  const way = useRef(new Animated.Value(fresh && !still ? 0 : 1)).current;
  useEffect(() => {
    if (!fresh || still) { way.setValue(1); return; }
    const run = Animated.timing(way, { toValue: 1, duration: 260, delay: late, easing: Easing.out(Easing.cubic), useNativeDriver: true });
    run.start();
    return () => run.stop();
  }, [way, fresh, late, still]);
  const word = (tone: 'ink' | 'cream' | 'soft') => <Words kind="name" tone={tone} center max={1} style={{ fontSize: size * 0.54, lineHeight: size * 0.66 }}>{letter}</Words>;
  const border = Math.max(1.5, size * 0.06);
  /** Too small for its sign: then a full square, a ring and a bare letter stay apart without colours. */
  const bare = letter !== '' && size < 24;
  return (
    <View style={[styles.tile, round, { borderWidth: mark && way ? 0 : border }, letter !== '' && !mark && styles.typed]}>
      {!mark ? word('cream') : (
        <Animated.View style={[styles.tile, round, !(bare && mark === 'miss') && ground(mark), mark === 'near' && { borderWidth: border }, { opacity: way, transform: [{ scaleY: way.interpolate({ inputRange: [0, 1], outputRange: [0.2, 1] }) }] }]}>
          {word(mark === 'hit' ? 'ink' : mark === 'near' ? 'cream' : 'soft')}
          {letter !== '' && !bare && <View style={[styles.sign, { right: size * 0.05, top: size * 0.05 }]}><Sign mark={mark} size={Math.max(8, size * 0.24)} /></View>}
          {letter === '' && size >= 14 && <View style={StyleSheet.absoluteFill}><View style={[styles.tile, styles.fill]}><Sign mark={mark} size={size * 0.56} /></View></View>}
        </Animated.View>
      )}
    </View>
  );
}

export interface BoardProps {
  rows: readonly BoardRow[];
  lang: Lang;
  cell: number;
  still: boolean;
  /** The letters of the row being written; `undefined`: nobody writes here. */
  typed?: string;
  /** Rows shown. */
  tries?: number;
  /** A row judged after the board has come to be seen turns its squares. */
  turning?: boolean;
}

/** A board of seven rows: letters with their marks, or the marks alone. */
export function Board({ rows, lang, cell, still, typed, turning, tries = MAX_TRIES }: BoardProps) {
  const known = useRef(rows.length);
  const before = known.current;
  useEffect(() => { known.current = rows.length; }, [rows.length]);
  return (
    <View style={{ width: cell * WORD_LENGTH, height: cell * tries }}>
      {Array.from({ length: tries }, (_, r) => {
        const row = rows[r];
        const now = r === rows.length && typed !== undefined;
        const chars = letters(row?.word ?? (now ? typed : ''));
        return (
          <View key={r} style={styles.row} accessible accessibilityLabel={rowSaid(r + 1, row, now ? typed : undefined, lang)}>
            {Array.from({ length: WORD_LENGTH }, (_, i) => (
              <Tile key={i} letter={chars[i] ? upper(chars[i], lang) : ''} mark={row?.marks?.[i]} cell={cell} fresh={turning === true && r >= before} late={i * LATE_MS} still={still} />
            ))}
          </View>
        );
      })}
    </View>
  );
}

const MARK = { hit: 'mark.hit', near: 'mark.near', miss: 'mark.miss' } as const;
export const markSaid = (mark: Mark): string => say(MARK[mark]);
/** "Row 2: C right place, R not in the word, …" */
export function rowSaid(n: number, row: BoardRow | undefined, typed: string | undefined, lang: Lang): string {
  if (row?.marks) return say('row.said', { n, letters: row.marks.map((mark, i) => { const letter = letters(row.word ?? '')[i]; return letter ? say('key.said', { letter: upper(letter, lang), mark: markSaid(mark) }) : markSaid(mark); }).join('; ') });
  if (typed) return say('row.now', { n, letters: letters(typed).map((c) => upper(c, lang)).join(' '), left: WORD_LENGTH - letters(typed).length });
  return say('row.empty', { n });
}

/** A row of marks without letters. */
export function Marks({ marks, cell }: { marks: readonly Mark[]; cell: number }) {
  return <View style={{ flexDirection: 'row' }} accessible={false}>{marks.map((mark, i) => <View key={i} style={{ width: cell, height: cell, alignItems: 'center', justifyContent: 'center' }}><Tile letter="" mark={mark} cell={cell} fresh={false} late={0} still /></View>)}</View>;
}

/** Another one's marks, small: a full square, a hollow one, a dot; next to nothing where no word is yet. */
export function MiniBoard({ marks, pitch }: { marks: readonly (readonly Mark[])[]; pitch: number }) {
  const side = pitch - (pitch >= 10 ? 2.5 : 1.5);
  return (
    <View style={{ width: pitch * WORD_LENGTH, height: pitch * MAX_TRIES }} accessible={false}>
      {Array.from({ length: MAX_TRIES }, (_, r) => (
        <View key={r} style={styles.row}>
          {Array.from({ length: WORD_LENGTH }, (_, i) => {
            const mark = marks[r]?.[i];
            const inner = !mark ? 2 : mark === 'miss' ? side * 0.6 : side;
            return <View key={i} style={{ width: pitch, height: pitch, alignItems: 'center', justifyContent: 'center' }}><View style={[{ width: inner, height: inner, borderRadius: inner * 0.25 }, mark === 'hit' ? styles.hit : mark === 'near' ? [styles.near, { borderWidth: Math.max(1.5, side * 0.2) }] : mark ? styles.missed : styles.none]} /></View>;
          })}
        </View>
      ))}
    </View>
  );
}

const styles = sheet(() => ({
  row: { flexDirection: 'row' , justifyContent: 'space-between', alignItems: 'center', flex: 1 },
  tile: { alignItems: 'center', justifyContent: 'center', borderColor: color.seam, flexShrink: 0 },
  fill: { flex: 1 },
  typed: { borderColor: color.line },
  hit: { backgroundColor: color.gold },
  near: { backgroundColor: color.night, borderColor: color.amber },
  miss: { backgroundColor: color.raise },
  missed: { backgroundColor: color.line },
  none: { backgroundColor: color.seam },
  sign: { position: 'absolute' },
}));
