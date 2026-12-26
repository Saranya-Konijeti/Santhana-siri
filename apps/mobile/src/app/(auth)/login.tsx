import { useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  View,
} from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { ApiClientError } from '@santhana/api-client';
import { useAuth } from '../../auth/AuthProvider';
import { useLanguage } from '../../i18n';
import type { MessageKey } from '../../i18n';
import { ActionButton, InlineMessage, PageHeader, Panel, TextField } from '../../ui/PatientComponents';
import { AppText } from '../../ui/AppText';
import { colors } from '../../ui/theme';

export default function LoginScreen() {
  const { t } = useLanguage();
  const { login, authError } = useAuth();
  const params = useLocalSearchParams<{
    passwordChanged?: string | string[];
    logoutFailed?: string | string[];
  }>();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<MessageKey | null>(null);

  async function submit() {
    setBusy(true);
    setError(null);
    try {
      await login(username, password);
      router.replace('/');
    } catch (caught) {
      setError(
        caught instanceof ApiClientError && caught.status === 0
          ? 'apiAddressMissing'
          : caught instanceof TypeError
            ? 'connectionFailed'
            : 'loginFailed',
      );
    } finally {
      setBusy(false);
    }
  }

  const changedPassword =
    params.passwordChanged === '1' ||
    (Array.isArray(params.passwordChanged) &&
      params.passwordChanged.includes('1'));
  const logoutFailed =
    params.logoutFailed === '1' ||
    (Array.isArray(params.logoutFailed) && params.logoutFailed.includes('1'));

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      style={styles.flex}
    >
      <ScrollView
        contentContainerStyle={styles.scroll}
        keyboardShouldPersistTaps="handled"
      >
        <PageHeader title={t('loginTitle')} subtitle={t('subtitle')} />
        {changedPassword ? (
          <InlineMessage tone="success">{t('passwordUpdated')}</InlineMessage>
        ) : null}
        {logoutFailed ? <InlineMessage>{t('logoutFailed')}</InlineMessage> : null}
        {error || authError ? (
          <InlineMessage>{t(error ?? authError ?? 'loginFailed')}</InlineMessage>
        ) : null}
        <Panel>
          <AppText size={15} color={colors.muted}>{t('loginHelp')}</AppText>
          <TextField
            label={t('username')}
            value={username}
            onChangeText={setUsername}
            autoComplete="username"
            textContentType="username"
          />
          <TextField
            label={t('password')}
            value={password}
            onChangeText={setPassword}
            secureTextEntry
            autoComplete="current-password"
            textContentType="password"
          />
          <ActionButton
            label={busy ? t('signingIn') : t('signIn')}
            onPress={() => void submit()}
            disabled={busy || !username.trim() || !password}
          />
        </Panel>
        <View style={styles.note}>
          <AppText size={14} color={colors.muted}>{t('passwordHelp')}</AppText>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1, backgroundColor: colors.background },
  scroll: { flexGrow: 1, justifyContent: 'center', padding: 20, gap: 18 },
  note: { paddingHorizontal: 4 },
});
