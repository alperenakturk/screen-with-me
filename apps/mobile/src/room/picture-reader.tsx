import { useEffect, useRef } from 'react';
import { StyleSheet, View } from 'react-native';
import { readerAnswer, readerPage, readScript } from '../core/shot-reader.ts';
import { ORIGIN } from '../phone.ts';
import { LockedPage, type LockedView } from '../player/youtube-view.tsx';

/** It is not an answer worth waiting for any longer: the line is away, or the phone is too slow. */
const READ_MS = 90_000;

/** Reads one picture with the website's reader, in a page nobody sees (`core/shot-reader.ts`). A new picture wants a new `key`. */
export function PictureReader({ picture, languages, onShare, onRead }: { picture: string; languages: readonly ('eng' | 'tur')[]; onShare(share: number): void; /** `null`: it could not be read. */ onRead(lines: string[] | null): void }) {
  const page = useRef<LockedView>(null);
  const told = useRef({ onShare, onRead });
  useEffect(() => { told.current = { onShare, onRead }; });
  useEffect(() => {
    const over = setTimeout(() => told.current.onRead(null), READ_MS);
    return () => clearTimeout(over);
  }, []);
  return (
    <View pointerEvents="none" accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={styles.unseen}>
      <LockedPage
        ref={page}
        html={PAGE}
        cookies={false}
        onFailed={() => told.current.onRead(null)}
        onData={(raw) => {
          const said = readerAnswer(raw);
          if (said?.t === 'ready') {
            const script = readScript(picture, languages);
            if (script) page.current?.injectJavaScript(script); else told.current.onRead(null);
          }
          if (said?.t === 'progress') told.current.onShare(said.share);
          if (said?.t === 'lines') told.current.onRead(said.lines);
          if (said?.t === 'problem') told.current.onRead(null);
        }}
      />
    </View>
  );
}

const PAGE = readerPage(ORIGIN);
const styles = StyleSheet.create({ unseen: { position: 'absolute', width: 2, height: 2, left: 0, top: 0, opacity: 0 } });
