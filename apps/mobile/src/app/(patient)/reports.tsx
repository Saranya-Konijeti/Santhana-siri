import { useState } from 'react';
import { Switch, View } from 'react-native';
import { AppText } from '../../ui/AppText';
import {
  ActionButton,
  EmptyState,
  InfoRow,
  InlineMessage,
  Panel,
} from '../../ui/PatientComponents';
import { PatientScreen } from '../../patient/PatientScreen';
import { usePatientPortal } from '../../patient/PatientPortalProvider';
import { useLanguage, formatDate, localizedCategory } from '../../i18n';
import type { MessageKey } from '../../i18n';
import { errorMessageKey } from '../../services/errors';
import { apiClient } from '../../services/api';
import { openOrSaveReport } from '../../services/report-files';
import { colors } from '../../ui/theme';

function ReportsContent() {
  const { portal, refresh } = usePatientPortal();
  const { language, t } = useLanguage();
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState<MessageKey | null>(null);
  const [notice, setNotice] = useState<MessageKey | null>(null);
  if (!portal) return null;

  async function openReport(reportId: string) {
    setBusyId(reportId);
    setError(null);
    setNotice(null);
    try {
      await openOrSaveReport(reportId, t('brand'));
    } catch {
      setError('reportFailed');
    } finally {
      setBusyId(null);
    }
  }

  async function setSharing(reportId: string, enabled: boolean) {
    setBusyId(reportId);
    setError(null);
    setNotice(null);
    try {
      await apiClient.updateReportSharingConsent(reportId, enabled, language);
      setNotice('sharingSaved');
      await refresh();
    } catch (caught) {
      setError(errorMessageKey(caught, 'requestFailed'));
    } finally {
      setBusyId(null);
    }
  }

  return (
    <>
      {error ? <InlineMessage>{t(error)}</InlineMessage> : null}
      {notice ? <InlineMessage tone="success">{t(notice)}</InlineMessage> : null}
      {portal.reports.length === 0 ? (
        <Panel><EmptyState>{t('noReports')}</EmptyState></Panel>
      ) : (
        portal.reports.map((report) => (
          <Panel key={report.id} title={report.documentName}>
            <InfoRow
              label={t('category')}
              value={localizedCategory(report.category, language)}
            />
            <InfoRow
              label={t('uploaded')}
              value={formatDate(report.uploadedAt, language, t('emptyStatus'))}
            />
            <InfoRow
              label={t('released')}
              value={formatDate(report.releasedAt, language, t('emptyStatus'))}
            />
            <ActionButton
              label={busyId === report.id ? t('openingReport') : t('viewOrSave')}
              onPress={() => void openReport(report.id)}
              disabled={busyId !== null}
            />
            {report.allowPartnerSharing ? (
              <View style={styles.sharingRow}>
                <AppText size={14} color={colors.text} style={styles.sharingLabel}>
                  {t('allowPartner')}
                </AppText>
                <Switch
                  accessibilityLabel={t('allowPartner')}
                  accessibilityRole="switch"
                  accessibilityState={{ checked: report.partnerSharingEnabled }}
                  disabled={busyId !== null}
                  onValueChange={(enabled) => void setSharing(report.id, enabled)}
                  value={report.partnerSharingEnabled}
                  trackColor={{ false: colors.border, true: colors.teal }}
                  thumbColor={colors.white}
                />
              </View>
            ) : null}
          </Panel>
        ))
      )}
    </>
  );
}

export default function ReportsScreen() {
  const { t } = useLanguage();
  return (
    <PatientScreen title={t('reports')}>
      {() => <ReportsContent />}
    </PatientScreen>
  );
}

const styles = {
  sharingRow: {
    minHeight: 52,
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    justifyContent: 'space-between' as const,
    gap: 12,
  },
  sharingLabel: { flex: 1 },
};
