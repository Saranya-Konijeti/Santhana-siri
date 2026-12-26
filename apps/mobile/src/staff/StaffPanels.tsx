import { useCallback, useEffect, useState } from 'react';
import { View } from 'react-native';
import { router } from 'expo-router';
import type {
  CareNotification,
  CounsellorActivity,
  CounsellorMonitoring,
} from '@santhana/validation';
import { useLanguage, formatDate } from '../i18n';
import { apiClient } from '../services/api';
import { ActionButton, EmptyState, InlineMessage, Panel } from '../ui/PatientComponents';
import { AppText } from '../ui/AppText';
import { colors } from '../ui/theme';
import { useAuth } from '../auth/AuthProvider';

export function StaffAccountControls() {
  const { logout } = useAuth();
  const { t } = useLanguage();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function signOut() {
    setBusy(true);
    setError(null);
    try {
      await logout();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : t('logoutFailed'));
    } finally {
      setBusy(false);
      router.replace('/login');
    }
  }

  return (
    <Panel>
      {error ? <InlineMessage>{error}</InlineMessage> : null}
      <ActionButton
        label={busy ? t('signingOut') : t('signOut')}
        secondary
        disabled={busy}
        onPress={() => void signOut()}
      />
    </Panel>
  );
}

function notificationMessage(
  notification: CareNotification,
  t: ReturnType<typeof useLanguage>['t'],
): string {
  switch (notification.bodyCode) {
    case 'APPOINTMENT_SCHEDULED':
      return t('event_APPOINTMENT_SCHEDULED');
    case 'REFERRAL_CREATED':
      return t('event_REFERRAL_CREATED');
    case 'FOLLOW_UP_REFERRAL_REQUIRED':
      return t('event_FOLLOW_UP_REFERRAL_REQUIRED');
    default:
      return t('notification');
  }
}

export function StaffNotificationsPanel() {
  const { language, t } = useLanguage();
  const [notifications, setNotifications] = useState<CareNotification[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      setNotifications(await apiClient.getCareNotifications());
      setError(null);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : t('loadFailed'));
    } finally {
      setLoading(false);
    }
  }, [t]);

  useEffect(() => {
    void Promise.resolve().then(load);
  }, [load]);

  async function markRead(id: string) {
    try {
      await apiClient.markCareNotificationRead(id);
      await load();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : t('requestFailed'));
    }
  }

  return (
    <Panel title={t('notification')}>
      {error ? <InlineMessage>{error}</InlineMessage> : null}
      {loading ? (
        <EmptyState>{t('loading')}</EmptyState>
      ) : notifications.length === 0 ? (
        <EmptyState>{t('noNotifications')}</EmptyState>
      ) : notifications.map((item) => (
        <View key={item.id} style={{ gap: 8 }}>
          <AppText size={14} weight="medium" color={colors.navy}>
            {notificationMessage(item, t)}
          </AppText>
          <AppText size={12} color={colors.muted}>
            {formatDate(item.createdAt, language, t('notAvailable'))}
            {' · '}
            {item.readAt ? t('read') : t('unread')}
          </AppText>
          {!item.readAt ? (
            <ActionButton
              label={t('markRead')}
              secondary
              onPress={() => void markRead(item.id)}
            />
          ) : null}
        </View>
      ))}
    </Panel>
  );
}

type CounsellorWithActivity = {
  profile: CounsellorMonitoring;
  activity: CounsellorActivity;
};

export function CounsellorMonitoringPanel() {
  const { language, t } = useLanguage();
  const [rows, setRows] = useState<CounsellorWithActivity[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const counsellors = await apiClient.getCounsellors();
      const activity = await Promise.all(
        counsellors.map(async (profile) => ({
          profile,
          activity: await apiClient.getCounsellorActivity(profile.id),
        })),
      );
      setRows(activity);
      setError(null);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : t('loadStaffFailed'));
    } finally {
      setLoading(false);
    }
  }, [t]);

  useEffect(() => {
    void Promise.resolve().then(load);
  }, [load]);

  return (
    <Panel title={t('counsellorMonitoring')}>
      {error ? <InlineMessage>{error}</InlineMessage> : null}
      {loading ? (
        <EmptyState>{t('loading')}</EmptyState>
      ) : rows.length === 0 ? (
        <EmptyState>{t('noCounsellors')}</EmptyState>
      ) : rows.map(({ profile, activity }) => (
        <View key={profile.id} style={{ gap: 5 }}>
          <AppText size={15} weight="semiBold" color={colors.navy}>
            {profile.user.person?.name ?? profile.user.username}
          </AppText>
          <AppText size={13} color={colors.muted}>
            {profile.counsellorId}
            {' · '}
            {profile.phcAssignments.map(({ phc }) => phc.code).join(', ')}
          </AppText>
          <AppText size={13} color={colors.navy}>
            {t('activeCases')}: {activity.activeCases}
            {' · '}
            {t('totalSessions')}: {activity.totalSessions}
            {' · '}
            {activity.active ? t('active') : t('inactive')}
          </AppText>
          <AppText size={12} color={colors.muted}>
            {t('lastLogin')}: {formatDate(activity.lastLoginAt, language, t('notAvailable'))}
          </AppText>
        </View>
      ))}
    </Panel>
  );
}
