import type { Language } from '../i18n';

export const colors = {
  navy: '#0C2C6D',
  navyDark: '#081F4E',
  navySoft: '#EEF2FA',
  magenta: '#A71554',
  magentaDark: '#850F42',
  magentaSoft: '#FDF2F6',
  gold: '#CD8E22',
  goldText: '#8F6010',
  goldSoft: '#FDF6E6',
  green: '#2F7A3A',
  greenSoft: '#EEF7EF',
  cream: '#FCEAD2',
  creamSoft: '#FDF6EC',
  // Legacy semantic aliases aligned with the official logo palette
  teal: '#2F7A3A',
  mint: '#EEF7EF',
  background: '#FAF7F2',
  white: '#FFFFFF',
  text: '#1E293B',
  muted: '#526071',
  border: '#E2DDD5',
  warm: '#CD8E22',
  danger: '#A12D35',
  dangerBackground: '#FFF1F0',
  success: '#2F7A3A',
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
