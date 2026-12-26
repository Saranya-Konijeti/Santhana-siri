import { useState } from 'react';
import { router } from 'expo-router';
import { useAuth } from '../../auth/AuthProvider';
import { PatientScreen } from '../../patient/PatientScreen';
import { AppText } from '../../ui/AppText';
import {
  ActionButton,
  InfoRow,
  InlineMessage,
  Panel,
} from '../../ui/PatientComponents';
import { usePatientPortal } from '../../patient/PatientPortalProvider';
import { localizedStatus, useLanguage } from '../../i18n';
import { errorMessageKey } from '../../services/errors';
import { colors } from '../../ui/theme';

function ProfileContent() {
  const { portal } = usePatientPortal();
  const { language, t } = useLanguage();
  const { logout } = useAuth();
  const [busy, setBusy] = useState(false);
  const [logoutError, setLogoutError] = useState<string | null>(null);
  if (!portal) return null;

  async function signOut() {
    setBusy(true);
    setLogoutError(null);
    try {
      await logout();
    } catch (error) {
      setLogoutError(t(errorMessageKey(error, 'logoutFailed')));
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <Panel title={t('profile')}>
        <AppText size={22} weight="bold" color={colors.navy}>
          {portal.profile.name}
        </AppText>
        <InfoRow label={t('personId')} value={portal.profile.personId} />
        <InfoRow
          label={t('sex')}
          value={portal.profile.sex === 'FEMALE' ? t('female') : t('male')}
        />
        <InfoRow
          label={t('age')}
          value={portal.profile.age === null ? t('emptyStatus') : String(portal.profile.age)}
        />
        <InfoRow label={t('coupleId')} value={portal.registration.coupleId} />
        <InfoRow
          label={t('phc')}
          value={portal.registration.phc?.name ?? t('emptyStatus')}
        />
        <InfoRow
          label={t('registrationStatus')}
          value={localizedStatus(portal.registration.status, language)}
        />
        <AppText size={13} color={colors.muted}>{t('profileHelp')}</AppText>
      </Panel>
      {logoutError ? <InlineMessage>{logoutError}</InlineMessage> : null}
      <Panel title={t('changePassword')}>
        <AppText size={14} color={colors.muted}>{t('passwordHelp')}</AppText>
        <ActionButton
          label={t('changePassword')}
          secondary
          onPress={() => router.push('/change-password')}
        />
      </Panel>
      <ActionButton
        label={busy ? t('signingOut') : t('signOut')}
        disabled={busy}
        onPress={() => void signOut()}
      />
    </>
  );
}

export default function ProfileScreen() {
  const { t } = useLanguage();
  return (
    <PatientScreen title={t('profile')}>
      {() => <ProfileContent />}
    </PatientScreen>
  );
}
