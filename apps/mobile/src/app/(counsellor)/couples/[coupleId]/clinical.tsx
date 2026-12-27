import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { router, useLocalSearchParams } from 'expo-router';
import type {
  CaseSheetClinicalSave,
  CaseSheetClinicalSection,
  ClinicalAssessmentDetails,
  ClinicalExaminationPartner,
  InvestigationCatalogueItem,
  InvestigationRecord,
  PreliminaryClinicalAssessment,
} from '@santhana/validation';
import {
  clinicalAssessmentDetailsSchema,
  clinicalExaminationPartnerSchema,
  clinicalExaminationSchema,
  investigationRecordSchema,
  investigationsSchema,
  preliminaryClinicalAssessmentSchema,
} from '@santhana/validation';
import { useLanguage, type MessageKey } from '../../../../i18n';
import { apiClient } from '../../../../services/api';
import {
  CheckRow,
  ChoiceField,
  FormCard,
  FormField,
} from '../../../../counsellor/CounsellorUi';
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

type ExaminationFieldKey = keyof Omit<ClinicalExaminationPartner, 'partnerSex'>;
type InvestigationFieldKey = keyof Omit<InvestigationRecord, 'result'>;
type ResultFieldKey = keyof InvestigationRecord['result'];
type PreliminaryFieldKey = keyof Omit<
  PreliminaryClinicalAssessment,
  'findingsByCause' | 'findings'
>;
type CauseKey = keyof PreliminaryClinicalAssessment['findingsByCause'];
type InvestigationDraft = InvestigationRecord & { draftKey: string };

type FieldSpec<K extends string> = {
  key: K;
  labelKey: MessageKey;
  kind: 'text' | 'textarea' | 'number' | 'choice';
};

const examinationFields: FieldSpec<ExaminationFieldKey>[] = [
  { key: 'heightCm', labelKey: 'heightCm', kind: 'number' },
  { key: 'weightKg', labelKey: 'weightKg', kind: 'number' },
  { key: 'waistCircumferenceCm', labelKey: 'waistCircumference', kind: 'number' },
  { key: 'bloodPressure', labelKey: 'bloodPressure', kind: 'text' },
  { key: 'pulseBpm', labelKey: 'pulseBpm', kind: 'number' },
  { key: 'pallor', labelKey: 'pallor', kind: 'choice' },
  { key: 'thyroidEnlargement', labelKey: 'thyroidEnlargement', kind: 'choice' },
  { key: 'signsOfAndrogenExcess', labelKey: 'androgenExcess', kind: 'choice' },
  { key: 'otherSignificantFindings', labelKey: 'otherSignificantFindings', kind: 'textarea' },
];

const femaleFocusedFields: FieldSpec<ExaminationFieldKey>[] = [
  { key: 'focusedThyroidFindings', labelKey: 'focusedThyroid', kind: 'textarea' },
  { key: 'pcosHyperandrogenismFindings', labelKey: 'pcosFindings', kind: 'textarea' },
  { key: 'galactorrhoea', labelKey: 'galactorrhoea', kind: 'choice' },
  { key: 'abdominalExamination', labelKey: 'abdominalExamination', kind: 'textarea' },
  { key: 'pelvicExaminationPerformed', labelKey: 'pelvicExamination', kind: 'choice' },
  { key: 'pelvicExaminationFindings', labelKey: 'pelvicFindings', kind: 'textarea' },
];

const maleFocusedFields: FieldSpec<ExaminationFieldKey>[] = [
  { key: 'secondarySexualCharacteristics', labelKey: 'secondarySexualCharacteristics', kind: 'textarea' },
  { key: 'testicularSize', labelKey: 'testicularSize', kind: 'text' },
  { key: 'testicularConsistency', labelKey: 'testicularConsistency', kind: 'text' },
  { key: 'testicularPosition', labelKey: 'testicularPosition', kind: 'text' },
  { key: 'varicocele', labelKey: 'varicocele', kind: 'choice' },
  { key: 'epididymis', labelKey: 'epididymis', kind: 'textarea' },
  { key: 'bothVasaDeferentiaPresent', labelKey: 'bothVasa', kind: 'choice' },
  { key: 'otherGenitalFindings', labelKey: 'otherGenitalFindings', kind: 'textarea' },
];

