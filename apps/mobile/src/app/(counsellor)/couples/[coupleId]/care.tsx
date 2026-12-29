import { useCallback, useEffect, useState } from 'react';
import { useLocalSearchParams } from 'expo-router';
import { View } from 'react-native';
import type {
  CounsellingCategory,
  CounsellingSessionDraft,
  CounsellorCareWorkflow,
  CounsellingTopicCode,
  FollowUpVisitDraft,
  ReferralDraft,
} from '@santhana/validation';
import { counsellingTopicsByCategory } from '@santhana/validation';
import { FormField, ChoiceField, CheckRow } from '../../../../counsellor/CounsellorUi';
import { apiClient } from '../../../../services/api';
import { useLanguage, formatDate, localizedStatus } from '../../../../i18n';
import {
  ActionButton,
  EmptyState,
  InlineMessage,
  Page,
  PageHeader,
  Panel,
} from '../../../../ui/PatientComponents';
import { AppText } from '../../../../ui/AppText';
import { colors } from '../../../../ui/theme';

const today = () => {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
};

const initialSession = (): CounsellingSessionDraft => ({
  sessionDate: today(),
  category: 'INFERTILITY',
  mode: 'IN_PERSON',
  participants: null,
  consentRecordedBeforeStart: true,
  topics: [],
  topicsFreeText: null,
  assessmentNotes: null,
  counsellingProvided: null,
  recommendations: null,
  summaryForCouple: null,
  referralRequired: 'NOT_ASKED',
  followUpRequired: 'NOT_ASKED',
  nextAppointmentDate: null,
});

const initialFollowUp = (): FollowUpVisitDraft => ({
  followUpId: null,
  visitDate: today(),
  coupleAttended: 'NOT_ASKED',
  investigationsCompleted: 'NOT_ASKED',
  specialistConsultation: 'NOT_ASKED',
  treatmentInitiated: 'NOT_ASKED',
  treatmentInitiationDate: null,
  treatmentTypeText: null,
  treatmentFacility: null,
  pregnancyAchieved: 'NOT_ASKED',
  pregnancyAchievedDate: null,
  pregnancyConfirmation: null,
  pregnancyOutcome: null,
  furtherReferralRequired: 'NOT_ASKED',
});

const initialReferral = (): ReferralDraft => ({
  referralDate: today(),
  referredTo: null,
  specialistType: 'GYNAECOLOGIST',
  hospitalInstitution: '',
  reason: '',
  priority: 'GREEN',
  investigationsAttached: [],
  appointmentDate: null,
});

