import { useEffect, useMemo, useState } from 'react';
import { useLocalSearchParams, usePreventRemove } from 'expo-router';
import { Alert, View } from 'react-native';
import type {
  CaseSheetHistoryResponse,
  CaseSheetHistorySection,
  CounsellorCouple,
} from '@santhana/validation';
import { ApiClientError } from '@santhana/api-client';
import { apiClient } from '../../../../services/api';
import { historyFields } from '../../../../counsellor/history-fields';
import {
  ChoiceField,
  CheckRow,
  FormField,
} from '../../../../counsellor/CounsellorUi';
import { useLanguage } from '../../../../i18n';
import {
  ActionButton,
  InlineMessage,
  Page,
  PageHeader,
  Panel,
} from '../../../../ui/PatientComponents';
import { AppText } from '../../../../ui/AppText';
import { colors } from '../../../../ui/theme';

const sections: CaseSheetHistorySection[] = [
  'presentingComplaint',
  'femaleHistory',
  'maleHistory',
  'sexualHistory',
  'lifestyleHistory',
];

export default function CaseHistoryScreen() {
  const { coupleId } = useLocalSearchParams<{ coupleId: string }>();
  const { language, t } = useLanguage();
  const [couple, setCouple] = useState<CounsellorCouple | null>(null);
  const [history, setHistory] = useState<CaseSheetHistoryResponse | null>(null);
  const [step, setStep] = useState(0);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(true);
  const [femaleConsent, setFemaleConsent] = useState(false);
  const [maleConsent, setMaleConsent] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const section = sections[step]!;

  useEffect(() => {
    let active = true;
    void Promise.all([
      apiClient.getMyCouples(),
      apiClient.getCaseSheetHistory(coupleId),
    ]).then(([couples, caseHistory]) => {
      if (!active) return;
      setCouple(couples.find((item) => item.id === coupleId) ?? null);
      setHistory(caseHistory);
      setError(null);
    }).catch((cause: unknown) => {
      if (active) setError(cause instanceof Error ? cause.message : t('loadFailed'));
    }).finally(() => {
      if (active) setLoading(false);
    });
    return () => { active = false; };
  }, [coupleId, t]);

  const reload = async () => {
    setLoading(true);
    try {
      const [couples, caseHistory] = await Promise.all([
        apiClient.getMyCouples(),
        apiClient.getCaseSheetHistory(coupleId),
      ]);
      setCouple(couples.find((item) => item.id === coupleId) ?? null);
      setHistory(caseHistory);
      setSaved(true);
      setError(null);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : t('loadFailed'));
    } finally {
      setLoading(false);
    }
  };

  const title = useMemo(() => t(section), [section, t]);
  const sectionLocked = history?.versions.some(
    (version) => version.section === section && version.signedLocked,
  ) ?? false;
  const sexualConsentRecorded = history?.sexualHistory.consentRecorded ?? false;
  const canViewSexualHistory = sexualConsentRecorded || (femaleConsent && maleConsent);

  usePreventRemove(!saved, ({ repeat }) => {
    Alert.alert(t('unsavedChangesTitle'), t('unsavedChangesWarning'), [
      { text: t('continueEditing'), style: 'cancel' },
      {
        text: t('discardChanges'),
        style: 'destructive',
        onPress: () => {
          setSaved(true);
          repeat();
        },
      },
    ]);
  });

  const updateField = (path: string, inputValue: string, input: string) => {
    if (!history) return;
    const value = input === 'number'
      ? inputValue === '' ? null : Number(inputValue)
      : inputValue === '' ? null : inputValue;
    setHistory((current) => {
      if (!current) return current;
      switch (section) {
        case 'presentingComplaint': {
          const data = { ...current.presentingComplaint };
          Object.assign(data, { [path]: value });
          return { ...current, presentingComplaint: data };
        }
        case 'femaleHistory': {
          const data = { ...current.femaleHistory };
          Object.assign(data, { [path]: value });
          return { ...current, femaleHistory: data };
        }
        case 'maleHistory': {
          const data = { ...current.maleHistory };
          Object.assign(data, { [path]: value });
          return { ...current, maleHistory: data };
        }
        case 'sexualHistory': {
          const data = { ...current.sexualHistory };
          Object.assign(data, { [path]: value });
          return { ...current, sexualHistory: data };
        }
        case 'lifestyleHistory': {
          const [partner, key] = path.split('.');
          if (partner !== 'female' && partner !== 'male') return current;
          const partnerData = { ...current.lifestyleHistory[partner] };
          Object.assign(partnerData, { [key!]: value });
          return {
            ...current,
            lifestyleHistory: {
              ...current.lifestyleHistory,
              [partner]: partnerData,
            },
          };
        }
      }
    });
    setSaved(false);
    setError(null);
  };

  const save = async () => {
    if (!history) return;
    if (section === 'sexualHistory' && !canViewSexualHistory) {
      setError(t('consentRequired'));
      return;
    }
    setSaving(true);
    setError(null);
    try {
      const result = await saveSection(
        section,
        history,
        history.sectionVersions[section],
        language,
      );
      setHistory((current) => {
        if (!current) return current;
        return {
          ...current,
          sectionVersions: {
            ...current.sectionVersions,
            [section]: result.versionNumber,
          },
          statuses: { ...current.statuses, [section]: result.status },
          versions: [
            ...current.versions,
            {
              id: result.id,
              section: result.section,
              versionNumber: result.versionNumber,
              changedByUserId: result.changedByUserId,
              changedAt: result.savedAt,
              changeSummary: null,
              signedLocked: false,
            },
          ],
        };
      });
      setSaved(true);
    } catch (cause) {
      if (cause instanceof ApiClientError && cause.status === 409) {
        try {
          setHistory(await apiClient.getCaseSheetHistory(history.coupleId));
          setSaved(true);
          setError(t('conflictReload'));
        } catch (reloadCause) {
          setError(reloadCause instanceof Error ? reloadCause.message : t('loadFailed'));
        }
      } else {
        setError(cause instanceof Error ? cause.message : t('requestFailed'));
      }
    } finally {
      setSaving(false);
    }
  };

  const addObstetricRecord = () => {
    if (!history) return;
    setHistory((current) => current ? {
      ...current,
      femaleHistory: {
        ...current.femaleHistory,
        obstetricHistory: [
          ...current.femaleHistory.obstetricHistory,
          { year: null, outcome: null, modeOfDelivery: null, additionalDetails: null },
        ],
      },
    } : current);
    setSaved(false);
  };

  const updateObstetric = (
    index: number,
    key: 'year' | 'outcome' | 'modeOfDelivery' | 'additionalDetails',
    value: string,
  ) => {
    setHistory((current) => {
      if (!current) return current;
      const records = [...current.femaleHistory.obstetricHistory];
      const updated = { ...records[index]! };
      Object.assign(updated, {
        [key]: key === 'year' && value !== '' ? Number(value) : value || null,
      });
      records[index] = updated;
      return {
        ...current,
        femaleHistory: { ...current.femaleHistory, obstetricHistory: records },
      };
    });
    setSaved(false);
  };

  if (loading) {
    return <Page><PageHeader title={t('caseSheet')} /><AppText>{t('loading')}</AppText></Page>;
  }

  const valueAtPath = (path: string): unknown => {
    if (!history) return null;
    if (section === 'lifestyleHistory') {
      const [partner, key] = path.split('.');
      if (partner !== 'female' && partner !== 'male') return null;
      return history.lifestyleHistory[partner][key as keyof typeof history.lifestyleHistory.female];
    }
    return history[section][path as keyof typeof history[typeof section]];
  };

  return (
    <Page>
      <PageHeader
        title={t('caseSheet')}
        subtitle={couple ? `${couple.coupleId} · ${couple.registration?.femaleName} & ${couple.registration?.maleName}` : coupleId}
      />
      {error ? <InlineMessage>{error}</InlineMessage> : null}
      {!history && error ? (
        <ActionButton label={t('retry')} onPress={() => { void reload(); }} />
      ) : null}
      <Panel title={`${step + 1} / ${sections.length} · ${title}`}>
        <AppText size={13} color={colors.muted}>
          {saved ? t('saved') : t('unsaved')}
        </AppText>
        {section === 'sexualHistory' && !sexualConsentRecorded ? (
          <>
            <InlineMessage tone="info">{t('consentRequired')}</InlineMessage>
            <CheckRow
              label={t('femaleConsent')}
              checked={femaleConsent}
              onToggle={() => setFemaleConsent((value) => !value)}
            />
            <CheckRow
              label={t('maleConsent')}
              checked={maleConsent}
              onToggle={() => setMaleConsent((value) => !value)}
            />
          </>
        ) : null}
        {section !== 'sexualHistory' || canViewSexualHistory ? (
          <>
            {historyFields[section]?.map((item) => {
              const rawValue = valueAtPath(item.path);
              const currentValue = rawValue == null ? '' : String(rawValue);
              const label = item.label[language];
              if (item.input === 'yesNo') {
                return (
                  <ChoiceField
                    key={item.path}
                    label={label}
                    value={currentValue}
                    options={[
                      { value: 'YES', label: t('yes') },
                      { value: 'NO', label: t('no') },
                      { value: 'NOT_ASKED', label: t('notAsked') },
                    ]}
                    onChange={(value) => updateField(item.path, value, item.input)}
                  />
                );
              }
              if (item.input === 'select') {
                const options = item.options ?? [];
                return (
                  <ChoiceField
                    key={item.path}
                    label={label}
                    value={currentValue}
                    options={[
                      ...(
                        item.path === 'infertilityType' ||
                        item.path === 'timedAroundFertileWindow'
                          ? []
                          : [{ value: '', label: t('selectOption') }]
                      ),
                      ...options.map((option) => ({
                        value: option,
                        label: localizedOption(option, language, t),
                      })),
                    ]}
                    onChange={(value) => updateField(item.path, value, item.input)}
                  />
                );
              }
              return (
                <FormField
                  key={item.path}
                  label={label}
                  value={currentValue}
                  multiline={item.input === 'multiline'}
                  keyboardType={item.input === 'number' ? 'number-pad' : undefined}
                  placeholder={item.input === 'date' ? 'YYYY-MM-DD' : undefined}
                  onChangeText={(value) => updateField(item.path, value, item.input)}
                />
              );
            })}
            {section === 'femaleHistory' ? (
              <View style={{ gap: 8 }}>
                <AppText size={15} weight="semiBold" color={colors.navy}>
                  {language === 'en' ? 'Obstetric history' : 'ప్రసూతి చరిత్ర'}
                </AppText>
                {history?.femaleHistory.obstetricHistory.map((record, index) => (
                  <View key={`obstetric-${index}`} style={{ gap: 8, paddingTop: 8 }}>
                    <AppText size={13} color={colors.teal}>
                      {language === 'en' ? `Pregnancy ${index + 1}` : `గర్భధారణ ${index + 1}`}
                    </AppText>
                    <FormField label={language === 'en' ? 'Year' : 'సంవత్సరం'} value={record.year == null ? '' : String(record.year)} keyboardType="number-pad" onChangeText={(value) => updateObstetric(index, 'year', value)} />
                    <FormField label={language === 'en' ? 'Outcome' : 'ఫలితం'} value={record.outcome ?? ''} onChangeText={(value) => updateObstetric(index, 'outcome', value)} />
                    <FormField label={language === 'en' ? 'Mode of delivery' : 'ప్రసవ విధానం'} value={record.modeOfDelivery ?? ''} onChangeText={(value) => updateObstetric(index, 'modeOfDelivery', value)} />
                    <FormField label={language === 'en' ? 'Additional details' : 'అదనపు వివరాలు'} value={record.additionalDetails ?? ''} multiline onChangeText={(value) => updateObstetric(index, 'additionalDetails', value)} />
                  </View>
                ))}
                <ActionButton
                  label={language === 'en' ? 'Add pregnancy record' : 'గర్భధారణ వివరాన్ని జోడించండి'}
                  secondary
                  onPress={addObstetricRecord}
                />
              </View>
            ) : null}
          </>
        ) : null}
        {sectionLocked ? (
          <InlineMessage tone="info">
            {language === 'en' ? 'This section is signed and locked.' : 'ఈ విభాగం సంతకం చేసి లాక్ చేయబడింది.'}
          </InlineMessage>
        ) : null}
        <ActionButton
          label={saving ? t('saving') : t('saveSection')}
          disabled={saving || sectionLocked || (section === 'sexualHistory' && !canViewSexualHistory)}
          onPress={() => { void save(); }}
        />
        <View style={{ flexDirection: 'row', gap: 8 }}>
          {step > 0 ? (
            <View style={{ flex: 1 }}>
              <ActionButton label={t('previousStep')} secondary onPress={() => setStep((index) => index - 1)} />
            </View>
          ) : null}
          {step < sections.length - 1 ? (
            <View style={{ flex: 1 }}>
              <ActionButton label={t('nextStep')} secondary onPress={() => setStep((index) => index + 1)} />
            </View>
          ) : null}
        </View>
      </Panel>
    </Page>
  );
}

