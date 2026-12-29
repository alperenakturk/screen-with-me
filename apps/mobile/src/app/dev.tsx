import { router } from 'expo-router';
import { useMemo, useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { writeEvenings } from '../dev/evenings.ts';
import { greedyPage, hostilePage } from '../dev/hostile-page.ts';
import { factsOn, showFacts } from '../dev/room-facts.tsx';
import { createMessageGate, type PlayerMessage } from '../player/messages.ts';
import type { PlayerView } from '../player/bridge.ts';
import { LockedPage, PlayerPage } from '../player/youtube-view.tsx';
import { setLanguage } from '../texts/index.ts';
import { color, font, size } from '../ui/theme.ts';

/** Diagnostics, only in development builds (metro.config.js leaves this file out of every other). English only. */
export default function Diagnostics() {
  const { width } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const player = useRef<PlayerView>(null);
  const [show, setShow] = useState<'nothing' | 'video' | 'hostile' | 'greedy'>('nothing');
  const [last, setLast] = useState<PlayerMessage | null>(null);
  const [failure, setFailure] = useState('none');
  const [accepted, setAccepted] = useState(0);
  const [arrived, setArrived] = useState(0);
  const [facts, setFacts] = useState(factsOn);
  const gate = useMemo(() => createMessageGate({ key: '0'.repeat(32), origin: 'https://com.moviemigo.devclient', now: Date.now }), []);

  const button = (label: string, onPress: () => void) => (
    <Pressable key={label} accessibilityRole="button" style={styles.button} onPress={onPress}><Text style={styles.label}>{label}</Text></Pressable>
  );
  return (
    <View style={[styles.page, { paddingTop: insets.top + 8 }]}>
      <View style={{ width, height: show === 'hostile' ? 420 : Math.max(200, Math.round((width * 9) / 16)) }}>
        {show === 'video' && failure === 'none' && <PlayerPage ref={player} videoId="aqz-KE-bpKQ" film={null} start={60} onMessage={setLast} onFailed={setFailure} />}
        {(show === 'hostile' || show === 'greedy') && failure === 'none' && (
          <LockedPage
            key={show}
            html={show === 'hostile' ? hostilePage : greedyPage}
            onFailed={setFailure}
            onData={(data, from) => { setArrived((n) => n + 1); if (gate.read(data, from)) setAccepted((n) => n + 1); }}
          />
        )}
      </View>
      <View style={styles.row}>
        {button('Video', () => { setFailure('none'); setShow('video'); })}
        {button('Hostile page', () => { setFailure('none'); setShow('hostile'); })}
        {button('Greedy page', () => { setFailure('none'); setShow('greedy'); })}
        {show === 'nothing' && button(`Facts over the room: ${facts ? 'on' : 'off'}`, () => { showFacts(!facts); setFacts(!facts); })}
        {show === 'nothing' && button('Write three tickets', () => { writeEvenings(); setFailure('start the app again'); })}
        {show === 'nothing' && (['tr', 'en'] as const).map((language) => button(`First screen, ${language}`, () => { setLanguage(language); router.replace('/'); }))}
        {show === 'video' && [
          button('Play', () => player.current?.play()),
          button('Pause', () => player.current?.pause()),
          button('To 2:00', () => player.current?.seek(120)),
          button('Other video', () => player.current?.load('M7lc1UVf-VE', 30, true, 0)),
        ]}
      </View>
      <Text style={styles.text}>{show === 'hostile' ? `arrived=${arrived} accepted=${accepted} refused=${gate.refused} failed=${failure}` : `failed=${failure} ${JSON.stringify(last)}`}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: color.night },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, padding: 12 },
  button: { minHeight: 48, justifyContent: 'center', paddingHorizontal: 16, borderRadius: 24, backgroundColor: color.raise },
  label: { color: color.cream, fontFamily: font.strong, fontSize: size.small },
  text: { color: color.soft, fontFamily: font.text, fontSize: size.smallest, paddingHorizontal: 14 },
});