const resultFields: FieldSpec<ResultFieldKey>[] = [
  { key: 'result', labelKey: 'result', kind: 'textarea' },
  { key: 'units', labelKey: 'units', kind: 'text' },
  { key: 'referenceInformation', labelKey: 'referenceInformation', kind: 'text' },
  { key: 'volumeMl', labelKey: 'volumeMl', kind: 'number' },
  { key: 'ph', labelKey: 'ph', kind: 'number' },
  { key: 'spermConcentrationMillionPerMl', labelKey: 'spermConcentration', kind: 'number' },
  { key: 'totalSpermMillion', labelKey: 'totalSperm', kind: 'number' },
  { key: 'motilityPercent', labelKey: 'motility', kind: 'number' },
  { key: 'morphologyPercent', labelKey: 'morphology', kind: 'number' },
  { key: 'vitalityPercent', labelKey: 'vitality', kind: 'number' },
  { key: 'laboratoryName', labelKey: 'laboratoryName', kind: 'text' },
  { key: 'laboratoryDetails', labelKey: 'laboratoryDetails', kind: 'textarea' },
];

const assessmentFields: FieldSpec<PreliminaryFieldKey>[] = [
  { key: 'ovulatoryDysfunction', labelKey: 'ovulatoryDysfunction', kind: 'choice' },
  { key: 'pcos', labelKey: 'pcos', kind: 'choice' },
  { key: 'tubalFactor', labelKey: 'tubalFactor', kind: 'choice' },
  { key: 'uterineFactor', labelKey: 'uterineFactor', kind: 'choice' },
  { key: 'endometriosis', labelKey: 'endometriosis', kind: 'choice' },
  { key: 'maleFactor', labelKey: 'maleFactor', kind: 'choice' },
  { key: 'sexualDysfunction', labelKey: 'sexualDysfunction', kind: 'choice' },
  { key: 'endocrineDisorder', labelKey: 'endocrineDisorder', kind: 'choice' },
  { key: 'unexplainedInfertility', labelKey: 'unexplainedInfertility', kind: 'choice' },
  { key: 'combinedFactors', labelKey: 'combinedFactors', kind: 'choice' },
];

const causeKeys: CauseKey[] = [
  'ovulatoryDysfunction',
  'pcos',
  'tubalFactor',
  'uterineFactor',
  'endometriosis',
  'maleFactor',
  'sexualDysfunction',
  'endocrineDisorder',
  'unexplainedInfertility',
  'combinedFactors',
];

const checklistLabels: Record<
  ClinicalAssessmentDetails['investigationChecklist'][number]['code'],
  MessageKey
> = {
  CBC: 'cbc',
  BLOOD_GLUCOSE_HBA1C: 'bloodGlucoseHba1c',
  TSH: 'tsh',
  PROLACTIN: 'prolactin',
  PELVIC_ULTRASOUND: 'pelvicUltrasound',
  OVULATION_ASSESSMENT: 'ovulationAssessment',
  SEMEN_ANALYSIS: 'semenAnalysis',
  BLOOD_GROUP_RH: 'bloodGroupRh',
  INFECTIOUS_SCREEN: 'infectiousScreen',
};

function yesNoOptions(t: (key: MessageKey) => string) {
  return [
    { value: 'NOT_ASKED', label: t('notAsked') },
    { value: 'YES', label: t('yes') },
    { value: 'NO', label: t('no') },
  ];
}

function assessmentOptions(t: (key: MessageKey) => string) {
  return [
    { value: 'NOT_ASSESSED', label: t('notAssessed') },
    { value: 'SUSPECTED', label: t('suspected') },
    { value: 'NOT_SUSPECTED', label: t('notSuspected') },
  ];
}

function investigationStatusOptions(t: (key: MessageKey) => string) {
  return [
    { value: 'ADVISED', label: t('advised') },
    { value: 'SAMPLE_GIVEN', label: t('sampleGiven') },
    { value: 'RESULT_RECEIVED', label: t('resultReceived') },
    { value: 'REVIEWED', label: t('reviewed') },
    { value: 'NOT_DONE', label: t('notDone') },
  ];
}

function fieldText(value: unknown) {
  return value === null || value === undefined ? '' : String(value);
}

