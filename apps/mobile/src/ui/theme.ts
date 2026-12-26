import type { Language } from '../i18n';

export const colors = {
  navy: '#183B56',
  teal: '#176B66',
  mint: '#EAF7F3',
  background: '#F7FAFC',
  white: '#FFFFFF',
  text: '#263746',
  muted: '#526472',
  border: '#D8E2E8',
  warm: '#E8A66B',
  danger: '#A12D35',
  dangerBackground: '#FFF1F0',
  success: '#176B45',
};

export type TextWeight = 'regular' | 'medium' | 'semiBold' | 'bold';

const fontFamilies = {
  en: {
    regular: 'NotoSans',
    medium: 'NotoSans-Medium',
    semiBold: 'NotoSans-SemiBold',
    bold: 'NotoSans-Bold',
  },
  te: {
    regular: 'NotoSansTelugu',
    medium: 'NotoSansTelugu-Medium',
    semiBold: 'NotoSansTelugu-SemiBold',
    bold: 'NotoSansTelugu-Bold',
  },
} satisfies Record<Language, Record<TextWeight, string>>;

export function fontFamily(language: Language, weight: TextWeight): string {
  return fontFamilies[language][weight];
}
