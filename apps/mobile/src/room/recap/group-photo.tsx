import { memo, useMemo } from 'react';
import { Image, StyleSheet, View } from 'react-native';
import Svg, { SvgXml, Text } from 'react-native-svg';
import { FRAME_H, FRAME_W, photoLayout } from '@swm/shared/recap-photo';
import { plaqueSize, plaqueWide, premiere, PREMIERE_WINDOW, premiereText, type PhotoText } from '@swm/shared/recap-photo-art';
import { avatars } from '../../ui/pictures.ts';
import { titleWidth } from '../../ui/fit.ts';
import { drawn, film } from '../../ui/theme.ts';
import { Words } from '../../ui/words.tsx';
import { fitted, type Shot } from './photo.ts';

const LETTERS: Record<PhotoText['face'], object> = {
  title: { fontFamily: drawn.title }, body: { fontFamily: drawn.bold }, serif: { fontFamily: 'serif', fontStyle: 'italic' }, stamp: { fontFamily: 'monospace', fontWeight: 'bold' },
};
const drawing = (body: string) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${FRAME_W} ${FRAME_H}">${body}</svg>`;

/** The red velvet and the screen: heavy to read, so only when somebody more or less is in it. */
const Layer = memo(function Layer({ xml, width }: { xml: string; width: number }) {
  return <View style={StyleSheet.absoluteFill}><SvgXml xml={xml} width={width} height={(width * FRAME_H) / FRAME_W} /></View>;
});

/** All of us in one picture, in the cinema: the website's "Premiere" (`@swm/shared/recap-photo-art`), drawn by the phone. */
export function GroupPhoto({ shot, width }: { shot: Pick<Shot, 'people' | 'words'>; width: number }) {
  const { people, words } = shot;
  const names = people.map((p) => p.name).join('\n');
  const parts = useMemo(() => {
    const list = names === '' ? [] : names.split('\n');
    const spots = photoLayout('premiere', list.length);
    const plaques = spots.map((s, i) => plaqueWide(s.size, titleWidth(list[i] ?? '') * plaqueSize(s.size)));
    const { base, top } = premiere(spots, plaques);
    return { spots, base: drawing(base), top: drawing(top), text: premiereText(spots, list, plaques, words) };
  }, [names, words]);
  const k = width / FRAME_W;
  const height = FRAME_H * k;
  return (
    <View style={{ width, height, overflow: 'hidden', backgroundColor: film.night }}>
      <Layer xml={parts.base} width={width} />
      {parts.spots.map((s, i) => {
        const who = people[i];
        if (!who) return null;
        const w = s.size * k;
        const size = Math.min(s.face.w, s.face.h) * 0.9 * k;
        return (
          <View key={who.id} style={[styles.window, { left: (s.cx - s.size * 0.38) * k, top: (s.cy + s.size * 0.14) * k, width: w * 0.76, height: w * 0.84, borderTopLeftRadius: w * 0.38, borderTopRightRadius: w * 0.38, borderBottomLeftRadius: w * 0.06, borderBottomRightRadius: w * 0.06 }]}>
            {who.picture !== null
              ? <Image source={{ uri: who.picture }} style={styles.whole} resizeMode="cover" fadeDuration={0} />
              : who.avatar
                ? <Image source={avatars[who.avatar]} style={{ width: size, height: size }} fadeDuration={0} />
                : <Words max={1} style={{ fontFamily: drawn.title, fontSize: s.face.h * 0.45 * k, lineHeight: s.face.h * 0.6 * k }}>{[...who.name][0]?.toUpperCase() ?? '?'}</Words>}
          </View>
        );
      })}
      <Layer xml={parts.top} width={width} />
      <Svg width={width} height={height} viewBox={`0 0 ${FRAME_W} ${FRAME_H}`} style={StyleSheet.absoluteFill}>
        {parts.text.map((line, i) => {
          const { s, size } = fitted(line.s, line);
          return s !== '' && (
            <Text key={i} x={line.x} y={line.y} fill={line.fill} fontSize={size} textAnchor={line.anchor ?? 'start'} letterSpacing={line.spacing ?? 0} {...LETTERS[line.face]} {...(line.turn ? { transform: `rotate(${line.turn.join(' ')})` } : {})}>
              {s}
            </Text>
          );
        })}
      </Svg>
    </View>
  );
}

const styles = StyleSheet.create({
  window: { position: 'absolute', overflow: 'hidden', alignItems: 'center', justifyContent: 'center', backgroundColor: PREMIERE_WINDOW },
  whole: { width: '100%', height: '100%' },
});
