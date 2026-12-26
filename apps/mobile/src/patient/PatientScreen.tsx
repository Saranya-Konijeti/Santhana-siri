import type { ReactNode } from 'react';
import { ActivityIndicator } from 'react-native';
import type { PatientPortalResponse } from '@santhana/validation';
import { useLanguage } from '../i18n';
import { usePatientPortal } from './PatientPortalProvider';
import { ActionButton, EmptyState, InlineMessage, Page, PageHeader } from '../ui/PatientComponents';
import { AppText } from '../ui/AppText';
import { colors } from '../ui/theme';

export function PatientScreen({
  title,
  children,
}: {
  title: string;
  children(portal: PatientPortalResponse): ReactNode;
}) {
  const { t } = useLanguage();
  const { portal, loading, error, refresh } = usePatientPortal();

  return (
    <Page
      refreshing={loading}
      onRefresh={() => {
        void refresh();
      }}
    >
      <PageHeader title={title} subtitle={t('privateInfo')} />
      {error ? <InlineMessage>{t(error)}</InlineMessage> : null}
      {loading && !portal ? (
        <EmptyState>
          <ActivityIndicator color={colors.teal} />
          <AppText size={14} color={colors.muted}>{t('loading')}</AppText>
        </EmptyState>
      ) : null}
      {!loading && !portal ? (
        <ActionButton label={t('retry')} onPress={() => void refresh()} />
      ) : null}
      {portal ? children(portal) : null}
    </Page>
  );
}