async function saveSection(
  section: CaseSheetHistorySection,
  history: CaseSheetHistoryResponse,
  expectedVersion: number,
  language: 'en' | 'te',
) {
  switch (section) {
    case 'presentingComplaint':
      return apiClient.saveCaseSheetHistory(history.coupleId, {
        section, expectedVersion, data: history.presentingComplaint,
      });
    case 'femaleHistory':
      return apiClient.saveCaseSheetHistory(history.coupleId, {
        section, expectedVersion, data: history.femaleHistory,
      });
    case 'maleHistory':
      return apiClient.saveCaseSheetHistory(history.coupleId, {
        section, expectedVersion, data: history.maleHistory,
      });
    case 'sexualHistory':
      return apiClient.saveCaseSheetHistory(history.coupleId, {
        section,
        expectedVersion,
        data: {
          ...history.sexualHistory,
          consentRecorded: true,
          femaleConsent: true,
          maleConsent: true,
          consentLanguage: language,
        },
      });
    case 'lifestyleHistory':
      return apiClient.saveCaseSheetHistory(history.coupleId, {
        section, expectedVersion, data: history.lifestyleHistory,
      });
  }
}

function localizedOption(
  value: string,
  language: 'en' | 'te',
  t: (key: 'yes' | 'no' | 'notAsked' | 'selectOption') => string,
): string {
  const common: Record<string, string> = {
    YES: t('yes'),
    NO: t('no'),
    NOT_ASKED: t('notAsked'),
  };
  if (common[value]) return common[value]!;
  const translations: Record<string, { en: string; te: string }> = {
    PRIMARY: { en: 'Primary', te: 'ప్రాథమిక' },
    SECONDARY: { en: 'Secondary', te: 'ద్వితీయ' },
    UNKNOWN: { en: 'Unknown', te: 'తెలియదు' },
    LESS_THAN_1_YEAR: { en: 'Less than 1 year', te: '1 సంవత్సరం కంటే తక్కువ' },
    '1-2_YEARS': { en: '1–2 years', te: '1–2 సంవత్సరాలు' },
    '2-5_YEARS': { en: '2–5 years', te: '2–5 సంవత్సరాలు' },
    MORE_THAN_5_YEARS: { en: 'More than 5 years', te: '5 సంవత్సరాల కంటే ఎక్కువ' },
    UNDER_1_PER_WEEK: { en: 'Less than once a week', te: 'వారానికి ఒకసారి కంటే తక్కువ' },
    '1-2_PER_WEEK': { en: '1–2 times per week', te: 'వారానికి 1–2 సార్లు' },
    '3_OR_MORE_PER_WEEK': { en: '3 or more times per week', te: 'వారానికి 3 లేదా అంతకంటే ఎక్కువ సార్లు' },
    IRREGULAR_OR_INFREQUENT: { en: 'Irregular or infrequent', te: 'అక్రమంగా లేదా అరుదుగా' },
    NOT_AWARE: { en: 'Not aware', te: 'అవగాహన లేదు' },
    NONE: { en: 'None', te: 'ఏదీ లేదు' },
    GOVERNMENT_FACILITY: { en: 'Government facility', te: 'ప్రభుత్వ కేంద్రం' },
    PRIVATE_FACILITY: { en: 'Private facility', te: 'ప్రైవేట్ కేంద్రం' },
    REGULAR: { en: 'Regular', te: 'క్రమం' },
    IRREGULAR: { en: 'Irregular', te: 'క్రమరహితం' },
    SCANTY: { en: 'Scanty', te: 'తక్కువ' },
    NORMAL: { en: 'Normal', te: 'సాధారణం' },
    HEAVY: { en: 'Heavy', te: 'ఎక్కువ' },
  };
  return translations[value]?.[language] ?? value.replaceAll('_', ' ');
}
