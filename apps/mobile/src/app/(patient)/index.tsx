import { router } from 'expo-router';
import { View } from 'react-native';
import { PatientScreen } from '../../patient/PatientScreen';
import type { PatientPortalResponse } from '@santhana/validation';
import { useLanguage, formatDate, localizedStatus } from '../../i18n';
import { ActionButton, EmptyState, InfoRow, Panel } from '../../ui/PatientComponents';
import { AppText } from '../../ui/AppText';
import { colors } from '../../ui/theme';

function DashboardContent({ portal }: { portal: PatientPortalResponse }) {
  const { language, t } = useLanguage();
  const upcoming = portal.appointments.filter((appointment) => appointment.upcoming);
  const date = (value: string | null) =>
    formatDate(value, language, t('emptyStatus'));

  return (
    <>
      <Panel>
        <AppText size={14} weight="semiBold" color={colors.teal}>{t('welcome')}</AppText>
        <AppText size={24} weight="bold" color={colors.navy}>
          {portal.profile.name}
        </AppText>
        <AppText size={14} color={colors.muted}>{t('privateInfo')}</AppText>
        <View style={{ gap: 12, marginTop: 4 }}>
          <InfoRow label={t('coupleId')} value={portal.registration.coupleId} />
          <InfoRow
            label={t('programmeStatus')}
            value={localizedStatus(portal.recordsSummary.programmeStatus, language)}
          />
          <InfoRow
            label={t('nextFollowUp')}
            value={date(portal.recordsSummary.nextFollowUpDate)}
          />
        </View>
      </Panel>

      <Panel title={t('upcomingAppointments')}>
        {upcoming.length === 0 ? (
          <EmptyState>{t('noAppointments')}</EmptyState>
        ) : (
          upcoming.slice(0, 3).map((appointment) => (
            <View key={appointment.id} style={{ gap: 4 }}>
              <InfoRow
                label={t('appointmentDate')}
                value={date(appointment.appointmentDate)}
              />
              <AppText size={14} color={colors.muted}>
                {appointment.location ?? t('emptyStatus')}
              </AppText>
            </View>
          ))
        )}
      </Panel>

      <Panel title={t('releasedReports')}>
        {portal.reports.length === 0 ? (
          <EmptyState>{t('noReports')}</EmptyState>
        ) : (
          <AppText size={15} color={colors.muted}>
            {portal.reports[0]?.documentName}
          </AppText>
        )}
        <ActionButton
          label={t('reports')}
          secondary
          onPress={() => router.push('/(patient)/reports')}
        />
      </Panel>
    </>
  );
}

export default function PatientDashboardScreen() {
  const { t } = useLanguage();
  return (
    <PatientScreen title={t('dashboard')}>
      {(portal) => <DashboardContent portal={portal} />}
    </PatientScreen>
  );
}
