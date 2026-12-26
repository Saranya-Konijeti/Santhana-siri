import { useCallback, useEffect, useState } from 'react';
import { router } from 'expo-router';
import { View } from 'react-native';
import type { DoctorReviewQueueItem } from '@santhana/validation';
import { useLanguage, formatDate } from '../../../i18n';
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
import { colors } from '../../../ui/theme';

export default function DoctorReviewQueueScreen() {
  const { language, t } = useLanguage();
  const [cases, setCases] = useState<DoctorReviewQueueItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      setCases(await apiClient.getDoctorReviewQueue());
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
      <PageHeader title={t('reviewQueue')} subtitle={t('authorisedScope')} />
      {error ? <InlineMessage>{error}</InlineMessage> : null}
      {loading ? <EmptyState>{t('loading')}</EmptyState> : null}
      {!loading && cases.length === 0 ? <EmptyState>{t('noReviewCases')}</EmptyState> : null}
      {cases.map((item) => (
        <Panel key={item.id}>
          <View style={{ gap: 7 }}>
            <AppText size={17} weight="semiBold" color={colors.navy}>{item.coupleId}</AppText>
            <AppText size={14} color={colors.muted}>{item.phc.code} · {item.phc.name}</AppText>
            <AppText size={13} color={colors.navy}>
              {item.caseSummary?.signedAt ? t('signedSummary') : t('pendingSummary')}
            </AppText>
            <AppText size={12} color={colors.muted}>
              {t('updatedAt')}: {formatDate(item.updatedAt, language, t('notAvailable'))}
            </AppText>
            <ActionButton
              label={t('openCase')}
              onPress={() => router.push({
                pathname: '/(doctor)/couples/[coupleId]',
                params: { coupleId: item.id },
              })}
            />
          </View>
        </Panel>
      ))}
    </Page>
  );
}
