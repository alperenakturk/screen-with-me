import type { ReactNode } from 'react';
import { Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';
import { Icon, type IconName } from './icon.tsx';
import { color, sheet } from './theme.ts';
import { Words } from './words.tsx';

export interface RowProps {
  title: string;
  icon?: IconName;
  /** In the icon's place, for a face. */
  lead?: ReactNode;
  /** What happens on a tap, under the title. */
  body?: string | false;
  /** Quiet words at the end. */
  end?: string;
  /** A button of its own at the end; then the line itself is not one. */
  action?: ReactNode;
  /** Another page or step opens. */
  more?: boolean;
  /** Said instead of title, body and end. */
  say?: string;
  onPress?: (() => void) | undefined;
}

/** So many letters fit beside a name on the narrowest phone. */
const LONG = 20;

/** One line of a list in a sheet: what can be done, or who is here. */
export function Row({ title, icon, lead, body, end, action, more, say, onPress }: RowProps) {
  // Long words at the end, or shorter ones in large letters, would push the title out of its line: they go under it.
  const { fontScale } = useWindowDimensions();
  const under = !!end && end.length * fontScale > LONG;
  const inside = (
    <>
      {icon && <Icon name={icon} />}
      {lead}
      <View style={styles.words}>
        <Words kind={lead ? 'strong' : 'bold'} lines={2} max={1.6}>{title}</Words>
        {under && <Words kind="small" tone="soft" max={1.6}>{end}</Words>}
        {body && <Words kind="small" tone="soft">{body}</Words>}
      </View>
      {!!end && !under && <Words kind="small" tone="soft" max={1.4} style={styles.end}>{end}</Words>}
      {more && onPress && <Icon name="more" size={20} tint={color.soft} />}
    </>
  );
  if (action) return <View style={styles.row}>{inside}{action}</View>;
  const label = say ?? [title, body, end].filter(Boolean).join(', ');
  if (!onPress) return <View accessible accessibilityLabel={label} style={styles.row}>{inside}</View>;
  return <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={onPress} style={({ pressed }) => [styles.row, pressed && styles.pressed]}>{inside}</Pressable>;
}

/** Rows under each other with a thin line between them. */
export function Rows({ children }: { children: ReactNode }) {
  const rows = (Array.isArray(children) ? children.flat() : [children]).filter(Boolean) as ReactNode[];
  return <View>{rows.map((row, i) => <View key={i} style={i > 0 && styles.line}>{row}</View>)}</View>;
}

const styles = sheet(() => ({
  row: { minHeight: 60, paddingVertical: 8, flexDirection: 'row', alignItems: 'center', gap: 14 },
  words: { flex: 1, gap: 1 },
  end: { flexShrink: 0 },
  line: { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: color.line },
  pressed: { opacity: 0.7 },
}));