export default function CounsellingCareScreen() {
  const { coupleId } = useLocalSearchParams<{ coupleId: string }>();
  const { language, t } = useLanguage();
  const [workflow, setWorkflow] = useState<CounsellorCareWorkflow | null>(null);
  const [session, setSession] = useState<CounsellingSessionDraft>(initialSession);
  const [visit, setVisit] = useState<FollowUpVisitDraft>(initialFollowUp);
  const [referral, setReferral] = useState<ReferralDraft>(initialReferral);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [sessionConsent, setSessionConsent] = useState(false);
  const [selectedSessionId, setSelectedSessionId] = useState<string | null>(null);
  const [appointmentDate, setAppointmentDate] = useState('');
  const [appointmentPurpose, setAppointmentPurpose] = useState('');
  const [appointmentLocation, setAppointmentLocation] = useState('');
  const [appointmentStatus, setAppointmentStatus] = useState<Record<string, string>>({});

  const load = useCallback(async () => {
    setLoading(true);
    try {
      setWorkflow(await apiClient.getCounsellorCareWorkflow(coupleId));
      setError(null);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : t('loadFailed'));
    } finally {
      setLoading(false);
    }
  }, [coupleId, t]);
  useEffect(() => {
    let active = true;
    apiClient.getCounsellorCareWorkflow(coupleId).then((result) => {
      if (active) {
        setWorkflow(result);
        setError(null);
      }
    }).catch((cause: unknown) => {
      if (active) setError(cause instanceof Error ? cause.message : t('loadFailed'));
    }).finally(() => {
      if (active) setLoading(false);
    });
    return () => { active = false; };
  }, [coupleId, t]);

  const setSessionField = <K extends keyof CounsellingSessionDraft>(
    key: K,
    value: CounsellingSessionDraft[K],
  ) => setSession((current) => ({ ...current, [key]: value }));
  const setVisitField = <K extends keyof FollowUpVisitDraft>(
    key: K,
    value: FollowUpVisitDraft[K],
  ) => setVisit((current) => ({ ...current, [key]: value }));
  const setReferralField = <K extends keyof ReferralDraft>(
    key: K,
    value: ReferralDraft[K],
  ) => setReferral((current) => ({ ...current, [key]: value }));

  const saveSession = async () => {
    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      await apiClient.createCounsellingSession(coupleId, session);
      setSession(initialSession());
      await load();
      setNotice(t('sessionSaved'));
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : t('requestFailed'));
    } finally {
      setBusy(false);
    }
  };

  const saveVisit = async () => {
    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      await apiClient.createFollowUpVisit(coupleId, visit);
      setVisit(initialFollowUp());
      await load();
      setNotice(t('followUpSaved'));
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : t('requestFailed'));
    } finally {
      setBusy(false);
    }
  };

  const saveReferral = async () => {
    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      await apiClient.createReferral(coupleId, referral);
      setReferral(initialReferral());
      await load();
      setNotice(t('referralSaved'));
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : t('requestFailed'));
    } finally {
      setBusy(false);
    }
  };

  const saveAppointment = async () => {
    if (!appointmentDate) return;
    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      await apiClient.request(`/couples/${encodeURIComponent(coupleId)}/care/appointments`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          appointmentDate,
          purpose: appointmentPurpose || null,
          location: appointmentLocation || null,
        }),
      });
      setAppointmentDate('');
      setAppointmentPurpose('');
      setAppointmentLocation('');
      await load();
      setNotice(t('saved'));
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : t('requestFailed'));
    } finally {
      setBusy(false);
    }
  };

  const updateAppointmentStatus = async (appointmentId: string) => {
    const status = appointmentStatus[appointmentId];
    if (!status) return;
    setBusy(true);
    setError(null);
    try {
      await apiClient.request(
        `/couples/${encodeURIComponent(coupleId)}/care/appointments/${encodeURIComponent(appointmentId)}/status`,
        {
          method: 'PUT',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({ status }),
        },
      );
      await load();
      setNotice(t('saved'));
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : t('requestFailed'));
    } finally {
      setBusy(false);
    }
  };

  const categories: CounsellingCategory[] = [
    'PRE_CONCEPTION',
    'INFERTILITY',
    'ASSISTED_REPRODUCTION',
    'PSYCHOLOGICAL',
    'ALTERNATIVE_PARENT_HOOD',
    'FOLLOW_UP',
  ];
  const topicOptions = counsellingTopicsByCategory[session.category] as readonly CounsellingTopicCode[];

  return (
    <Page onRefresh={() => { void load(); }} refreshing={loading}>
      <PageHeader title={t('counselling')} subtitle={workflow?.coupleId ?? coupleId} />
      {error ? <InlineMessage>{error}</InlineMessage> : null}
      {error && !workflow ? (
        <ActionButton label={t('retry')} secondary onPress={() => { void load(); }} />
      ) : null}
      {notice ? <InlineMessage tone="success">{notice}</InlineMessage> : null}
      <Panel title={t('caseProgress')}>
        {loading ? <EmptyState>{t('loading')}</EmptyState> : null}
        {workflow?.pathway.map((item) => (
          <View key={item.code} style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 8 }}>
            <AppText size={14} color={colors.navy}>{item.code.replaceAll('_', ' ')}</AppText>
            <AppText size={14} color={item.complete ? colors.success : colors.muted}>
              {item.complete ? t('completed') : t('pending')}
            </AppText>
          </View>
        ))}
        {workflow?.overdueFollowUps.map((item) => (
          <AppText key={item.id} size={14} color={colors.danger}>
            {t('overdueFollowUp')}: {formatDate(item.dueDate, language, t('emptyStatus'))}
          </AppText>
        ))}
      </Panel>
      <Panel title={t('newSession')}>
        <FormField label={t('sessionDate')} value={session.sessionDate} placeholder="YYYY-MM-DD" onChangeText={(value) => setSessionField('sessionDate', value)} />
        <ChoiceField
          label={t('category')}
          value={session.category}
          options={categories.map((value) => ({ value, label: categoryLabel(value, language) }))}
          onChange={(value) => {
            setSessionField('category', value as CounsellingCategory);
            setSessionField('topics', []);
          }}
        />
        <ChoiceField
          label={t('sessionMode')}
          value={session.mode}
          options={[
            { value: 'IN_PERSON', label: t('inPerson') },
            { value: 'OTHER', label: t('otherMode') },
          ]}
          onChange={(value) => setSessionField('mode', value as CounsellingSessionDraft['mode'])}
        />
        <FormField label={t('participants')} value={session.participants ?? ''} onChangeText={(value) => setSessionField('participants', value || null)} />
        <CheckRow
          label={t('consentBeforeStart')}
          checked={sessionConsent}
          onToggle={() => setSessionConsent((value) => !value)}
        />
        <AppText size={14} weight="medium" color={colors.navy}>{t('topics')}</AppText>
        <View style={{ gap: 2 }}>
          {topicOptions.map((topic) => (
            <CheckRow
              key={topic}
              label={topicLabel(topic, language)}
              checked={session.topics.includes(topic)}
              onToggle={() => setSessionField(
                'topics',
                session.topics.includes(topic)
                  ? session.topics.filter((value) => value !== topic)
                  : [...session.topics, topic],
              )}
            />
          ))}
        </View>
        <FormField label={t('topicsFreeText')} value={session.topicsFreeText ?? ''} multiline onChangeText={(value) => setSessionField('topicsFreeText', value || null)} />
        <FormField label={t('assessmentNotes')} value={session.assessmentNotes ?? ''} multiline onChangeText={(value) => setSessionField('assessmentNotes', value || null)} />
        <FormField label={t('counsellingProvided')} value={session.counsellingProvided ?? ''} multiline onChangeText={(value) => setSessionField('counsellingProvided', value || null)} />
        <FormField label={t('recommendations')} value={session.recommendations ?? ''} multiline onChangeText={(value) => setSessionField('recommendations', value || null)} />
        <FormField label={t('summaryForCouple')} value={session.summaryForCouple ?? ''} multiline onChangeText={(value) => setSessionField('summaryForCouple', value || null)} />
        <ChoiceField label={t('referralRequired')} value={session.referralRequired} options={yesNoOptions(t)} onChange={(value) => setSessionField('referralRequired', value as CounsellingSessionDraft['referralRequired'])} />
        <ChoiceField label={t('followUpRequired')} value={session.followUpRequired} options={yesNoOptions(t)} onChange={(value) => setSessionField('followUpRequired', value as CounsellingSessionDraft['followUpRequired'])} />
        <FormField label={t('nextAppointmentDate')} value={session.nextAppointmentDate ?? ''} placeholder="YYYY-MM-DD" onChangeText={(value) => setSessionField('nextAppointmentDate', value || null)} />
        <ActionButton label={busy ? t('saving') : t('submitSession')} disabled={busy || !sessionConsent} onPress={() => { void saveSession(); }} />
      </Panel>
      <Panel title={t('followUpVisit')}>
        <FormField label={t('visitDate')} value={visit.visitDate} placeholder="YYYY-MM-DD" onChangeText={(value) => setVisitField('visitDate', value)} />
        <ChoiceField label={t('coupleAttended')} value={visit.coupleAttended} options={yesNoOptions(t)} onChange={(value) => setVisitField('coupleAttended', value as FollowUpVisitDraft['coupleAttended'])} />
        <ChoiceField label={t('investigationsCompleted')} value={visit.investigationsCompleted} options={yesNoOptions(t)} onChange={(value) => setVisitField('investigationsCompleted', value as FollowUpVisitDraft['investigationsCompleted'])} />
        <ChoiceField label={t('specialistConsultation')} value={visit.specialistConsultation} options={yesNoOptions(t)} onChange={(value) => setVisitField('specialistConsultation', value as FollowUpVisitDraft['specialistConsultation'])} />
        <ChoiceField label={t('treatmentInitiated')} value={visit.treatmentInitiated} options={yesNoOptions(t)} onChange={(value) => setVisitField('treatmentInitiated', value as FollowUpVisitDraft['treatmentInitiated'])} />
        {visit.treatmentInitiated === 'YES' ? (
          <>
            <FormField label={t('treatmentInitiationDate')} value={visit.treatmentInitiationDate ?? ''} placeholder="YYYY-MM-DD" onChangeText={(value) => setVisitField('treatmentInitiationDate', value || null)} />
            <FormField label={t('treatmentType')} value={visit.treatmentTypeText ?? ''} onChangeText={(value) => setVisitField('treatmentTypeText', value || null)} />
            <FormField label={t('treatmentFacility')} value={visit.treatmentFacility ?? ''} onChangeText={(value) => setVisitField('treatmentFacility', value || null)} />
          </>
        ) : null}
        <ChoiceField label={t('pregnancyAchieved')} value={visit.pregnancyAchieved} options={yesNoOptions(t)} onChange={(value) => setVisitField('pregnancyAchieved', value as FollowUpVisitDraft['pregnancyAchieved'])} />
        {visit.pregnancyAchieved === 'YES' ? (
          <>
            <FormField label={t('pregnancyAchievedDate')} value={visit.pregnancyAchievedDate ?? ''} placeholder="YYYY-MM-DD" onChangeText={(value) => setVisitField('pregnancyAchievedDate', value || null)} />
            <FormField label={t('pregnancyConfirmation')} value={visit.pregnancyConfirmation ?? ''} onChangeText={(value) => setVisitField('pregnancyConfirmation', value || null)} />
            <ChoiceField
              label={t('pregnancyOutcome')}
              value={visit.pregnancyOutcome ?? ''}
              options={[
                { value: '', label: t('selectOption') },
                ['ONGOING', 'Ongoing'],
                ['LIVE_BIRTH', 'Live birth'],
                ['MISCARRIAGE', 'Miscarriage'],
                ['ECTOPIC', 'Ectopic'],
                ['STILLBIRTH', 'Stillbirth'],
                ['MTP', 'MTP'],
                ['LOST_TO_FOLLOW_UP', 'Lost to follow-up'],
              ].map((option) => Array.isArray(option)
                ? {
                    value: option[0]!,
                    label: language === 'te'
                      ? localizedStatus(option[0]!, language)
                      : option[1]!,
                  }
                : option)}
              onChange={(value) => setVisitField(
                'pregnancyOutcome',
                value === '' ? null : value as FollowUpVisitDraft['pregnancyOutcome'],
              )}
            />
          </>
        ) : null}
        <ChoiceField label={t('furtherReferralRequired')} value={visit.furtherReferralRequired} options={yesNoOptions(t)} onChange={(value) => setVisitField('furtherReferralRequired', value as FollowUpVisitDraft['furtherReferralRequired'])} />
        <ActionButton label={busy ? t('saving') : t('submitFollowUp')} disabled={busy} onPress={() => { void saveVisit(); }} />
      </Panel>
      <Panel title={t('referrals')}>
        <FormField label={t('referralDate')} value={referral.referralDate} placeholder="YYYY-MM-DD" onChangeText={(value) => setReferralField('referralDate', value)} />
        <FormField label={t('referredTo')} value={referral.referredTo ?? ''} onChangeText={(value) => setReferralField('referredTo', value || null)} />
        <ChoiceField
          label={t('specialistType')}
          value={referral.specialistType}
          options={[
            { value: 'GYNAECOLOGIST', label: t('gynaecologist') },
            { value: 'INFERTILITY_REPRODUCTIVE_MEDICINE', label: t('infertilitySpecialist') },
            { value: 'ANDROLOGIST_UROLOGIST', label: t('andrologist') },
            { value: 'MENTAL_HEALTH_PROFESSIONAL', label: t('mentalHealth') },
            { value: 'OTHER', label: t('otherSpecialist') },
          ]}
          onChange={(value) => setReferralField('specialistType', value as ReferralDraft['specialistType'])}
        />
        <FormField label={t('hospitalInstitution')} value={referral.hospitalInstitution} onChangeText={(value) => setReferralField('hospitalInstitution', value)} />
        <FormField label={t('reason')} value={referral.reason} multiline onChangeText={(value) => setReferralField('reason', value)} />
        <ChoiceField
          label={t('priority')}
          value={referral.priority}
          options={[
            { value: 'GREEN', label: t('greenPriority') },
            { value: 'AMBER', label: t('amberPriority') },
            { value: 'RED', label: t('redPriority') },
          ]}
          onChange={(value) => setReferralField('priority', value as ReferralDraft['priority'])}
        />
        <FormField label={t('appointmentDate')} value={referral.appointmentDate ?? ''} placeholder="YYYY-MM-DD" onChangeText={(value) => setReferralField('appointmentDate', value || null)} />
        <ActionButton label={busy ? t('saving') : t('createReferral')} disabled={busy} onPress={() => { void saveReferral(); }} />
        {workflow?.referrals.length ? workflow.referrals.map((item) => (
          <View key={item.id} style={{ gap: 3, borderTopWidth: 1, borderTopColor: colors.border, paddingTop: 10 }}>
            <AppText size={14} weight="semiBold" color={colors.navy}>
              {item.referralId} · {formatDate(item.referralDate, language, t('emptyStatus'))}
            </AppText>
            <AppText size={13} color={colors.muted}>
              {item.hospitalInstitution} · {item.priority}
            </AppText>
            <AppText size={13} color={colors.navy}>{item.reason}</AppText>
            <AppText size={13} color={colors.teal}>{localizedStatus(item.status, language)}</AppText>
          </View>
        )) : <EmptyState>{t('noReferrals')}</EmptyState>}
      </Panel>
      <Panel title={t('appointments')}>
        <FormField label={t('appointmentDate')} value={appointmentDate} placeholder="YYYY-MM-DD" onChangeText={setAppointmentDate} />
        <FormField label={t('purpose')} value={appointmentPurpose} onChangeText={setAppointmentPurpose} />
        <FormField label={t('location')} value={appointmentLocation} onChangeText={setAppointmentLocation} />
        <ActionButton label={t('scheduleAppointment')} disabled={busy || !appointmentDate} onPress={() => void saveAppointment()} />
        {workflow?.appointments?.length ? workflow.appointments.map((item) => (
          <View key={item.id} style={{ gap: 7, borderTopWidth: 1, borderTopColor: colors.border, paddingTop: 10 }}>
            <AppText size={14} weight="semiBold" color={colors.navy}>
              {formatDate(item.appointmentDate, language, t('emptyStatus'))} · {item.purpose ?? t('notAvailable')}
            </AppText>
            <AppText size={13} color={colors.muted}>{item.location ?? t('notAvailable')}</AppText>
            <ChoiceField
              label={t('status')}
              value={appointmentStatus[item.id] ?? item.status}
              options={[
                { value: 'SCHEDULED', label: localizedStatus('SCHEDULED', language) },
                { value: 'COMPLETED', label: localizedStatus('COMPLETED', language) },
                { value: 'MISSED', label: localizedStatus('MISSED', language) },
                { value: 'CANCELLED', label: localizedStatus('CANCELLED', language) },
              ]}
              onChange={(value) => setAppointmentStatus((current) => ({ ...current, [item.id]: value }))}
            />
            <ActionButton label={t('updateStatus')} secondary disabled={busy} onPress={() => void updateAppointmentStatus(item.id)} />
          </View>
        )) : <EmptyState>{t('noAppointments')}</EmptyState>}
      </Panel>
      <Panel title={t('counsellingHistory')}>
        {workflow?.sessions.length ? workflow.sessions.map((item) => (
          <View key={item.id} style={{ gap: 3 }}>
            <AppText size={14} weight="semiBold" color={colors.navy}>
              {formatDate(item.sessionDate, language, t('emptyStatus'))} · {categoryLabel(item.category, language)}
            </AppText>
            <AppText size={13} color={colors.muted}>{localizedStatus(item.status, language)}</AppText>
            {item.counsellingProvided ? <AppText size={13} color={colors.navy}>{item.counsellingProvided}</AppText> : null}
            <ActionButton
              label={selectedSessionId === item.id ? t('close') : t('viewDetails')}
              secondary
              onPress={() => setSelectedSessionId((current) => current === item.id ? null : item.id)}
            />
            {selectedSessionId === item.id ? (
              <View style={{ gap: 7, borderTopWidth: 1, borderTopColor: colors.border, paddingTop: 10 }}>
                <AppText size={13} color={colors.navy}>{t('mode')}: {item.mode === 'IN_PERSON' ? t('inPerson') : (language === 'en' ? 'Other' : 'ఇతర')}</AppText>
                <AppText size={13} color={colors.navy}>{t('participants')}: {item.participants ?? t('notAvailable')}</AppText>
                <AppText size={13} color={colors.navy}>{t('topics')}: {item.topics.map((topic) => topicLabel(topic as CounsellingTopicCode, language)).join(', ') || t('notAvailable')}</AppText>
                <AppText size={13} color={colors.navy}>{t('topicsFreeText')}: {item.topicsFreeText ?? t('notAvailable')}</AppText>
                <AppText size={13} color={colors.navy}>{t('assessmentNotes')}: {item.assessmentNotes ?? t('notAvailable')}</AppText>
                <AppText size={13} color={colors.navy}>{t('counsellingProvided')}: {item.counsellingProvided ?? t('notAvailable')}</AppText>
                <AppText size={13} color={colors.navy}>{t('recommendations')}: {item.recommendations ?? t('notAvailable')}</AppText>
                <AppText size={13} color={colors.navy}>{t('summaryForCouple')}: {item.summaryForCouple ?? t('notAvailable')}</AppText>
                <AppText size={13} color={colors.navy}>{t('referralRequired')}: {localizedStatus(item.referralRequired ?? 'NOT_ASKED', language)}</AppText>
                <AppText size={13} color={colors.navy}>{t('followUpRequired')}: {localizedStatus(item.followUpRequired ?? 'NOT_ASKED', language)}</AppText>
                <AppText size={13} color={colors.navy}>{t('nextAppointmentDate')}: {item.nextAppointmentDate ? formatDate(item.nextAppointmentDate, language, t('notAvailable')) : t('notAvailable')}</AppText>
              </View>
            ) : null}
          </View>
        )) : <EmptyState>{t('noSessionHistory')}</EmptyState>}
      </Panel>
      <Panel title={t('followUpVisit')}>
        {workflow?.followUpVisits.length ? workflow.followUpVisits.map((item) => (
          <View key={item.id} style={{ gap: 3 }}>
            <AppText size={14} weight="semiBold" color={colors.navy}>
              {formatDate(item.visitDate, language, t('emptyStatus'))}
            </AppText>
            <AppText size={13} color={colors.muted}>
              {t('pregnancyAchieved')}: {localizedStatus(item.pregnancyAchieved, language)}
            </AppText>
          </View>
        )) : <EmptyState>{t('noFollowUpHistory')}</EmptyState>}
      </Panel>
    </Page>
  );
}

