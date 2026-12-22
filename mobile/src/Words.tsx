import { Text, type TextProps } from 'react-native';
import { useColours, type Colours } from './theme.ts';

const FONTS = { 400: 'Nunito_400Regular', 600: 'Nunito_600SemiBold', 700: 'Nunito_700Bold' };

type Props = TextProps & { size?: number; weight?: keyof typeof FONTS; colour?: keyof Colours };

// Text in the app's font. It follows the Text Size setting of the phone.
export function Words({ size = 16, weight = 400, colour = 'ink', style, ...rest }: Props) {
  const c = useColours();
  return <Text {...rest} style={[{ fontFamily: FONTS[weight], fontSize: size, color: c[colour] }, style]} />;
}
