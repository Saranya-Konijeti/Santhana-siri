import { useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
} from 'react-native';
import { router } from 'expo-router';
import { useAuth } from '../../auth/AuthProvider';
import { useLanguage } from '../../i18n';
import type { MessageKey } from '../../i18n';
import { apiClient } from '../../services/api';
import { errorMessageKey } from '../../services/errors';
import { ActionButton, InlineMessage, PageHeader, Panel, TextField } from '../../ui/PatientComponents';
import { AppText } from '../../ui/AppText';
import { colors } from '../../ui/theme';

export default function ChangePasswordScreen() {
  const { t } = useLanguage();
  const { logout } = useAuth();
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmation, setConfirmation] = useState('');
  const [error, setError] = useState<MessageKey | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit() {
    if (newPassword.length < 12) {
      setError('passwordTooShort');
      return;
    }
    if (newPassword !== confirmation) {
      setError('passwordMismatch');
      return;
    }

    setBusy(true);
    setError(null);
    let logoutFailed = false;
    try {
      await apiClient.changePassword(currentPassword, newPassword);
      try {
        await logout();
      } catch {
        logoutFailed = true;
      }
      router.replace({
        pathname: '/login',
        params: { passwordChanged: '1', ...(logoutFailed ? { logoutFailed: '1' } : {}) },
      });
    } catch (caught) {
      setError(errorMessageKey(caught, 'requestFailed'));
    } finally {
      setBusy(false);
    }
  }

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      style={styles.flex}
    >
      <ScrollView
        contentContainerStyle={styles.scroll}
        keyboardShouldPersistTaps="handled"
      >
        <PageHeader
          title={t('changePassword')}
          subtitle={t('forcePasswordHelp')}
        />
        {error ? <InlineMessage>{t(error)}</InlineMessage> : null}
        <Panel>
          <TextField
            label={t('currentPassword')}
            value={currentPassword}
            onChangeText={setCurrentPassword}
            secureTextEntry
            autoComplete="current-password"
            textContentType="password"
          />
          <TextField
            label={t('newPassword')}
            value={newPassword}
            onChangeText={setNewPassword}
            secureTextEntry
            autoComplete="new-password"
            textContentType="newPassword"
          />
          <TextField
            label={t('confirmPassword')}
            value={confirmation}
            onChangeText={setConfirmation}
            secureTextEntry
            autoComplete="new-password"
            textContentType="newPassword"
          />
          <AppText size={13} color={colors.muted}>{t('forcePasswordHelp')}</AppText>
          <ActionButton
            label={busy ? t('signingIn') : t('savePassword')}
            onPress={() => void submit()}
            disabled={busy || !currentPassword || !newPassword || !confirmation}
          />
        </Panel>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1, backgroundColor: colors.background },
  scroll: { flexGrow: 1, justifyContent: 'center', padding: 20, gap: 18 },
});