function yesNoOptions(t: ReturnType<typeof useLanguage>['t']) {
  return [
    { value: 'YES', label: t('yes') },
    { value: 'NO', label: t('no') },
    { value: 'NOT_ASKED', label: t('notAsked') },
  ];
}

function categoryLabel(category: CounsellingCategory, language: 'en' | 'te') {
  const categories: Record<CounsellingCategory, { en: string; te: string }> = {
    PRE_CONCEPTION: { en: 'Pre-conception', te: 'గర్భధారణకు ముందు' },
    INFERTILITY: { en: 'Infertility', te: 'సంతానలేమి' },
    ASSISTED_REPRODUCTION: { en: 'Assisted reproduction', te: 'సహాయక పునరుత్పత్తి' },
    PSYCHOLOGICAL: { en: 'Psychological support', te: 'మానసిక సహాయం' },
    ALTERNATIVE_PARENT_HOOD: { en: 'Alternative parenthood', te: 'ప్రత్యామ్నాయ పేరెంట్‌హుడ్' },
    FOLLOW_UP: { en: 'Follow-up', te: 'ఫాలో-అప్' },
  };
  return categories[category][language];
}

function topicLabel(topic: CounsellingTopicCode, language: 'en' | 'te') {
  const labels: Record<CounsellingTopicCode, { en: string; te: string }> = {
    PREGNANCY_PLANNING: { en: 'Pregnancy planning', te: 'గర్భధారణ ప్రణాళిక' },
    REPRODUCTIVE_HEALTH: { en: 'Reproductive health', te: 'పునరుత్పత్తి ఆరోగ్యం' },
    NUTRITION: { en: 'Nutrition', te: 'పోషకాహారం' },
    LIFESTYLE_MODIFICATION: { en: 'Lifestyle changes', te: 'జీవనశైలి మార్పులు' },
    FOLIC_ACID_COUNSELLING: { en: 'Folic acid counselling', te: 'ఫోలిక్ యాసిడ్ కౌన్సెలింగ్' },
    IMMUNIZATION_ADVICE: { en: 'Immunization advice', te: 'టీకాల సలహా' },
    MEDICAL_RISK_FACTORS: { en: 'Medical risk factors', te: 'వైద్యపరమైన ప్రమాద కారకాలు' },
    UNDERSTANDING_INFERTILITY: { en: 'Understanding infertility', te: 'సంతానలేమి గురించి అవగాహన' },
    CAUSES_OF_INFERTILITY: { en: 'Causes of infertility', te: 'సంతానలేమి కారణాలు' },
    MALE_FEMALE_REPRODUCTIVE_HEALTH: { en: 'Male and female reproductive health', te: 'పురుష, మహిళా పునరుత్పత్తి ఆరోగ్యం' },
    INVESTIGATIONS: { en: 'Investigations', te: 'పరీక్షలు' },
    TREATMENT_OPTIONS: { en: 'Treatment options', te: 'చికిత్స ఎంపికలు' },
    EMOTIONAL_SUPPORT: { en: 'Emotional support', te: 'భావోద్వేగ సహాయం' },
    OVULATION_INDUCTION: { en: 'Ovulation induction', te: 'అండోత్సర్గ ప్రేరణ' },
    IUI: { en: 'IUI', te: 'ఐయూఐ' },
    IVF: { en: 'IVF', te: 'ఐవీఎఫ్' },
    ICSI: { en: 'ICSI', te: 'ఐసీఎస్ఐ' },
    DONOR_GAMETES: { en: 'Donor gametes', te: 'దాత అండం లేదా వీర్యం' },
    ART_ETHICAL_CONSIDERATIONS: { en: 'Assisted reproduction: ethical considerations', te: 'సహాయక పునరుత్పత్తి నైతిక అంశాలు' },
    STRESS: { en: 'Stress', te: 'ఒత్తిడి' },
    ANXIETY: { en: 'Anxiety', te: 'ఆందోళన' },
    DEPRESSION_SUPPORT: { en: 'Depression support', te: 'నిరాశకు సహాయం' },
    COUPLE_COMMUNICATION: { en: 'Couple communication', te: 'దంపతుల సంభాషణ' },
    FAMILY_PRESSURE: { en: 'Family pressure', te: 'కుటుంబ ఒత్తిడి' },
    SOCIAL_PRESSURE: { en: 'Social pressure', te: 'సామాజిక ఒత్తిడి' },
    UNSUCCESSFUL_TREATMENT_COPING: { en: 'Coping with unsuccessful treatment', te: 'విఫలమైన చికిత్సను ఎదుర్కోవడం' },
    STIGMA_DISCRIMINATION_PREVENTION: { en: 'Preventing stigma and discrimination', te: 'అవమానం, వివక్ష నివారణ' },
    ADOPTION_INFORMATION: { en: 'Adoption information', te: 'దత్తత సమాచారం' },
    ADOPTION_LEGAL_ASPECTS: { en: 'Adoption: legal aspects', te: 'దత్తత చట్టపరమైన అంశాలు' },
    ADOPTION_ETHICAL_ASPECTS: { en: 'Adoption: ethical aspects', te: 'దత్తత నైతిక అంశాలు' },
    VOLUNTARY_ADOPTION_REFERRAL: { en: 'Voluntary adoption referral', te: 'స్వచ్ఛంద దత్తత రిఫరల్' },
    TREATMENT_ADHERENCE: { en: 'Treatment adherence', te: 'చికిత్సను క్రమంగా కొనసాగించడం' },
    FOLLOW_UP_APPOINTMENTS: { en: 'Follow-up appointments', te: 'ఫాలో-అప్ అపాయింట్‌మెంట్లు' },
    PREGNANCY_CARE_AFTER_CONCEPTION: { en: 'Care after conception', te: 'గర్భధారణ తర్వాత సంరక్షణ' },
  };
  return labels[topic][language];
}
