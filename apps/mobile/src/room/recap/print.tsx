import { photoFileName } from '@swm/shared/recap-photo';
import { useEffect, useRef, useState, type ComponentRef, type ReactNode } from 'react';
import { findNodeHandle, StyleSheet, View } from 'react-native';
import { joined } from '../../core/evening-words.ts';
import { feel } from '../../games/feel.ts';
import { canKeep, keepPicture, sharePicture } from '../../native.ts';
import { t } from '../../texts/index.ts';
import { GroupPhoto } from './group-photo.tsx';
import type { Shot } from './photo.ts';

/** The photo as it goes out: so wide, in points. A phone draws two to three dots for each. */
const WIDTH = 640;
/** Drawing it so large holds the phone for a moment: not in the moment of the click. */
const LATER_MS = 1200;
/** Its faces are there after this. */
const DRAWN_MS = 400;

/** "Group photo: Alex and Sam". */
export const photoSaid = ({ people }: Shot): string => (people.length === 0 ? t('recap.photo.nobody') : t('recap.photo.who', { names: joined(people.map((p) => p.name), t) }));

/** Ways out of the phone's memory for a photo. `sheet` has to stand somewhere on the page: it lies beside the screen, where nobody sees it. */
export function usePrint(shot: Shot, onSay: (words: string) => void): { sheet: ReactNode; share(): void; /** `null`: this phone would have to ask for all its pictures first. */ save: (() => void) | null } {
  const print = useRef<ComponentRef<typeof View>>(null);
  const [drawn, setDrawn] = useState(false);
  useEffect(() => { const wait = setTimeout(() => setDrawn(true), LATER_MS); return () => clearTimeout(wait); }, []);
  const view = async () => {
    if (!drawn) { setDrawn(true); await new Promise((done) => setTimeout(done, DRAWN_MS)); }
    return findNodeHandle(print.current) ?? null;
  };
  return {
    sheet: drawn && (
      <View style={styles.away} pointerEvents="none" accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
        <View ref={print} collapsable={false}><GroupPhoto shot={shot} width={WIDTH} /></View>
      </View>
    ),
    share: () => { void view().then((tag) => sharePicture(tag, photoSaid(shot))); },
    save: canKeep ? () => { void view().then((tag) => keepPicture(tag, photoFileName(shot.words.room, shot.words.at, shot.take))).then((kept) => { if (kept) feel('turn'); onSay(t(kept ? 'recap.photo.saved' : 'recap.photo.not')); }); } : null,
  };
}

const styles = StyleSheet.create({ away: { position: 'absolute', left: -3 * WIDTH, top: 0, width: WIDTH } });
