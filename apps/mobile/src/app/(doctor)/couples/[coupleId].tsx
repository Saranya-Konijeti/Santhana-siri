import { useCallback, useEffect, useMemo, useState } from 'react';
import { Alert, View } from 'react-native';
import { useLocalSearchParams, router } from 'expo-router';
import type {
  CaseSummaryDraft,
  ClinicalWorkspace,
  CounsellorCareWorkflow,
  DocumentStatusUpdate,
  StaffDocument,
} from '@santhana/validation';
import {
  caseSummarySchema,
} from '@santhana/validation';
import { FormCard, FormField, ChoiceField, CheckRow } from '../../../counsellor/CounsellorUi';
import { useLanguage, formatDate, localizedCategory, localizedStatus } from '../../../i18n';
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

type Partner = 'FEMALE' | 'MALE';
type ReviewAction = 'ADD_NOTE' | 'REQUEST_MORE_INFORMATION';
type EditableSummary = {
  provisionalDiagnosis: string;
  identifiedRiskFactors: string;
  managementAdvised: string;
  referralRecommendation: string;
  referralPriority: '' | 'GREEN' | 'AMBER' | 'RED';
  treatmentRequiredDecision: 'YES' | 'NO' | 'NOT_ASKED';
  nextFollowUpDate: string;
};

const emptySummary: EditableSummary = {
  provisionalDiagnosis: '',
  identifiedRiskFactors: '',
  managementAdvised: '',
  referralRecommendation: '',
  referralPriority: '',
  treatmentRequiredDecision: 'NOT_ASKED',
  nextFollowUpDate: '',
};

