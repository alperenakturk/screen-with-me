import { AVATAR_GRID, isAvatar, NAME_MAX_LENGTH, type Avatar } from '@swm/shared/protocol';
import { router } from 'expo-router';
import { useState } from 'react';
import { Linking, Pressable, ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { getGoal, goIn } from '../go.ts';
import { chooseLanguage, mine, ORIGIN, useLanguage, visits } from '../phone.ts';
import { t, type Language } from '../texts/index.ts';
import { Beam } from '../ui/beam.tsx';
import { Button } from '../ui/button.tsx';
import { Face } from '../ui/face.tsx';
import { Field } from '../ui/field.tsx';
import { Page } from '../ui/page.tsx';
import { color } from '../ui/theme.ts';
import { Words } from '../ui/words.tsx';

const FACES = AVATAR_GRID.filter(isAvatar);
const LANGUAGES: readonly (readonly [Language, string])[] = [['en', 'English'], ['tr', 'Türkçe']];

/** Name and face. On the way into the first room it asks "Who is coming in?"; later it opens from the settings. */
export default function Me() {
  const language = useLanguage();
  const { width } = useWindowDimensions();
  const { top } = useSafeAreaInsets();
  const [before] = useState(() => mine.get());
  const [goal] = useState(getGoal);
  const [name, setName] = useState(before?.name ?? '');
  const [first] = useState<Avatar>(() => before?.avatar ?? FACES[Math.floor(Math.random() * FACES.length)]!);
  const [avatar, setAvatar] = useState(first);
  const page = (file: string) => void Linking.openURL(`${ORIGIN}/${file}?lang=${language}`).catch(() => {});
  const done = () => {
    const who = mine.set(name, avatar);
    if (!who) return;
    visits.rename(who);
    if (goal) void goIn(goal); else router.back();
  };
  // The face of the start stands first, so it is seen in the row.
  const faces = [first, ...FACES.filter((one) => one !== first)].map((one, i) => (
    <Pressable
      key={one}
      accessibilityRole="button"
      accessibilityLabel={t('me.face', { n: i + 1 })}
      accessibilityState={{ selected: one === avatar }}
      onPress={() => setAvatar(one)}
      style={[styles.face, one === avatar && styles.chosen]}
    >
      <Face avatar={one} name="" size={54} />
    </Pressable>
  ));
  return (
    <Page
      onBack={() => router.back()}
      top={22}
      behind={<View style={styles.beam}><Beam top={80} bottom={230} height={top + 132} /></View>}
      foot={<Button label={t(goal ? 'me.go' : 'me.save')} disabled={!name.trim()} onPress={done} />}
    >
      <View style={styles.big}><Face avatar={avatar} name={name} size={88} lit /></View>
      <Words kind="title" header center style={styles.title}>{t(goal ? 'me.title' : 'me.edit')}</Words>
      {width >= 600
        ? <View style={styles.grid}>{faces}</View>
        : <ScrollView horizontal showsHorizontalScrollIndicator={false} keyboardShouldPersistTaps="handled" style={styles.strip} contentContainerStyle={styles.stripIn}>{faces}</ScrollView>}
      <Words kind="smallStrong" style={styles.label}>{t('me.name')} <Words kind="small" tone="soft">{t('me.name.note')}</Words></Words>
      <Field
        label={t('me.name')}
        outline
        value={name}
        onChangeText={setName}
        onSubmitEditing={done}
        maxLength={NAME_MAX_LENGTH}
        autoComplete="off"
        autoCorrect={false}
        importantForAutofill="no"
        returnKeyType="done"
        style={styles.name}
      />
      {goal && <Words kind="smallest" tone="soft" center>
        {t('me.terms')}
        <Words kind="smallest" tone="soft" style={styles.link} onPress={() => page('terms.html')}>{t('me.terms.link')}</Words>
        {t('me.terms.and')}
        <Words kind="smallest" tone="soft" style={styles.link} onPress={() => page('privacy.html')}>{t('me.privacy.link')}</Words>
        {t('me.terms.end')}
      </Words>}
      {goal && <Words kind="smallStrong" center style={styles.language}>{t('me.language')}</Words>}
      {goal && <View style={styles.languages} accessibilityRole="radiogroup" accessibilityLabel={t('me.language')}>
        {LANGUAGES.map(([code, word]) => <Button key={code} small look={code === language ? 'raise' : 'bare'} label={word} selected={code === language} onPress={() => chooseLanguage(code)} />)}
      </View>}
    </Page>
  );
}

const styles = StyleSheet.create({
  beam: { position: 'absolute', top: 0, alignSelf: 'center' },
  big: { alignSelf: 'center' },
  title: { marginTop: 24 },
  strip: { marginHorizontal: -22 },
  stripIn: { paddingHorizontal: 22, paddingVertical: 2, gap: 8 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 8 },
  face: { padding: 3, borderWidth: 3, borderRadius: 33, borderColor: 'transparent' },
  chosen: { borderColor: color.gold },
  label: { marginTop: 4, marginBottom: -6 },
  name: { borderRadius: 16 },
  link: { textDecorationLine: 'underline' },
  language: { marginTop: 6, marginBottom: -6 },
  languages: { flexDirection: 'row', justifyContent: 'center', gap: 8 },
});