export default function ClinicalAssessmentScreen() {
  const { coupleId: rawCoupleId } = useLocalSearchParams<{ coupleId: string }>();
  const coupleId = Array.isArray(rawCoupleId) ? rawCoupleId[0] : rawCoupleId;
  const { t } = useLanguage();
  const draftKeyRef = useRef(0);
  const [examinations, setExaminations] = useState<ClinicalExaminationPartner[]>([]);
  const [checklistRows, setChecklistRows] = useState<
    ClinicalAssessmentDetails['investigationChecklist']
  >([]);
  const [clinicalNotes, setClinicalNotes] = useState('');
  const [preliminary, setPreliminary] = useState<PreliminaryClinicalAssessment>(
    preliminaryClinicalAssessmentSchema.parse({}),
  );
  const [investigations, setInvestigations] = useState<InvestigationDraft[]>([]);
  const [removedRecordIds, setRemovedRecordIds] = useState<string[]>([]);
  const [catalogue, setCatalogue] = useState<InvestigationCatalogueItem[]>([]);
  const [selectedCatalogue, setSelectedCatalogue] = useState('');
  const [customTestName, setCustomTestName] = useState('');
  const [customTestError, setCustomTestError] = useState<string | null>(null);
  const [customPartner, setCustomPartner] = useState<'FEMALE' | 'MALE'>('FEMALE');
  const [sectionVersions, setSectionVersions] = useState<Record<string, number>>({});
  const [loading, setLoading] = useState(true);
  const [savingSection, setSavingSection] = useState<CaseSheetClinicalSection | null>(null);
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
      const [workspace, catalogueItems] = await Promise.all([
        apiClient.getClinicalWorkspace(coupleId),
        apiClient.getClinicalCatalogue(coupleId),
      ]);
      const existing = workspace.examinations;
      setExaminations(
        (['FEMALE', 'MALE'] as const).map((partnerSex) =>
          clinicalExaminationPartnerSchema.parse(
            existing.find((item) => item.partnerSex === partnerSex) ?? { partnerSex },
          ),
        ),
      );
      const details = clinicalAssessmentDetailsSchema.parse(
        workspace.assessmentDetails ?? {},
      );
      setChecklistRows(details.investigationChecklist);
      setClinicalNotes(details.clinicalNotes ?? '');
      setPreliminary(
        preliminaryClinicalAssessmentSchema.parse(workspace.preliminaryAssessment ?? {}),
      );
      setInvestigations(
        workspace.investigations.map((record) => ({
          ...investigationRecordSchema.parse({
            ...record,
            result: record.result ?? {},
          }),
          draftKey: `server-${record.id}-${draftKeyRef.current++}`,
        })),
      );
      setRemovedRecordIds([]);
      setSectionVersions(workspace.sectionVersions);
      setCatalogue(catalogueItems);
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

  const catalogueOptions = useMemo(
    () =>
      catalogue.map((item) => ({
        value: item.id,
        label: `${item.nameEnglish} · ${item.partnerSex === 'FEMALE' ? t('femalePartner') : t('malePartner')}`,
      })),
    [catalogue, t],
  );

  function setPartnerField(
    partnerSex: 'FEMALE' | 'MALE',
    key: ExaminationFieldKey,
    value: ClinicalExaminationPartner[ExaminationFieldKey],
  ) {
    setExaminations((current) =>
      current.map((partner) =>
        partner.partnerSex === partnerSex ? { ...partner, [key]: value } : partner,
      ),
    );
  }

  function setChecklistField(
    code: ClinicalAssessmentDetails['investigationChecklist'][number]['code'],
    key: 'femaleSelected' | 'maleSelected' | 'notesResult',
    value: boolean | string | null,
  ) {
    setChecklistRows((current) =>
      current.map((row) => row.code === code ? { ...row, [key]: value } : row),
    );
  }

  function setPreliminaryField(
    key: PreliminaryFieldKey,
    value: PreliminaryClinicalAssessment[PreliminaryFieldKey],
  ) {
    setPreliminary((current) => ({ ...current, [key]: value }));
  }

  function setCauseFinding(key: CauseKey, value: string) {
    setPreliminary((current) => ({
      ...current,
      findingsByCause: {
        ...current.findingsByCause,
        [key]: value || null,
      },
    }));
  }

  function setInvestigationField(
    draftKey: string,
    key: InvestigationFieldKey,
    value: InvestigationRecord[InvestigationFieldKey],
  ) {
    setInvestigations((current) =>
      current.map((record) =>
        record.draftKey === draftKey ? { ...record, [key]: value } : record,
      ),
    );
  }

  function setResultField(
    draftKey: string,
    key: ResultFieldKey,
    value: InvestigationRecord['result'][ResultFieldKey],
  ) {
    setInvestigations((current) =>
      current.map((record) =>
        record.draftKey === draftKey
          ? { ...record, result: { ...record.result, [key]: value } }
          : record,
      ),
    );
  }

  async function saveSection(save: CaseSheetClinicalSave) {
    if (!coupleId) return;
    setSavingSection(save.section);
    setError(null);
    setNotice(null);
    try {
      const result = await apiClient.saveClinicalSection(coupleId, save);
      setSectionVersions((current) => ({
        ...current,
        [save.section]: result.versionNumber,
      }));
      if (save.section === 'investigations') setRemovedRecordIds([]);
      setNotice(t('clinicalSaved'));
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : t('requestFailed'));
    } finally {
      setSavingSection(null);
    }
  }

  function saveExamination() {
    const data = clinicalExaminationSchema.parse({ partners: examinations });
    void saveSection({
      section: 'clinicalExamination',
      expectedVersion: sectionVersions.clinicalExamination ?? 0,
      data,
    });
  }

  function saveChecklist() {
    const data = clinicalAssessmentDetailsSchema.parse({
      investigationChecklist: checklistRows,
      clinicalNotes: clinicalNotes || null,
    });
    void saveSection({
      section: 'clinicalAssessmentDetails',
      expectedVersion: sectionVersions.clinicalAssessmentDetails ?? 0,
      data,
    });
  }

  function savePreliminary() {
    const data = preliminaryClinicalAssessmentSchema.parse(preliminary);
    void saveSection({
      section: 'preliminaryAssessment',
      expectedVersion: sectionVersions.preliminaryAssessment ?? 0,
      data,
    });
  }

  function saveInvestigations() {
    const data = investigationsSchema.parse({
      records: investigations.map(({ draftKey: _draftKey, ...record }) => record),
      removedRecordIds,
    });
    void saveSection({
      section: 'investigations',
      expectedVersion: sectionVersions.investigations ?? 0,
      data,
    });
  }

  function addCatalogueInvestigation() {
    const item = catalogue.find((entry) => entry.id === selectedCatalogue);
    if (!item) return;
    const record = investigationRecordSchema.parse({
      catalogueId: item.id,
      partnerSex: item.partnerSex,
      testName: item.nameEnglish,
      indicated: true,
      status: 'ADVISED',
      result: {},
    });
    setInvestigations((current) => [
      ...current,
      {
        ...record,
        draftKey: `draft-${draftKeyRef.current++}`,
      },
    ]);
  }

  function addCustomInvestigation() {
    const testName = customTestName.trim();
    if (!testName) {
      setCustomTestError(t('customTestNameRequired'));
      return;
    }
    setCustomTestError(null);
    const record = investigationRecordSchema.parse({
      partnerSex: customPartner,
      testName,
      indicated: true,
      status: 'ADVISED',
      result: {},
    });
    setInvestigations((current) => [
      ...current,
      {
        ...record,
        draftKey: `draft-${draftKeyRef.current++}`,
      },
    ]);
    setCustomTestName('');
  }

  function removeInvestigation(record: InvestigationDraft) {
    if (record.id) {
      setRemovedRecordIds((current) =>
        current.includes(record.id as string)
          ? current
          : [...current, record.id as string],
      );
    }
    setInvestigations((current) =>
      current.filter((item) => item.draftKey !== record.draftKey),
    );
  }

  function renderExaminationPartner(partnerSex: 'FEMALE' | 'MALE') {
    const partner = examinations.find((item) => item.partnerSex === partnerSex);
    if (!partner) return null;
    const fields = partnerSex === 'FEMALE'
      ? [...examinationFields.filter((field) => field.key !== 'signsOfAndrogenExcess'), ...femaleFocusedFields]
      : [...examinationFields.filter((field) => field.key !== 'signsOfAndrogenExcess'), ...maleFocusedFields];
    return (
      <FormCard title={partnerSex === 'FEMALE' ? t('femalePartner') : t('malePartner')}>
        {fields.map((field) => {
          const value = partner[field.key];
          if (field.kind === 'choice') {
            return (
              <ChoiceField
                key={field.key}
                label={t(field.labelKey)}
                value={fieldText(value)}
                options={yesNoOptions(t)}
                onChange={(next) =>
                  setPartnerField(partnerSex, field.key, next as ClinicalExaminationPartner[ExaminationFieldKey])
                }
              />
            );
          }
          return (
            <FormField
              key={field.key}
              label={t(field.labelKey)}
              value={fieldText(value)}
              multiline={field.kind === 'textarea'}
              keyboardType={field.kind === 'number' ? 'decimal-pad' : undefined}
              onChangeText={(next) =>
                setPartnerField(
                  partnerSex,
                  field.key,
                  field.kind === 'number'
                    ? (next === '' ? null : Number(next)) as ClinicalExaminationPartner[ExaminationFieldKey]
                    : next as ClinicalExaminationPartner[ExaminationFieldKey],
                )
              }
            />
          );
        })}
        {partnerSex === 'FEMALE' ? (
          <CheckRow
            label={t('pelvicConsent')}
            checked={partner.pelvicExaminationConsentRecorded}
            onToggle={() =>
              setPartnerField(
                'FEMALE',
                'pelvicExaminationConsentRecorded',
                !partner.pelvicExaminationConsentRecorded,
              )
            }
          />
        ) : null}
      </FormCard>
    );
  }

  return (
    <Page refreshing={loading} onRefresh={() => void load()}>
      <PageHeader title={t('clinicalAssessment')} subtitle={coupleId} />
      <ActionButton label={t('caseSheet')} secondary onPress={() => router.back()} />
      {error ? <InlineMessage>{error}</InlineMessage> : null}
      {notice ? <InlineMessage tone="success">{notice}</InlineMessage> : null}
      {loading ? <EmptyState>{t('loading')}</EmptyState> : null}
      {!loading ? (
        <>
          <Panel title={t('clinicalExamination')}>
            <AppText size={13} color={colors.muted}>{t('generalExamination')}</AppText>
            {renderExaminationPartner('FEMALE')}
            {renderExaminationPartner('MALE')}
            <ActionButton
              label={savingSection === 'clinicalExamination' ? t('saving') : t('saveSection')}
              disabled={savingSection !== null}
              onPress={saveExamination}
            />
          </Panel>

          <Panel title={t('basicInvestigationChecklist')}>
            <FormField
              label={t('clinicalNotes')}
              value={clinicalNotes}
              multiline
              onChangeText={setClinicalNotes}
            />
            {checklistRows.map((row) => (
              <FormCard key={row.code} title={t(checklistLabels[row.code])}>
                <CheckRow
                  label={t('femalePartner')}
                  checked={row.femaleSelected}
                  onToggle={() =>
                    setChecklistField(row.code, 'femaleSelected', !row.femaleSelected)
                  }
                />
                <CheckRow
                  label={t('malePartner')}
                  checked={row.maleSelected}
                  onToggle={() =>
                    setChecklistField(row.code, 'maleSelected', !row.maleSelected)
                  }
                />
                <FormField
                  label={t('notes')}
                  value={row.notesResult ?? ''}
                  multiline
                  onChangeText={(value) =>
                    setChecklistField(row.code, 'notesResult', value || null)
                  }
                />
              </FormCard>
            ))}
            <ActionButton
              label={savingSection === 'clinicalAssessmentDetails' ? t('saving') : t('saveSection')}
              disabled={savingSection !== null}
              onPress={saveChecklist}
            />
          </Panel>

          <Panel title={t('investigations')}>
            <ChoiceField
              label={t('chooseCatalogue')}
              value={selectedCatalogue}
              options={catalogueOptions}
              onChange={setSelectedCatalogue}
            />
            <ActionButton
              label={t('addSelected')}
              secondary
              disabled={!selectedCatalogue}
              onPress={addCatalogueInvestigation}
            />
            {catalogue.length === 0 ? <EmptyState>{t('noCatalogue')}</EmptyState> : null}
            <FormCard title={t('customInvestigation')}>
              {customTestError ? <InlineMessage>{customTestError}</InlineMessage> : null}
              <ChoiceField
                label={t('partnerSex')}
                value={customPartner}
                options={[
                  { value: 'FEMALE', label: t('femalePartner') },
                  { value: 'MALE', label: t('malePartner') },
                ]}
                onChange={(value) => setCustomPartner(value as 'FEMALE' | 'MALE')}
              />
              <FormField
                label={t('customTestName')}
                value={customTestName}
                onChangeText={setCustomTestName}
              />
              <ActionButton label={t('addCustomTest')} secondary onPress={addCustomInvestigation} />
            </FormCard>
            {investigations.map((record) => (
              <FormCard key={record.draftKey} title={record.testName}>
                <ChoiceField
                  label={t('partnerSex')}
                  value={record.partnerSex}
                  options={[
                    { value: 'FEMALE', label: t('femalePartner') },
                    { value: 'MALE', label: t('malePartner') },
                  ]}
                  onChange={(value) =>
                    setInvestigationField(record.draftKey, 'partnerSex', value as 'FEMALE' | 'MALE')
                  }
                />
                <FormField
                  label={t('testName')}
                  value={record.testName}
                  onChangeText={(value) =>
                    setInvestigationField(record.draftKey, 'testName', value)
                  }
                />
                <CheckRow
                  label={t('indicated')}
                  checked={record.indicated}
                  onToggle={() =>
                    setInvestigationField(record.draftKey, 'indicated', !record.indicated)
                  }
                />
                <FormField
                  label={t('testDate')}
                  value={record.testDate ?? ''}
                  onChangeText={(value) =>
                    setInvestigationField(record.draftKey, 'testDate', value || null)
                  }
                  placeholder="YYYY-MM-DD"
                />
                <FormField
                  label={t('indication')}
                  value={record.indication ?? ''}
                  multiline
                  onChangeText={(value) =>
                    setInvestigationField(record.draftKey, 'indication', value || null)
                  }
                />
                <ChoiceField
                  label={t('status')}
                  value={record.status}
                  options={investigationStatusOptions(t)}
                  onChange={(value) =>
                    setInvestigationField(
                      record.draftKey,
                      'status',
                      value as InvestigationRecord['status'],
                    )
                  }
                />
                <FormField
                  label={t('notes')}
                  value={record.notes ?? ''}
                  multiline
                  onChangeText={(value) =>
                    setInvestigationField(record.draftKey, 'notes', value || null)
                  }
                />
                {resultFields.map((field) => {
                  const value = record.result[field.key];
                  return (
                    <FormField
                      key={field.key}
                      label={t(field.labelKey)}
                      value={fieldText(value)}
                      multiline={field.kind === 'textarea'}
                      keyboardType={field.kind === 'number' ? 'decimal-pad' : undefined}
                      onChangeText={(next) =>
                        setResultField(
                          record.draftKey,
                          field.key,
                          field.kind === 'number'
                            ? (next === '' ? null : Number(next)) as InvestigationRecord['result'][ResultFieldKey]
                            : next as InvestigationRecord['result'][ResultFieldKey],
                        )
                      }
                    />
                  );
                })}
                <ActionButton
                  label={t('removeInvestigation')}
                  secondary
                  onPress={() => removeInvestigation(record)}
                />
              </FormCard>
            ))}
            <ActionButton
              label={savingSection === 'investigations' ? t('saving') : t('saveSection')}
              disabled={savingSection !== null}
              onPress={saveInvestigations}
            />
          </Panel>

          <Panel title={t('preliminaryAssessment')}>
            {assessmentFields.map((field) => (
              <ChoiceField
                key={field.key}
                label={t(field.labelKey)}
                value={preliminary[field.key]}
                options={assessmentOptions(t)}
                onChange={(value) =>
                  setPreliminaryField(
                    field.key,
                    value as PreliminaryClinicalAssessment[PreliminaryFieldKey],
                  )
                }
              />
            ))}
            <AppText size={15} weight="semiBold" color={colors.navy}>{t('findingsByCause')}</AppText>
            {causeKeys.map((key) => (
              <FormField
                key={key}
                label={t(key)}
                value={preliminary.findingsByCause[key] ?? ''}
                multiline
                onChangeText={(value) => setCauseFinding(key, value)}
              />
            ))}
            <FormField
              label={t('findings')}
              value={preliminary.findings ?? ''}
              multiline
              onChangeText={(value) =>
                setPreliminary((current) => ({ ...current, findings: value || null }))
              }
            />
            <ActionButton
              label={savingSection === 'preliminaryAssessment' ? t('saving') : t('saveSection')}
              disabled={savingSection !== null}
              onPress={savePreliminary}
            />
          </Panel>
        </>
      ) : null}
    </Page>
  );
}
