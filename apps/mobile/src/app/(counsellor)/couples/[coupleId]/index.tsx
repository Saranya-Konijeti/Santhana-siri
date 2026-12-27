import { useEffect, useState } from 'react';
import { router, useLocalSearchParams } from 'expo-router';
import type { CounsellorCouple } from '@santhana/validation';
import { apiClient } from '../../../../services/api';
import { useLanguage, localizedStatus } from '../../../../i18n';
import {
  ActionButton,
  InlineMessage,
  InfoRow,
  Page,
  PageHeader,
  Panel,
} from '../../../../ui/PatientComponents';

export default function CoupleOverviewScreen() {
  const { coupleId } = useLocalSearchParams<{ coupleId: string }>();
  const { language, t } = useLanguage();
  const [couple, setCouple] = useState<CounsellorCouple | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    void apiClient.getMyCouples().then((couples) => {
      if (active) setCouple(couples.find((item) => item.id === coupleId) ?? null);
    }).catch((cause: unknown) => {
      if (active) setError(cause instanceof Error ? cause.message : t('loadFailed'));
    }).finally(() => {
      if (active) setLoading(false);
    });
    return () => { active = false; };
  }, [coupleId, t]);

  return (
    <Page>
      <PageHeader title={t('caseSheet')} subtitle={couple?.coupleId ?? coupleId} />
      {error ? <InlineMessage>{error}</InlineMessage> : null}
      {loading ? <InlineMessage tone="info">{t('loading')}</InlineMessage> : null}
      {!loading && !couple && !error ? (
        <InlineMessage>{t('coupleNotFound')}</InlineMessage>
      ) : null}
      {couple ? (
        <>
          <Panel title={t('assignedCouples')}>
            <InfoRow label={t('femaleName')} value={`${couple.registration?.femaleName ?? t('emptyStatus')} (${couple.registration?.femaleAge ?? '—'})`} />
            <InfoRow label={t('maleName')} value={`${couple.registration?.maleName ?? t('emptyStatus')} (${couple.registration?.maleAge ?? '—'})`} />
            <InfoRow label={t('contactNumber')} value={couple.registration?.contactNumber ?? t('emptyStatus')} />
            <InfoRow label={t('phc')} value={couple.phc.name} />
            <InfoRow label={t('selectVillage')} value={couple.village.name} />
            <InfoRow label={t('programmeStatus')} value={localizedStatus(couple.status, language)} />
          </Panel>
          <Panel title={t('caseSheet')}>
            <ActionButton
              label={t('clinicalAssessment')}
              onPress={() => router.push({
                pathname: '/(counsellor)/couples/[coupleId]/clinical',
                params: { coupleId },
              })}
            />
            <ActionButton
              label={t('caseSheet')}
              secondary
              onPress={() => router.push({
                pathname: '/(counsellor)/couples/[coupleId]/history',
                params: { coupleId },
              })}
            />
            <ActionButton
              label={t('counselling')}
              secondary
              onPress={() => router.push({
                pathname: '/(counsellor)/couples/[coupleId]/care',
                params: { coupleId },
              })}
            />
            <ActionButton
              label={t('documents')}
              secondary
              onPress={() => router.push({
                pathname: '/(counsellor)/couples/[coupleId]/documents',
                params: { coupleId },
              })}
            />
          </Panel>
        </>
      ) : null}
    </Page>
  );
}
