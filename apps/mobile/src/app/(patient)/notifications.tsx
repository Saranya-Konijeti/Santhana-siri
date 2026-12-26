import { useState } from 'react';
import { View } from 'react-native';
import { AppText } from '../../ui/AppText';
import {
  EmptyState,
  InlineMessage,
  Panel,
  Page,
  PageHeader,
  ActionButton,
} from '../../ui/PatientComponents';
import { colors } from '../../ui/theme';
import { usePatientPortal } from '../../patient/PatientPortalProvider';
import { useLanguage, formatDate } from '../../i18n';
import type { MessageKey } from '../../i18n';
import { apiClient } from '../../services/api';
import { errorMessageKey } from '../../services/errors';

export default function NotificationsScreen() {
  const { portal, loading, error: portalError, refresh } = usePatientPortal();
  const { language, t } = useLanguage();
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState<MessageKey | null>(null);

  async function markRead(notificationId: string) {
    setBusyId(notificationId);
    setError(null);
    try {
      await apiClient.markNotificationRead(notificationId);
      await refresh();
    } catch (caught) {
      setError(errorMessageKey(caught, 'requestFailed'));
    } finally {
      setBusyId(null);
    }
  }

  return (
    <Page
      refreshing={loading}
      onRefresh={() => {
        void refresh();
      }}
    >
      <PageHeader title={t('notifications')} subtitle={t('notificationsHelp')} />
      {portalError ? <InlineMessage>{t(portalError)}</InlineMessage> : null}
      {error ? <InlineMessage>{t(error)}</InlineMessage> : null}
      {portal?.notifications.length === 0 ? (
        <Panel><EmptyState>{t('noNotifications')}</EmptyState></Panel>
      ) : null}
      {portal?.notifications.map((notification) => (
        <Panel key={notification.id}>
          <View style={styles.row}>
            <View style={styles.message}>
              <AppText size={15} weight="medium" color={colors.navy}>
                {t('genericUpdate')}
              </AppText>
              <AppText size={13} color={colors.muted}>
                {formatDate(notification.createdAt, language, t('emptyStatus'))}
              </AppText>
            </View>
            <AppText
              size={12}
              weight="semiBold"
              color={notification.readAt ? colors.muted : colors.teal}
            >
              {notification.readAt ? t('read') : t('unread')}
            </AppText>
          </View>
          {!notification.readAt ? (
            <ActionButton
              label={busyId === notification.id ? t('loading') : t('markRead')}
              onPress={() => void markRead(notification.id)}
              disabled={busyId !== null}
              secondary
            />
          ) : null}
        </Panel>
      ))}
      {loading && !portal ? (
        <Panel><AppText size={14} color={colors.muted}>{t('loading')}</AppText></Panel>
      ) : null}
      {!loading && !portal ? (
        <ActionButton label={t('retry')} onPress={() => void refresh()} />
      ) : null}
    </Page>
  );
}

const styles = {
  row: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    justifyContent: 'space-between' as const,
    gap: 10,
  },
  message: { flex: 1, gap: 4 },
};
