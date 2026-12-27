import { useCallback, useEffect, useState } from 'react';
import { router } from 'expo-router';
import { View } from 'react-native';
import type { AnalyticsDashboard, DoctorReviewQueueItem } from '@santhana/validation';
import { useLanguage } from '../../../i18n';
import { apiClient } from '../../../services/api';
import {
  ActionButton,
  EmptyState,
  InlineMessage,
  Page,
  PageHeader,
  Panel,
} from '../../../ui/PatientComponents';
import { AppText } from '../../../ui/AppText';
import { StaffAccountControls, StaffNotificationsPanel } from '../../../staff/StaffPanels';
import { colors } from '../../../ui/theme';

function dateRange(): { from: string; to: string } {
  const to = new Date();
  const from = new Date(to);
  from.setUTCDate(from.getUTCDate() - 29);
  return { from: from.toISOString().slice(0, 10), to: to.toISOString().slice(0, 10) };
}

export default function DoctorDashboardScreen() {
  const { t } = useLanguage();
  const [queue, setQueue] = useState<DoctorReviewQueueItem[]>([]);
  const [dashboard, setDashboard] = useState<AnalyticsDashboard | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      const dates = dateRange();
      const [cases, data] = await Promise.all([
        apiClient.getDoctorReviewQueue(),
        apiClient.getAnalyticsDashboard(dates.from, dates.to),
      ]);
      setQueue(cases);
      setDashboard(data);
      setError(null);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : t('loadFailed'));
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [t]);

  useEffect(() => {
    void Promise.resolve().then(load);
  }, [load]);

  return (
    <Page
      refreshing={refreshing}
      onRefresh={() => {
        setRefreshing(true);
        void load();
      }}
    >
      <PageHeader title={t('doctorDashboard')} subtitle={t('authorisedScope')} />
      {error ? <InlineMessage>{error}</InlineMessage> : null}
      <Panel title={t('reviewQueue')}>
        <View style={{ gap: 4 }}>
          <AppText size={32} weight="bold" color={colors.navy}>
            {loading ? '…' : queue.length}
          </AppText>
          <AppText size={14} color={colors.muted}>{t('reviewQueue')}</AppText>
        </View>
        {loading ? <EmptyState>{t('loading')}</EmptyState> : null}
        {!loading && queue.slice(0, 3).map((item) => (
          <View key={item.id} style={{ gap: 6 }}>
            <AppText size={15} weight="semiBold" color={colors.navy}>{item.coupleId}</AppText>
            <AppText size={13} color={colors.muted}>
              {item.phc.code} · {item.phc.name}
            </AppText>
            <ActionButton
              label={t('openCase')}
              secondary
              onPress={() => router.push({
                pathname: '/(doctor)/couples/[coupleId]',
                params: { coupleId: item.id },
              })}
            />
          </View>
        ))}
        <ActionButton
          label={t('reviewQueue')}
          onPress={() => router.push('/(doctor)/(tabs)/review')}
        />
      </Panel>
      {dashboard ? (
        <Panel title={t('authorisedScope')}>
          <View style={{ gap: 10 }}>
            <AppText size={14} color={colors.navy}>
              {t('assignedCounsellors')}: {dashboard.activity.assignedCounsellors ?? t('notAvailable')}
            </AppText>
            <AppText size={14} color={colors.navy}>
              {t('registeredCouples')}: {dashboard.kpis.find((item) => item.code === 'REGISTERED')?.numerator ?? t('notAvailable')}
            </AppText>
            <AppText size={14} color={colors.navy}>
              {t('reportsAwaitingReview')}: {dashboard.activity.pendingReportReviews}
            </AppText>
            <AppText size={14} color={colors.navy}>
              {t('followUpsDue')}: {dashboard.activity.followUpsDue}
            </AppText>
          </View>
        </Panel>
      ) : null}
      <StaffNotificationsPanel />
      <StaffAccountControls />
    </Page>
  );
}
