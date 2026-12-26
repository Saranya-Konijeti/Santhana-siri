import { useCallback, useEffect, useMemo, useState } from 'react';
import { router } from 'expo-router';
import { View } from 'react-native';
import type { CounsellorCouple } from '@santhana/validation';
import { apiClient } from '../../../services/api';
import { useLanguage, localizedStatus } from '../../../i18n';
import { FormField } from '../../../counsellor/CounsellorUi';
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

export default function AssignedCouplesScreen() {
  const { language, t } = useLanguage();
  const [couples, setCouples] = useState<CounsellorCouple[]>([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      setCouples(await apiClient.getMyCouples());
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

  const filtered = useMemo(() => {
    const query = search.trim().toLocaleLowerCase();
    if (!query) return couples;
    return couples.filter((couple) => [
      couple.coupleId,
      couple.registration?.femaleName,
      couple.registration?.maleName,
      couple.phc.name,
      couple.village.name,
    ].some((value) => value?.toLocaleLowerCase().includes(query)));
  }, [couples, search]);

  const refresh = () => {
    setRefreshing(true);
    void load();
  };

  return (
    <Page refreshing={refreshing} onRefresh={refresh}>
      <PageHeader title={t('assignedCouples')} />
      <FormField label={t('search')} value={search} onChangeText={setSearch} />
      {error ? <InlineMessage>{error}</InlineMessage> : null}
      <Panel>
        {loading ? <EmptyState>{t('loading')}</EmptyState> : null}
        {!loading && filtered.length === 0 ? <EmptyState>{t('noCouples')}</EmptyState> : null}
        {filtered.map((couple) => (
          <View key={couple.id} style={{ gap: 5, borderBottomWidth: 1, borderBottomColor: colors.border, paddingBottom: 12 }}>
            <AppText size={16} weight="semiBold" color={colors.navy}>
              {couple.registration?.femaleName} &amp; {couple.registration?.maleName}
            </AppText>
            <AppText size={14} color={colors.muted}>
              {couple.coupleId} · {couple.village.name}, {couple.phc.name}
            </AppText>
            <AppText size={13} color={colors.teal}>
              {localizedStatus(couple.status, language)}
            </AppText>
            <ActionButton
              label={t('caseSheet')}
              onPress={() => router.push({
                pathname: '/(counsellor)/couples/[coupleId]',
                params: { coupleId: couple.id },
              })}
            />
          </View>
        ))}
      </Panel>
    </Page>
  );
}
