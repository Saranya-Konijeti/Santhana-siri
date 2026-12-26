import { View } from 'react-native';
import type { PatientPortalResponse } from '@santhana/validation';
import {
  formatDate,
  localizedStatus,
  useLanguage,
} from '../../i18n';
import { PatientScreen } from '../../patient/PatientScreen';
import { AppText } from '../../ui/AppText';
import { EmptyState, InfoRow, Panel } from '../../ui/PatientComponents';
import { colors } from '../../ui/theme';

function AppointmentList({
  portal,
}: {
  portal: PatientPortalResponse;
}) {
  const { language, t } = useLanguage();
  const date = (value: string | null) =>
    formatDate(value, language, t('emptyStatus'));
  const upcoming = portal.appointments.filter((item) => item.upcoming);
  const previous = portal.appointments.filter((item) => !item.upcoming);

  return (
    <>
      <Panel title={t('upcomingAppointments')}>
        {upcoming.length === 0 ? (
          <EmptyState>{t('noAppointments')}</EmptyState>
        ) : (
          upcoming.map((appointment) => (
            <View key={appointment.id} style={{ gap: 5 }}>
              <InfoRow
                label={t('appointmentDate')}
                value={date(appointment.appointmentDate)}
              />
              <InfoRow
                label={t('location')}
                value={appointment.location ?? t('emptyStatus')}
              />
              <InfoRow
                label={t('programmeStatus')}
                value={localizedStatus(appointment.status, language)}
              />
              {appointment.counsellorId ? (
                <InfoRow
                  label={t('counsellor')}
                  value={appointment.counsellorId}
                />
              ) : null}
              <View style={{ height: 1, backgroundColor: colors.border }} />
            </View>
          ))
        )}
      </Panel>

      <Panel title={t('previousAppointments')}>
        {previous.length === 0 ? (
          <EmptyState>{t('noData')}</EmptyState>
        ) : (
          previous.map((appointment) => (
            <InfoRow
              key={appointment.id}
              label={date(appointment.appointmentDate)}
              value={localizedStatus(appointment.status, language)}
            />
          ))
        )}
      </Panel>

      <Panel title={t('caseProgress')}>
        {portal.counsellingHistory.length === 0 ? (
          <EmptyState>{t('noData')}</EmptyState>
        ) : (
          portal.counsellingHistory.map((session) => (
            <InfoRow
              key={session.sessionId}
              label={date(session.sessionDate)}
              value={t('counsellingHistory')}
            />
          ))
        )}
        {portal.referrals.length > 0 ? (
          <>
            <AppText size={14} weight="semiBold" color={colors.navy}>
              {t('referralStatus')}
            </AppText>
            {portal.referrals.map((referral) => (
              <InfoRow
                key={referral.referralId}
                label={date(referral.referralDate)}
                value={localizedStatus(referral.status, language)}
              />
            ))}
          </>
        ) : null}
      </Panel>
    </>
  );
}

export default function AppointmentsScreen() {
  const { t } = useLanguage();
  return (
    <PatientScreen title={t('appointments')}>
      {(portal) => <AppointmentList portal={portal} />}
    </PatientScreen>
  );
}
