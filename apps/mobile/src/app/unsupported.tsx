import { Redirect } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useAuth } from '../auth/AuthProvider';
import { useLanguage } from '../i18n';
import { errorMessageKey } from '../services/errors';
import { ActionButton, InlineMessage, PageHeader, Panel } from '../ui/PatientComponents';
import { AppText } from '../ui/AppText';
import { colors } from '../ui/theme';

export default function UnsupportedRoleScreen() {
  const { principal, logout } = useAuth();
  const { t } = useLanguage();
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  if (!principal) return <Redirect href="/login" />;
  if (principal.role === 'COUPLE') return <Redirect href="/(patient)" />;

  async function signOut() {
    setBusy(true);
    setError(null);
    try {
      await logout();
    } catch (caught) {
      setError(t(errorMessageKey(caught, 'logoutFailed')));
    } finally {
      setBusy(false);
    }
  }

  return (
    <View style={styles.container}>
      <PageHeader title={t('unsupportedTitle')} />
      <Panel>
        <AppText size={15} color={colors.muted}>{t('unsupportedHelp')}</AppText>
        {error ? <InlineMessage>{error}</InlineMessage> : null}
        <ActionButton
          label={busy ? t('signingOut') : t('signOut')}
          onPress={() => void signOut()}
          disabled={busy}
        />
      </Panel>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    padding: 20,
    gap: 18,
    backgroundColor: colors.background,
  },
});
