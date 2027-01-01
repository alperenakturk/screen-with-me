import type { ReactNode } from 'react';
import { useWindowDimensions, View } from 'react-native';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';
import { HouseLights } from './house-lights.tsx';
import { PartyLights } from './party.tsx';
import { color, sheet } from './theme.ts';

/** The dark room every screen of ours stands in. `room`: darker, because a video plays in it. `plain`: one dark wall, for the hall of the first page, which has a light of its own. `party`: the room's party lights, or `null`. `house`: the lamps on the walls and how high they hang. */
export function Ground({ room, plain, party = null, house, children }: { room?: boolean; plain?: boolean; party?: { dim: boolean } | null; house?: { on: boolean; y: number }; children: ReactNode }) {
  // In numbers: a drawing at "100%" keeps its old size when a tablet is turned.
  const { width, height } = useWindowDimensions();
  return (
    <View style={styles.ground}>
      <Svg width={width} height={height} style={styles.behind} accessible={false}>
        <Defs>
          <LinearGradient id="ground" x1="0" y1="0" x2={room || plain ? '0' : '0.45'} y2={room || plain ? '1' : '0.8'}>
            <Stop offset="0" stopColor={room || plain ? color.dim : color.top} />
            <Stop offset={room || plain ? '0.46' : '0'} stopColor={plain ? color.dim : room ? color.glow : color.top} />
            <Stop offset="1" stopColor={plain ? color.dim : color.night} />
          </LinearGradient>
        </Defs>
        <Rect width={width} height={height} fill="url(#ground)" />
      </Svg>
      {house && <HouseLights {...house} width={width} height={height} />}
      {room && <PartyLights on={party !== null} dim={party?.dim === true} width={width} height={height} />}
      {children}
    </View>
  );
}

/** The colour of a room's ground at a height (0 = top, 1 = bottom), for what fades into it. */
export function groundAt(share: number): string {
  const [from, to, part] = share < 0.46 ? [color.dim, color.glow, share / 0.46] : [color.glow, color.night, (share - 0.46) / 0.54];
  const mix = (i: number) => Math.round(parseInt(from.slice(i, i + 2), 16) * (1 - part) + parseInt(to.slice(i, i + 2), 16) * part);
  return `rgb(${mix(1)}, ${mix(3)}, ${mix(5)})`;
}

const styles = sheet(() => ({ ground: { flex: 1, backgroundColor: color.night }, behind: { position: 'absolute' } }));
