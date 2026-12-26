import { Text } from 'react-native';
import type { StyleProp, TextProps, TextStyle } from 'react-native';
import { useLanguage } from '../i18n';
import { colors, fontFamily } from './theme';
import type { TextWeight } from './theme';

interface AppTextProps extends TextProps {
  weight?: TextWeight;
  size?: number;
  color?: string;
  style?: StyleProp<TextStyle>;
}

export function AppText({
  weight = 'regular',
  size = 16,
  color = colors.text,
  style,
  ...props
}: AppTextProps) {
  const { language } = useLanguage();
  return (
    <Text
      {...props}
      style={[
        {
          color,
          fontFamily: fontFamily(language, weight),
          fontSize: size,
          lineHeight: Math.round(size * 1.5),
          flexShrink: 1,
        },
        style,
      ]}
    />
  );
}
