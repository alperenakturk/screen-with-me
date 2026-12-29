import '../dev-quiet.ts';
import '../core/phone-random.ts';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useState } from 'react';
import { Appearance, StyleSheet } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { loadAppConfig, mustUpdate, storedAppConfig } from '../core/app-config.ts';
import { phoneStore } from '../core/phone-stores.ts';
import { BUILD, ORIGIN, SYSTEM, visits } from '../phone.ts';
import { AskCard } from '../ui/ask-card.tsx';
import { color, onWear, worn } from '../ui/theme.ts';
import { UpdatePage } from '../ui/update-page.tsx';
import { useWorn } from '../ui/use-worn.ts';

// The phone's own questions and menus are dark (in the light look: light) like the rest, whatever the phone is set to.
const scheme = () => Appearance.setColorScheme(worn.light() ? 'light' : 'dark');
scheme();
onWear(scheme);

/** What the site last said about old builds counts at once, its new answer when it comes. */
function useTooOld(): boolean {
  const [config, setConfig] = useState(() => storedAppConfig(phoneStore));
  useEffect(() => {
    void loadAppConfig(() => fetch(`${ORIGIN}/app-config.json`).then((answer) => answer.text()), phoneStore).then(setConfig);
  }, []);
  const old = mustUpdate(config, SYSTEM, BUILD);
  // The page that says so takes the room's place, so nobody stays in it unseen.
  useEffect(() => { if (old) visits.leave(); }, [old]);
  return old;
}

export default function Layout() {
  const old = useTooOld();
  useWorn();
  return (
    <GestureHandlerRootView style={styles.all}>
      <SafeAreaProvider>
        <StatusBar style={worn.light() ? 'dark' : 'light'} />
        {old ? <UpdatePage /> : (
          <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: color.night } }}>
            <Stack.Screen name="room" options={{ gestureEnabled: false }} />
          </Stack>
        )}
        <AskCard />
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({ all: { flex: 1 } });
