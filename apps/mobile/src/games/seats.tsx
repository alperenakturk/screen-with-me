import { StyleSheet, View } from 'react-native';
import type { Avatar } from '@swm/shared/protocol';
import { Face } from '../ui/face.tsx';
import { color } from '../ui/theme.ts';
import { Words } from '../ui/words.tsx';
import { say } from './texts/common.ts';

export interface Sitter { id: string; name: string; avatar?: Avatar; online: boolean; ready?: boolean }

/** Who is at the table before a game; one dashed chair says that somebody else can still sit down. */
export function Seats({ people, me, most, size }: { people: readonly Sitter[]; me: string | null; most: number; size: number }) {
  return (
    <View style={styles.seats}>
      {people.map((p) => (
        <View key={p.id} style={styles.seat} accessible accessibilityLabel={[p.id === me ? say('you') : p.name, ...(p.online ? [] : [say('away')]), ...(p.ready ? [say('ready')] : [])].join(', ')}>
          <Face avatar={p.avatar} name={p.name} size={size} dim={!p.online} badge={!p.online ? 'moon' : p.ready ? 'check' : null} />
          <Words kind="smallStrong" center lines={1} max={1.2} tone={p.online ? 'cream' : 'soft'}>{p.id === me ? say('you') : p.name}</Words>
        </View>
      ))}
      {people.length < most && <View style={styles.seat} accessible={false}><View style={[styles.empty, { width: size, height: size, borderRadius: size / 2 }]} /><Words kind="smallStrong"> </Words></View>}
    </View>
  );
}

const styles = StyleSheet.create({
  seats: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', rowGap: 8 },
  seat: { width: 86, alignItems: 'center', gap: 5 },
  empty: { borderWidth: 2, borderStyle: 'dashed', borderColor: color.line },
});
