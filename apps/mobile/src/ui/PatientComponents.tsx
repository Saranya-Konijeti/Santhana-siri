import type { PropsWithChildren, ReactNode } from 'react';
import {
  Image,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  TextInput,
  View,
} from 'react-native';
import type { KeyboardTypeOptions, TextInputProps } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useLanguage } from '../i18n';
import { AppText } from './AppText';
import { colors, fontFamily } from './theme';

export function Page({
  children,
  refreshing,
  onRefresh,
}: PropsWithChildren<{
  refreshing?: boolean;
  onRefresh?: () => void;
}>) {
  const { language } = useLanguage();
  const refreshControl =
    onRefresh === undefined
      ? undefined
      : (
          <RefreshControl
            refreshing={refreshing ?? false}
            onRefresh={onRefresh}
            tintColor={colors.navy}
            colors={[colors.navy]}
            accessibilityLabel={
              language === 'en' ? 'Refresh' : 'రిఫ్రెష్ చేయండి'
            }
          />
        );

  return (
    <SafeAreaView edges={['top', 'left', 'right']} style={styles.safeArea}>
      <ScrollView
        contentContainerStyle={styles.page}
        keyboardShouldPersistTaps="handled"
        refreshControl={refreshControl}
      >
        {children}
      </ScrollView>
    </SafeAreaView>
  );
}

export function PageHeader({
  title,
  subtitle,
}: {
  title: string;
  subtitle?: string;
}) {
  const { t, toggleLanguage } = useLanguage();
  return (
    <View style={styles.header}>
      <View style={styles.headerText}>
        <View style={styles.brandLine}>
          <Image
            accessibilityLabel={t('brand')}
            source={require('../../assets/santhana-logo.png')}
            style={styles.headerLogo}
            resizeMode="contain"
          />
          <AppText size={13} weight="semiBold" color={colors.navy}>
            {t('brand')}
          </AppText>
        </View>
        <AppText size={25} weight="bold" color={colors.navy}>
          {title}
        </AppText>
        {subtitle ? (
          <AppText size={14} color={colors.muted}>{subtitle}</AppText>
        ) : null}
      </View>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={t('language')}
        onPress={toggleLanguage}
        style={styles.languageButton}
      >
        <AppText size={13} weight="semiBold" color={colors.navy}>
          {t('language')}
        </AppText>
      </Pressable>
    </View>
  );
}

export function Panel({
  title,
  children,
  trailing,
}: PropsWithChildren<{ title?: string; trailing?: ReactNode }>) {
  return (
    <View style={styles.panel}>
      {title || trailing ? (
        <View style={styles.panelHeader}>
          {title ? (
            <AppText size={17} weight="semiBold" color={colors.navy}>
              {title}
            </AppText>
          ) : <View />}
          {trailing}
        </View>
      ) : null}
      {children}
    </View>
  );
}

export function ActionButton({
  label,
  onPress,
  disabled = false,
  secondary = false,
  accessibilityLabel,
}: {
  label: string;
  onPress: () => void;
  disabled?: boolean;
  secondary?: boolean;
  accessibilityLabel?: string;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? label}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.button,
        secondary ? styles.secondaryButton : styles.primaryButton,
        pressed && !disabled ? styles.pressed : null,
        disabled ? styles.disabled : null,
      ]}
    >
      <AppText
        size={15}
        weight="semiBold"
        color={secondary ? colors.navy : colors.white}
      >
        {label}
      </AppText>
    </Pressable>
  );
}

export function InlineMessage({
  children,
  tone = 'error',
}: PropsWithChildren<{ tone?: 'error' | 'success' | 'info' }>) {
  const toneStyle =
    tone === 'error'
      ? styles.errorMessage
      : tone === 'success'
        ? styles.successMessage
        : styles.infoMessage;
  const textColor =
    tone === 'error' ? colors.danger : tone === 'success' ? colors.success : colors.navy;
  return (
    <View accessibilityRole={tone === 'error' ? 'alert' : 'text'} style={[styles.message, toneStyle]}>
      <AppText size={14} color={textColor}>{children}</AppText>
    </View>
  );
}

export function EmptyState({ children }: PropsWithChildren) {
  return (
    <View style={styles.emptyState}>
      <AppText size={14} color={colors.muted}>{children}</AppText>
    </View>
  );
}

export function InfoRow({
  label,
  value,
}: {
  label: string;
  value: string;
}) {
  return (
    <View style={styles.infoRow}>
      <AppText size={13} color={colors.muted}>{label}</AppText>
      <AppText size={15} weight="medium" color={colors.navy}>{value}</AppText>
    </View>
  );
}

export function TextField({
  label,
  value,
  onChangeText,
  secureTextEntry = false,
  autoCapitalize = 'none',
  autoComplete,
  keyboardType,
  textContentType,
}: {
  label: string;
  value: string;
  onChangeText(value: string): void;
  secureTextEntry?: boolean;
  autoCapitalize?: TextInputProps['autoCapitalize'];
  autoComplete?: TextInputProps['autoComplete'];
  keyboardType?: KeyboardTypeOptions;
  textContentType?: TextInputProps['textContentType'];
}) {
  const { language } = useLanguage();
  return (
    <View style={styles.inputGroup}>
      <AppText size={14} weight="medium" color={colors.navy}>{label}</AppText>
      <TextInput
        accessibilityLabel={label}
        autoCapitalize={autoCapitalize}
        autoComplete={autoComplete}
        keyboardType={keyboardType}
        onChangeText={onChangeText}
        secureTextEntry={secureTextEntry}
        textContentType={textContentType}
        value={value}
        style={[
          styles.input,
          { fontFamily: fontFamily(language, 'regular') },
        ]}
      />
    </View>
  );
}

export const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: colors.background },
  page: { paddingHorizontal: 20, paddingTop: 18, paddingBottom: 30, gap: 16 },
  header: { flexDirection: 'row', alignItems: 'flex-start', gap: 12, marginBottom: 4 },
  headerText: { flex: 1, gap: 4 },
  brandLine: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  headerLogo: { width: 32, height: 32 },
  languageButton: {
    minHeight: 44,
    minWidth: 72,
    paddingHorizontal: 12,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: colors.cream,
    backgroundColor: colors.creamSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  panel: {
    padding: 16,
    gap: 12,
    borderRadius: 20,
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.border,
    shadowColor: colors.navy,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 8,
    elevation: 1,
  },
  panelHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  button: {
    minHeight: 48,
    borderRadius: 14,
    paddingHorizontal: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryButton: { backgroundColor: colors.navy },
  secondaryButton: { backgroundColor: colors.creamSoft, borderWidth: 1, borderColor: colors.navy },
  pressed: { opacity: 0.8 },
  disabled: { opacity: 0.55 },
  message: { padding: 12, borderRadius: 12, borderWidth: 1 },
  errorMessage: { backgroundColor: colors.dangerBackground, borderColor: '#E8B1B1' },
  successMessage: { backgroundColor: colors.mint, borderColor: '#A9D5C8' },
  infoMessage: { backgroundColor: '#EEF4F8', borderColor: colors.border },
  emptyState: {
    minHeight: 70,
    padding: 14,
    borderRadius: 14,
    backgroundColor: colors.background,
    justifyContent: 'center',
  },
  infoRow: { gap: 2 },
  inputGroup: { gap: 6 },
  input: {
    minHeight: 50,
    paddingHorizontal: 14,
    borderRadius: 13,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.white,
    color: colors.text,
    fontSize: 16,
  },
});
