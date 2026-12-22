import { Pressable, type ViewStyle } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { useColours } from './theme.ts';
import { Words } from './Words.tsx';

type Props = { text: string; onPress: () => void; soft?: boolean; small?: boolean; style?: ViewStyle };

export function Button({ text, onPress, soft = false, small = false, style }: Props) {
  const c = useColours();
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [
        {
          minHeight: small ? 44 : 56,
          paddingHorizontal: 16,
          paddingVertical: 8,
          borderRadius: 28,
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: soft ? c[pressed ? 'soft-press' : 'soft'] : c[pressed ? 'pink-press' : 'pink'],
        },
        style,
      ]}
    >
      <Words size={small ? 15 : 17} weight={700} colour={soft ? 'title' : 'on-pink'} style={{ textAlign: 'center' }}>
        {text}
      </Words>
    </Pressable>
  );
}

const SIGNS = { back: 'M15 18l-6-6 6-6', next: 'M9 6l6 6-6 6', close: 'M7 7l10 10M17 7L7 17' };

// A round button with a sign in it. `label` is for screen readers.
export function Round({ sign, label, onPress, disabled = false }: { sign: keyof typeof SIGNS; label: string; onPress: () => void; disabled?: boolean }) {
  const c = useColours();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => ({
        width: 44,
        height: 44,
        borderRadius: 22,
        alignItems: 'center',
        justifyContent: 'center',
        opacity: disabled ? 0.3 : 1,
        backgroundColor: pressed ? c.soft : undefined,
      })}
    >
      <Svg width={20} height={20} viewBox="0 0 24 24" fill="none" stroke={c.title} strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round">
        <Path d={SIGNS[sign]} />
      </Svg>
    </Pressable>
  );
}
