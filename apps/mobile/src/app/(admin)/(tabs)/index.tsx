import { useCallback, useEffect, useState } from 'react';
import { View } from 'react-native';
import type { AnalyticsDashboard } from '@santhana/validation';
import type { MessageKey } from '../../../i18n';
import { useLanguage } from '../../../i18n';
import { apiClient } from '../../../services/api';
import {
  EmptyState,
  InlineMessage,
  Page,
  PageHeader,
  Panel,
} from '../../../ui/PatientComponents';
import { AppText } from '../../../ui/AppText';
import { StaffAccountControls } from '../../../staff/StaffPanels';
import { colors } from '../../../ui/theme';

const kpiLabels = {
  REGISTERED: 'kpi_REGISTERED',
  PRIMARY_PERCENT: 'kpi_PRIMARY_PERCENT',
  SECONDARY_PERCENT: 'kpi_SECONDARY_PERCENT',
  MALE_EVALUATION: 'kpi_MALE_EVALUATION',
  FEMALE_EVALUATION: 'kpi_FEMALE_EVALUATION',
  INVESTIGATION_COMPLETION: 'kpi_INVESTIGATION_COMPLETION',
  SPECIALIST_REFERRAL: 'kpi_SPECIALIST_REFERRAL',
  TREATMENT_INITIATION: 'kpi_TREATMENT_INITIATION',
  CONCEPTION: 'kpi_CONCEPTION',
  LIVE_BIRTH: 'kpi_LIVE_BIRTH',
} satisfies Record<AnalyticsDashboard['kpis'][number]['code'], MessageKey>;

function recentPeriod(): { from: string; to: string } {
  const to = new Date();
  const from = new Date(to);
  from.setUTCDate(from.getUTCDate() - 29);
  return { from: from.toISOString().slice(0, 10), to: to.toISOString().slice(0, 10) };
}

function formatKpi(
  item: AnalyticsDashboard['kpis'][number],
  unavailable: string,
): string {
  if (item.code === 'REGISTERED') return String(item.numerator);
  if (item.denominator === null || item.denominator === 0 || item.rate === null) {
    return `${unavailable} (${item.numerator} / ${item.denominator ?? 0})`;
  }
  return `${item.rate.toFixed(1)}% (${item.numerator} / ${item.denominator})`;
}

export default function AdminDashboardScreen() {
  const { t } = useLanguage();
  const [dashboard, setDashboard] = useState<AnalyticsDashboard | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      const dates = recentPeriod();
      setDashboard(await apiClient.getAnalyticsDashboard(dates.from, dates.to));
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

  const activity = dashboard?.activity;
  const cards = activity ? [
    [t('registeredUsers'), activity.registeredUsers],
    [t('registeredCouples'), dashboard.kpis.find((item) => item.code === 'REGISTERED')?.numerator ?? null],
    [t('activeDoctors'), activity.activeDoctors],
    [t('activeCounsellors'), activity.activeCounsellors],
    [t('counsellingSessions'), activity.counsellingSessions],
    [t('referrals'), activity.referrals],
    [t('reportsAwaitingReview'), activity.pendingReportReviews],
    [t('followUpsDue'), activity.followUpsDue],
  ] as const : [];

  return (
    <Page
      refreshing={refreshing}
      onRefresh={() => {
        setRefreshing(true);
        void load();
      }}
    >
      <PageHeader title={t('adminDashboard')} subtitle={t('authorisedScope')} />
      {error ? <InlineMessage>{error}</InlineMessage> : null}
      {loading && !dashboard ? <EmptyState>{t('loading')}</EmptyState> : null}
      {dashboard ? (
        <>
          <Panel title={t('adminDashboard')}>
            <View style={{ gap: 12 }}>
              {cards.map(([label, value]) => (
                <View key={label} style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 12 }}>
                  <AppText size={14} color={colors.navy}>{label}</AppText>
                  <AppText size={16} weight="bold" color={colors.navy}>
                    {value === null ? t('notAvailable') : String(value)}
                  </AppText>
                </View>
              ))}
            </View>
          </Panel>
          <Panel title={t('districtKpis')}>
            <View style={{ gap: 14 }}>
              {dashboard.kpis.map((item) => (
                <View key={item.code} style={{ gap: 4 }}>
                  <AppText size={14} weight="semiBold" color={colors.navy}>
                    {t(kpiLabels[item.code])}
                  </AppText>
                  <AppText size={14} color={colors.navy}>
                    {formatKpi(item, t('notAvailable'))}
                    {item.provisional ? ` · ${t('provisional')}` : ''}
                  </AppText>
                </View>
              ))}
            </View>
          </Panel>
          <Panel title={t('monthlyRegistrations')}>
            {dashboard.registrationsByMonth.length === 0 ? (
              <EmptyState>{t('noData')}</EmptyState>
            ) : dashboard.registrationsByMonth.slice(-6).map((row) => (
              <View key={row.month} style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 12 }}>
                <AppText size={14} color={colors.navy}>{row.month}</AppText>
                <AppText size={14} weight="semiBold" color={colors.navy}>{row.count}</AppText>
              </View>
            ))}
          </Panel>
          <Panel title={t('phcBreakdown')}>
            {dashboard.phcBreakdown.length === 0 ? (
              <EmptyState>{t('noData')}</EmptyState>
            ) : dashboard.phcBreakdown.map((row) => (
              <View key={row.phcId} style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 12 }}>
                <AppText size={14} color={colors.navy}>{row.label}</AppText>
                <AppText size={14} weight="semiBold" color={colors.navy}>{row.count}</AppText>
              </View>
            ))}
          </Panel>
          {dashboard.visitors ? (
            <Panel title={t('visitors')}>
              <AppText size={14} color={colors.navy}>
                {t('totalVisits')}: {dashboard.visitors.total}
              </AppText>
              <AppText size={14} color={colors.navy}>
                {t('uniqueVisits')}: {dashboard.visitors.unique}
              </AppText>
            </Panel>
          ) : null}
        </>
      ) : null}
      <StaffAccountControls />
    </Page>
  );
}