export default function DoctorCaseReviewScreen() {
  const { coupleId: rawCoupleId } = useLocalSearchParams<{ coupleId: string }>();
  const coupleId = Array.isArray(rawCoupleId) ? rawCoupleId[0] : rawCoupleId;
  const { language, t } = useLanguage();
  const decisionOptions = [
    { value: 'NOT_ASKED', label: t('notAsked') },
    { value: 'YES', label: t('yes') },
    { value: 'NO', label: t('no') },
  ];
  const [clinical, setClinical] = useState<ClinicalWorkspace | null>(null);
  const [documents, setDocuments] = useState<StaffDocument[]>([]);
  const [workflow, setWorkflow] = useState<CounsellorCareWorkflow | null>(null);
  const [followUpDueDate, setFollowUpDueDate] = useState('');
  const [followUpReason, setFollowUpReason] = useState('');
  const [followUpType, setFollowUpType] = useState('CLINICAL');
  const [followUpPriority, setFollowUpPriority] = useState('ROUTINE');
  const [followUpInstructions, setFollowUpInstructions] = useState('');
  const [summary, setSummary] = useState<EditableSummary>(emptySummary);
  const [reviewNote, setReviewNote] = useState('');
  const [reviewAction, setReviewAction] = useState<ReviewAction>('ADD_NOTE');
  const [investigationNotes, setInvestigationNotes] = useState<Record<string, string>>({});
  const [releaseRecipients, setReleaseRecipients] = useState<Record<string, Partner[]>>({});
  const [documentNotes, setDocumentNotes] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!coupleId) {
      setError(t('loadFailed'));
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const [clinicalResult, documentResult, workflowResult] = await Promise.all([
        apiClient.getClinicalWorkspace(coupleId),
        apiClient.listStaffDocuments(coupleId),
        apiClient.getCounsellorCareWorkflow(coupleId),
      ]);
      setClinical(clinicalResult);
      setDocuments(documentResult);
      setWorkflow(workflowResult);
      setInvestigationNotes(Object.fromEntries(
        clinicalResult.investigations.map((item) => [item.id, item.doctorReview ?? '']),
      ));
      const saved = clinicalResult.caseSummary;
      setSummary({
        provisionalDiagnosis: saved?.provisionalDiagnosis ?? '',
        identifiedRiskFactors: saved?.identifiedRiskFactors ?? '',
        managementAdvised: saved?.managementAdvised ?? '',
        referralRecommendation: saved?.referralRecommendation ?? '',
        referralPriority: saved?.referralPriority ?? '',
        treatmentRequiredDecision: saved?.treatmentRequiredDecision ?? 'NOT_ASKED',
        nextFollowUpDate: saved?.nextFollowUpDate ?? '',
      });
      setError(null);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : t('loadFailed'));
    } finally {
      setLoading(false);
    }
  }, [coupleId, t]);

  useEffect(() => {
    void Promise.resolve().then(load);
  }, [load]);

  const investigationsByStatus = useMemo(() => {
    if (!clinical) return [];
    return clinical.investigations.map((item) => ({
      ...item,
      statusLabel: localizedStatus(item.status, language),
    }));
  }, [clinical, language]);

  async function saveReview() {
    if (!clinical || !coupleId || reviewNote.trim().length === 0) return;
    setSaving(true);
    setError(null);
    setNotice(null);
    try {
      await apiClient.addDoctorReview(coupleId, {
        expectedVersion: clinical.sectionVersions.doctorReview ?? 0,
        action: reviewAction,
        note: reviewNote,
        comparedVersionIds: [],
      });
      setReviewNote('');
      setNotice(t('caseSaved'));
      await load();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : t('requestFailed'));
    } finally {
      setSaving(false);
    }

  }

  async function saveFollowUpPlan(followUpId?: string) {
    if (!coupleId || !followUpDueDate || followUpReason.trim().length < 2) return;
    setSaving(true);
    setError(null);
    setNotice(null);
    try {
      await apiClient.request(
        `/couples/${encodeURIComponent(coupleId)}/care/follow-ups${followUpId ? `/${encodeURIComponent(followUpId)}` : ''}`,
        {
          method: followUpId ? 'PUT' : 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({
            dueDate: followUpDueDate,
            reason: followUpReason,
            type: followUpType,
            priority: followUpPriority,
            instructions: followUpInstructions || null,
          }),
        },
      );
      setFollowUpDueDate('');
      setFollowUpReason('');
      setFollowUpInstructions('');
      setWorkflow(await apiClient.getCounsellorCareWorkflow(coupleId));
      setNotice(t('saved'));
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : t('requestFailed'));
    } finally {
      setSaving(false);
    }
  }

  async function cancelFollowUp(followUpId: string) {
    if (!coupleId) return;
    setSaving(true);
    setError(null);
    try {
      await apiClient.request(
        `/couples/${encodeURIComponent(coupleId)}/care/follow-ups/${encodeURIComponent(followUpId)}/cancel`,
        { method: 'PUT' },
      );
      setWorkflow(await apiClient.getCounsellorCareWorkflow(coupleId));
      setNotice(t('saved'));
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : t('requestFailed'));
    } finally {
      setSaving(false);
    }
  }

  async function confirmSignOff() {
    if (!clinical || !coupleId) return;
    let parsedSummary: CaseSummaryDraft;
    try {
      parsedSummary = caseSummarySchema.parse({
        ...summary,
        referralPriority: summary.referralPriority || null,
        nextFollowUpDate: summary.nextFollowUpDate || null,
      });
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : t('requestFailed'));
      return;
    }
    setSaving(true);
    setError(null);
    setNotice(null);
    try {
      await apiClient.signOffCaseSummary(coupleId, {
        section: 'caseSummary',
        expectedVersion: clinical.sectionVersions.caseSummary ?? 0,
        data: parsedSummary,
      });
      setNotice(t('signOffComplete'));
      await load();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : t('requestFailed'));
    } finally {
      setSaving(false);
    }
  }

  async function reviewInvestigation(
    investigationId: string,
    note: string,
  ) {
    if (!clinical || !coupleId || !note.trim()) return;
    setSaving(true);
    setError(null);
    setNotice(null);
    try {
      await apiClient.reviewInvestigation(coupleId, {
        expectedVersion: clinical.sectionVersions.investigationReview ?? 0,
        investigationId,
        doctorReview: note,
      });
      setNotice(t('caseSaved'));
      await load();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : t('requestFailed'));
    } finally {
      setSaving(false);
    }
  }

  function signOff() {
    Alert.alert(t('summarySignOff'), t('confirmSignOff'), [
      { text: t('continueEditing'), style: 'cancel' },
      { text: t('signOff'), onPress: () => void confirmSignOff() },
    ]);
  }

  function recipientsFor(document: StaffDocument): Partner[] {
    return releaseRecipients[document.id] ??
      (document.partnerSex ? [document.partnerSex] : ['FEMALE', 'MALE']);
  }

  function toggleRecipient(document: StaffDocument, partner: Partner) {
    if (document.partnerSex === null) return;
    setReleaseRecipients((current) => {
      const recipients = recipientsFor(document);
      const next = recipients.includes(partner)
        ? recipients.filter((item) => item !== partner)
        : [...recipients, partner];
      if (document.partnerSex && !next.includes(document.partnerSex)) {
        next.push(document.partnerSex);
      }
      return { ...current, [document.id]: next };
    });
  }

  async function changeDocumentStatus(
    document: StaffDocument,
    status: DocumentStatusUpdate['status'],
  ) {
    if (status === 'RELEASED_TO_PATIENT' && recipientsFor(document).length === 0) {
      setError(t('selectReleaseRecipient'));
      return;
    }
    setSaving(true);
    setError(null);
    setNotice(null);
    try {
      const update: DocumentStatusUpdate = {
        status,
        notes: documentNotes[document.id] ?? '',
        releasedPartnerSexes: status === 'RELEASED_TO_PATIENT'
          ? recipientsFor(document)
          : [],
      };
      await apiClient.updateDocumentStatus(document.id, update);
      setNotice(t('documentUpdated'));
      await load();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : t('requestFailed'));
    } finally {
      setSaving(false);
    }
  }

  const priorityOptions = [
    { value: '', label: t('notAvailable') },
    { value: 'GREEN', label: t('greenPriority') },
    { value: 'AMBER', label: t('amberPriority') },
    { value: 'RED', label: t('redPriority') },
  ];

  return (
    <Page>
      <PageHeader title={t('caseReview')} subtitle={coupleId} />
      <ActionButton label={t('reviewQueue')} secondary onPress={() => router.back()} />
      {error ? <InlineMessage>{error}</InlineMessage> : null}
      {notice ? <InlineMessage tone="success">{notice}</InlineMessage> : null}
      {loading ? <EmptyState>{t('loading')}</EmptyState> : null}
      {clinical ? (
        <>
          <Panel title={t('clinicalSummary')}>
            <AppText size={14} color={colors.navy}>
              {clinical.caseSummary?.provisionalDiagnosis || t('notAvailable')}
            </AppText>
            <AppText size={13} color={colors.muted}>
              {t('caseVersions')}: {clinical.versions.length}
            </AppText>
            {clinical.caseSummary?.signedAt ? (
              <AppText size={13} color={colors.success}>
                {t('signed')}: {clinical.caseSummary.medicalOfficerName ?? t('notAvailable')}
              </AppText>
            ) : (
              <AppText size={13} color={colors.muted}>{t('notSigned')}</AppText>
            )}
          </Panel>

          <Panel title={t('followUpPlan')}>
            <FormField label={t('appointmentDate')} value={followUpDueDate} placeholder="YYYY-MM-DD" onChangeText={setFollowUpDueDate} />
            <FormField label={t('followUpReason')} value={followUpReason} onChangeText={setFollowUpReason} />
            <ChoiceField
              label={t('followUpType')}
              value={followUpType}
              options={[
                { value: 'CLINICAL', label: t('clinical') },
                { value: 'COUNSELLING', label: t('counselling') },
                { value: 'INVESTIGATION', label: t('investigations') },
                { value: 'REFERRAL', label: t('referrals') },
              ]}
              onChange={setFollowUpType}
            />
            <ChoiceField
              label={t('followUpPriority')}
              value={followUpPriority}
              options={[
                { value: 'ROUTINE', label: t('routine') },
                { value: 'SOON', label: t('soon') },
                { value: 'URGENT', label: t('urgent') },
              ]}
              onChange={setFollowUpPriority}
            />
            <FormField label={t('instructions')} value={followUpInstructions} onChangeText={setFollowUpInstructions} multiline />
            <ActionButton label={t('saveFollowUp')} disabled={saving} onPress={() => void saveFollowUpPlan()} />
            {workflow?.followUps.length ? (
              <View style={{ gap: 9 }}>
                <AppText size={15} weight="semiBold" color={colors.navy}>{t('followUpHistory')}</AppText>
                {workflow.followUps.map((item) => (
                  <View key={item.id} style={{ gap: 5, borderTopWidth: 1, borderTopColor: colors.border, paddingTop: 9 }}>
                    <AppText size={14} weight="semiBold" color={colors.navy}>
                      {formatDate(item.dueDate, language, t('notAvailable'))} · {item.type} · {item.priority}
                    </AppText>
                    <AppText size={13} color={colors.muted}>{item.reason ?? t('notAvailable')} · {localizedStatus(item.status, language)}</AppText>
                    {item.instructions ? <AppText size={13} color={colors.navy}>{item.instructions}</AppText> : null}
                    {item.status !== 'COMPLETED' && item.status !== 'CANCELLED' ? (
                      <ActionButton label={t('cancelFollowUp')} secondary disabled={saving} onPress={() => void cancelFollowUp(item.id)} />
                    ) : null}
                  </View>
                ))}
              </View>
            ) : null}
          </Panel>

          <Panel title={t('examination')}>
            {clinical.examinations.length === 0 ? <EmptyState>{t('noData')}</EmptyState> : null}
            {clinical.examinations.map((item) => (
              <AppText key={item.partnerSex} size={14} color={colors.navy}>
                {item.partnerSex === 'FEMALE' ? t('femalePartner') : t('malePartner')}
                {' · '}
                {t('bmi')}
                {': '}
                {item.bmi === null ? t('notAvailable') : String(item.bmi)}
              </AppText>
            ))}
          </Panel>

          <Panel title={t('investigations')}>
            {investigationsByStatus.length === 0 ? <EmptyState>{t('noData')}</EmptyState> : null}
            {investigationsByStatus.map((item) => (
              <View key={item.id} style={{ gap: 4 }}>
                <AppText size={14} weight="semiBold" color={colors.navy}>{item.testName}</AppText>
                <AppText size={13} color={colors.muted}>
                  {item.partnerSex === 'FEMALE' ? t('femalePartner') : t('malePartner')}
                  {' · '}
                  {item.statusLabel}
                </AppText>
                {item.doctorReview ? (
                  <AppText size={13} color={colors.text}>{item.doctorReview}</AppText>
                ) : null}
                <FormField
                  label={t('reviewNote')}
                  value={investigationNotes[item.id] ?? ''}
                  onChangeText={(value) => setInvestigationNotes((current) => ({
                    ...current,
                    [item.id]: value,
                  }))}
                  multiline
                />
                <ActionButton
                  label={t('reviewInvestigation')}
                  secondary
                  disabled={saving || !(investigationNotes[item.id] ?? '').trim()}
                  onPress={() => void reviewInvestigation(item.id, investigationNotes[item.id] ?? '')}
                />
              </View>
            ))}
          </Panel>

          <FormCard title={t('addReviewNote')}>
            <ChoiceField
              label={t('addReviewNote')}
              value={reviewAction}
              options={[
                { value: 'ADD_NOTE', label: t('addReviewNote') },
                { value: 'REQUEST_MORE_INFORMATION', label: t('requestInformation') },
              ]}
              onChange={(value) => setReviewAction(value as ReviewAction)}
            />
            <FormField label={t('reviewNote')} value={reviewNote} onChangeText={setReviewNote} multiline />
            <ActionButton
              label={saving ? t('loading') : t('submitReview')}
              disabled={saving || reviewNote.trim().length === 0}
              onPress={() => void saveReview()}
            />
          </FormCard>

          <FormCard title={t('summarySignOff')}>
            <AppText size={13} color={colors.muted}>{t('caseReview')}</AppText>
            <FormField
              label={t('provisionalDiagnosis')}
              value={summary.provisionalDiagnosis}
              onChangeText={(value) => setSummary((current) => ({ ...current, provisionalDiagnosis: value }))}
              multiline
            />
            <FormField
              label={t('identifiedRiskFactors')}
              value={summary.identifiedRiskFactors}
              onChangeText={(value) => setSummary((current) => ({ ...current, identifiedRiskFactors: value }))}
              multiline
            />
            <FormField
              label={t('managementAdvised')}
              value={summary.managementAdvised}
              onChangeText={(value) => setSummary((current) => ({ ...current, managementAdvised: value }))}
              multiline
            />
            <FormField
              label={t('referralRecommendation')}
              value={summary.referralRecommendation}
              onChangeText={(value) => setSummary((current) => ({ ...current, referralRecommendation: value }))}
              multiline
            />
            <ChoiceField
              label={t('referralPriority')}
              value={summary.referralPriority}
              options={priorityOptions}
              onChange={(value) => setSummary((current) => ({
                ...current,
                referralPriority: value as EditableSummary['referralPriority'],
              }))}
            />
            <ChoiceField
              label={t('treatmentRequired')}
              value={summary.treatmentRequiredDecision}
              options={decisionOptions}
              onChange={(value) => setSummary((current) => ({
                ...current,
                treatmentRequiredDecision: value as EditableSummary['treatmentRequiredDecision'],
              }))}
            />
            <FormField
              label={t('nextFollowUpDate')}
              value={summary.nextFollowUpDate}
              onChangeText={(value) => setSummary((current) => ({ ...current, nextFollowUpDate: value }))}
              placeholder="YYYY-MM-DD"
            />
            <ActionButton
              label={saving ? t('loading') : t('signOff')}
              disabled={saving}
              onPress={signOff}
            />
          </FormCard>

          <Panel title={t('documents')}>
            <AppText size={13} color={colors.muted}>{t('privateUntilReleased')}</AppText>
            {documents.length === 0 ? <EmptyState>{t('noDocuments')}</EmptyState> : null}
            {documents.map((document) => (
              <View key={document.id} style={{ gap: 8 }}>
                <AppText size={15} weight="semiBold" color={colors.navy}>
                  {document.documentName}
                </AppText>
                <AppText size={13} color={colors.muted}>
                  {localizedCategory(document.category, language)}
                  {' · '}
                  {localizedStatus(document.status, language)}
                </AppText>
                <FormField
                  label={t('reviewNote')}
                  value={documentNotes[document.id] ?? ''}
                  onChangeText={(value) => setDocumentNotes((current) => ({
                    ...current,
                    [document.id]: value,
                  }))}
                  multiline
                />
                {document.status === 'UPLOADED' ? (
                  <ActionButton
                    label={t('submitForReview')}
                    onPress={() => void changeDocumentStatus(document, 'PENDING_REVIEW')}
                    disabled={saving}
                  />
                ) : null}
                {document.status === 'PENDING_REVIEW' ? (
                  <>
                    <ActionButton
                      label={t('approveForRelease')}
                      onPress={() => void changeDocumentStatus(document, 'APPROVED_FOR_RELEASE')}
                      disabled={saving}
                    />
                    <ActionButton
                      label={t('rejectReport')}
                      secondary
                      onPress={() => void changeDocumentStatus(document, 'REJECTED')}
                      disabled={saving}
                    />
                  </>
                ) : null}
                {document.status === 'APPROVED_FOR_RELEASE' ? (
                  <>
                    {document.partnerSex === null ? (
                      <AppText size={13} color={colors.muted}>
                        {t('sharedReportBothPartners')}
                      </AppText>
                    ) : (
                      <>
                        <CheckRow
                          label={t('femalePartner')}
                          checked={recipientsFor(document).includes('FEMALE')}
                          onToggle={() => toggleRecipient(document, 'FEMALE')}
                        />
                        <CheckRow
                          label={t('malePartner')}
                          checked={recipientsFor(document).includes('MALE')}
                          onToggle={() => toggleRecipient(document, 'MALE')}
                        />
                      </>
                    )}
                    <ActionButton
                      label={t('releaseToPartners')}
                      onPress={() => void changeDocumentStatus(document, 'RELEASED_TO_PATIENT')}
                      disabled={saving}
                    />
                  </>
                ) : null}
                {document.status === 'RELEASED_TO_PATIENT' ? (
                  <ActionButton
                    label={t('revokeRelease')}
                    secondary
                    onPress={() => void changeDocumentStatus(document, 'APPROVED_FOR_RELEASE')}
                    disabled={saving}
                  />
                ) : null}
              </View>
            ))}
          </Panel>
        </>
      ) : null}
    </Page>
  );
}
