import type { PropsWithChildren } from 'react';
import { Pressable, StyleSheet, TextInput, View } from 'react-native';
import type { TextInputProps } from 'react-native';
import { useLanguage } from '../i18n';
import { AppText } from '../ui/AppText';
import { colors, fontFamily } from '../ui/theme';

export function FormCard({
  title,
  children,
}: PropsWithChildren<{ title: string }>) {
  return (
    <View style={styles.card}>
      <AppText size={18} weight="semiBold" color={colors.navy}>
        {title}
      </AppText>
      {children}
    </View>
  );
}

export function FormField({
  label,
  value,
  onChangeText,
  multiline = false,
  keyboardType,
  autoCapitalize = 'sentences',
  placeholder,
}: {
  label: string;
  value: string;
  onChangeText(value: string): void;
  multiline?: boolean;
  keyboardType?: TextInputProps['keyboardType'];
  autoCapitalize?: TextInputProps['autoCapitalize'];
  placeholder?: string;
}) {
  const { language } = useLanguage();
  return (
    <View style={styles.field}>
      <AppText size={14} weight="medium" color={colors.navy}>{label}</AppText>
      <TextInput
        accessibilityLabel={label}
        autoCapitalize={autoCapitalize}
        keyboardType={keyboardType}
        multiline={multiline}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor={colors.muted}
        textAlignVertical={multiline ? 'top' : 'center'}
        value={value}
        style={[
          styles.input,
          multiline ? styles.multiline : null,
          { fontFamily: fontFamily(language, 'regular') },
        ]}
      />
    </View>
  );
}

export interface Choice {
  value: string;
  label: string;
}

export function ChoiceField({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: string;
  options: Choice[];
  onChange(value: string): void;
}) {
  return (
    <View style={styles.field}>
      <AppText size={14} weight="medium" color={colors.navy}>{label}</AppText>
      <View style={styles.choices}>
        {options.map((option) => {
          const selected = value === option.value;
          return (
            <Pressable
              accessibilityRole="radio"
              accessibilityState={{ checked: selected }}
              key={option.value}
              onPress={() => onChange(option.value)}
              style={[styles.choice, selected ? styles.choiceSelected : null]}
            >
              <AppText
                size={14}
                weight={selected ? 'semiBold' : 'regular'}
                color={selected ? colors.teal : colors.navy}
              >
                {option.label}
              </AppText>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

export function CheckRow({
  label,
  checked,
  onToggle,
}: {
  label: string;
  checked: boolean;
  onToggle(): void;
}) {
  return (
    <Pressable
      accessibilityRole="checkbox"
      accessibilityState={{ checked }}
      onPress={onToggle}
      style={styles.checkRow}
    >
      <View style={[styles.checkbox, checked ? styles.checkboxChecked : null]}>
        {checked ? <AppText size={13} weight="bold" color={colors.white}>✓</AppText> : null}
      </View>
      <AppText size={14} color={colors.navy}>{label}</AppText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    gap: 14,
    padding: 16,
    borderRadius: 20,
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.border,
  },
  field: { gap: 7 },
  input: {
    minHeight: 48,
    paddingHorizontal: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.border,
    color: colors.navy,
    backgroundColor: colors.white,
    fontSize: 15,
  },
  multiline: { minHeight: 100, paddingTop: 12 },
  choices: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  choice: {
    minHeight: 42,
    paddingHorizontal: 12,
    paddingVertical: 9,
    justifyContent: 'center',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.white,
  },
  choiceSelected: { backgroundColor: colors.mint, borderColor: colors.teal },
  checkRow: { flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 44 },
  checkbox: {
    width: 24,
    height: 24,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: colors.muted,
    borderRadius: 6,
  },
  checkboxChecked: { backgroundColor: colors.teal, borderColor: colors.teal },
});
