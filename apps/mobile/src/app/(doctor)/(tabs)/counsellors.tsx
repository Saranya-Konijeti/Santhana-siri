import { Page, PageHeader } from '../../../ui/PatientComponents';
import { CounsellorMonitoringPanel } from '../../../staff/StaffPanels';
import { DoctorCounsellorManagement } from '../../../staff/DoctorCounsellorManagement';
import { useLanguage } from '../../../i18n';

export default function DoctorCounsellorsScreen() {
  const { t } = useLanguage();
  return (
    <Page>
      <PageHeader title={t('counsellorMonitoring')} subtitle={t('authorisedScope')} />
      <CounsellorMonitoringPanel />
      <DoctorCounsellorManagement />
    </Page>
  );
}
