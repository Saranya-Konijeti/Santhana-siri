import { useCallback, useEffect, useState } from 'react';
import { router } from 'expo-router';
import { View } from 'react-native';
import type { CounsellorCouple } from '@santhana/validation';
import { apiClient } from '../../../services/api';
import { useLanguage, localizedStatus } from '../../../i18n';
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
import { StaffAccountControls } from '../../../staff/StaffPanels';

export default function CounsellorDashboardScreen() {
  const { language, t } = useLanguage();
  const [couples, setCouples] = useState<CounsellorCouple[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      const result = await apiClient.getMyCouples();
      setCouples(result);
      setError(null);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : t('loadFailed'));
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [t]);

  useEffect(() => {
    let active = true;
    apiClient.getMyCouples().then((result) => {
      if (active) {
        setCouples(result);
        setError(null);
      }
    }).catch((cause: unknown) => {
      if (active) setError(cause instanceof Error ? cause.message : t('loadFailed'));
    }).finally(() => {
      if (active) setLoading(false);
    });
    return () => { active = false; };
  }, [t]);

  const refresh = () => {
    setRefreshing(true);
    void load();
  };

  return (
    <Page refreshing={refreshing} onRefresh={refresh}>
      <PageHeader title={t('counsellorHome')} subtitle={t('privateInfo')} />
      <StaffAccountControls />
      {error ? <InlineMessage>{error}</InlineMessage> : null}
      <Panel title={t('assignedCouples')}>
        <View style={{ gap: 4 }}>
          <AppText size={32} weight="bold" color={colors.navy}>
            {loading ? '…' : couples.length}
          </AppText>
          <AppText size={14} color={colors.muted}>{t('assignedCouples')}</AppText>
        </View>
        {loading ? (
          <EmptyState>{t('loading')}</EmptyState>
        ) : couples.length === 0 ? (
          <EmptyState>{t('noCouples')}</EmptyState>
        ) : (
          couples.slice(0, 5).map((couple) => (
            <View key={couple.id} style={{ gap: 4 }}>
              <AppText size={15} weight="semiBold" color={colors.navy}>
                {couple.registration?.femaleName} &amp; {couple.registration?.maleName}
              </AppText>
              <AppText size={13} color={colors.muted}>
                {couple.coupleId} · {couple.phc.name} · {localizedStatus(couple.status, language)}
              </AppText>
              <ActionButton
                label={t('caseSheet')}
                secondary
                onPress={() => router.push({
                  pathname: '/(counsellor)/couples/[coupleId]',
                  params: { coupleId: couple.id },
                })}
              />
            </View>
          ))
        )}
        <ActionButton
          label={t('assignedCouples')}
          onPress={() => router.push('/(counsellor)/(tabs)/couples')}
        />
        <ActionButton
          label={t('registerCouple')}
          secondary
          onPress={() => router.push('/(counsellor)/(tabs)/register')}
        />
      </Panel>
    </Page>
  );
}
