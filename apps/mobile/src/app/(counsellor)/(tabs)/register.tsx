import { useCallback, useEffect, useState } from 'react';
import { router } from 'expo-router';
import { View } from 'react-native';
import type {
  CounsellorPhcOption,
  CounsellorVillageOption,
  CoupleRegistrationCredentials,
  RegistrationDuplicateResult,
} from '@santhana/validation';
import { FormField, ChoiceField, CheckRow } from '../../../counsellor/CounsellorUi';
import { apiClient } from '../../../services/api';
import { useLanguage } from '../../../i18n';
import {
  ActionButton,
  InlineMessage,
  Page,
  PageHeader,
  Panel,
} from '../../../ui/PatientComponents';
import { AppText } from '../../../ui/AppText';
import { colors } from '../../../ui/theme';

const localToday = () => {
  const date = new Date();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${date.getFullYear()}-${month}-${day}`;
};

export default function CoupleRegistrationScreen() {
  const { language, t } = useLanguage();
  const [phcs, setPhcs] = useState<CounsellorPhcOption[]>([]);
  const [villages, setVillages] = useState<CounsellorVillageOption[]>([]);
  const [phcId, setPhcId] = useState('');
  const [villageId, setVillageId] = useState('');
  const [femaleName, setFemaleName] = useState('');
  const [femaleAge, setFemaleAge] = useState('');
  const [maleName, setMaleName] = useState('');
  const [maleAge, setMaleAge] = useState('');
  const [contactNumber, setContactNumber] = useState('');
  const [address, setAddress] = useState('');
  const [registrationDate, setRegistrationDate] = useState(localToday);
  const [duplicateReason, setDuplicateReason] = useState('');
  const [femaleConsent, setFemaleConsent] = useState(false);
  const [maleConsent, setMaleConsent] = useState(false);
  const [duplicate, setDuplicate] = useState<RegistrationDuplicateResult | null>(null);
  const [credentials, setCredentials] = useState<CoupleRegistrationCredentials | null>(null);
  const [loadingOptions, setLoadingOptions] = useState(true);
  const [loadingVillages, setLoadingVillages] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    void apiClient.getAssignedPhcs().then((result) => {
      if (active) setPhcs(result);
    }).catch((cause: unknown) => {
      if (active) setError(cause instanceof Error ? cause.message : t('loadFailed'));
    }).finally(() => {
      if (active) setLoadingOptions(false);
    });
    return () => { active = false; };
  }, [t]);

  useEffect(() => {
    let active = true;
    if (!phcId) return () => { active = false; };
    void apiClient.getPhcVillages(phcId).then((result) => {
      if (active) setVillages(result);
    }).catch((cause: unknown) => {
      if (active) setError(cause instanceof Error ? cause.message : t('loadFailed'));
    }).finally(() => {
      if (active) setLoadingVillages(false);
    });
    return () => { active = false; };
  }, [phcId, t]);

  const identity = useCallback(() => ({
    femaleName,
    femaleAge: Number(femaleAge),
    maleName,
    maleAge: Number(maleAge),
    contactNumber,
    phcId,
    villageId,
  }), [contactNumber, femaleAge, femaleName, maleAge, maleName, phcId, villageId]);

  const checkDuplicates = async () => {
    setBusy(true);
    setError(null);
    setNotice(null);
    setDuplicate(null);
    try {
      const result = await apiClient.checkRegistrationDuplicates(identity());
      setDuplicate(result);
      if (result.requiresDoctorReview) {
        setError(t('doctorReviewRequired'));
      } else {
        setNotice(result.possibleMatch ? t('duplicateNeedsReason') : t('noDuplicate'));
      }
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : t('requestFailed'));
    } finally {
      setBusy(false);
    }
  };

  const register = async () => {
    if (!duplicate || duplicate.requiresDoctorReview) return;
    if (duplicate.possibleMatch && duplicateReason.trim().length < 5) {
      setError(t('duplicateReasonRequired'));
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const result = await apiClient.registerCouple({
        ...identity(),
        registrationDate,
        address,
        ...(duplicateReason.trim() ? { duplicateReason: duplicateReason.trim() } : {}),
        femaleConsent,
        maleConsent,
        consentLanguage: language,
      });
      setCredentials(result);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : t('requestFailed'));
    } finally {
      setBusy(false);
    }
  };

  if (credentials) {
    return (
      <Page>
        <PageHeader title={t('registrationComplete')} />
        <Panel title={`${t('coupleId')}: ${credentials.coupleId}`}>
          <InlineMessage tone="info">{t('registrationWarning')}</InlineMessage>
          <Credential label={t('female')} username={credentials.female.username} password={credentials.female.temporaryPassword} />
          <Credential label={t('male')} username={credentials.male.username} password={credentials.male.temporaryPassword} />
          <ActionButton
            label={t('done')}
            onPress={() => router.replace('/(counsellor)/(tabs)')}
          />
        </Panel>
      </Page>
    );
  }

  return (
    <Page>
      <PageHeader title={t('registerCouple')} />
      <Panel title={t('registerCouple')}>
        {error ? <InlineMessage>{error}</InlineMessage> : null}
        {error && phcs.length === 0 ? (
          <ActionButton
            label={t('retry')}
            secondary
            disabled={loadingOptions}
            onPress={() => {
              setLoadingOptions(true);
              setError(null);
              void apiClient.getAssignedPhcs().then(setPhcs).catch((cause: unknown) => {
                setError(cause instanceof Error ? cause.message : t('loadFailed'));
              }).finally(() => setLoadingOptions(false));
            }}
          />
        ) : null}
        {notice ? <InlineMessage tone="info">{notice}</InlineMessage> : null}
        <FormField
          label={t('femaleName')}
          value={femaleName}
          onChangeText={(value) => { setFemaleName(value); setDuplicate(null); }}
        />
        <FormField
          label={`${t('female')} — ${t('age')}`}
          value={femaleAge}
          keyboardType="number-pad"
          onChangeText={(value) => { setFemaleAge(value); setDuplicate(null); }}
        />
        <FormField
          label={t('maleName')}
          value={maleName}
          onChangeText={(value) => { setMaleName(value); setDuplicate(null); }}
        />
        <FormField
          label={`${t('male')} — ${t('age')}`}
          value={maleAge}
          keyboardType="number-pad"
          onChangeText={(value) => { setMaleAge(value); setDuplicate(null); }}
        />
        <FormField
          label={t('contactNumber')}
          value={contactNumber}
          keyboardType="phone-pad"
          onChangeText={(value) => { setContactNumber(value); setDuplicate(null); }}
        />
        <FormField
          label={t('address')}
          value={address}
          multiline
          onChangeText={setAddress}
        />
        <FormField
          label={t('registrationDate')}
          value={registrationDate}
          placeholder="YYYY-MM-DD"
          onChangeText={setRegistrationDate}
        />
        {loadingOptions ? (
          <AppText size={14} color={colors.muted}>{t('loading')}</AppText>
        ) : (
          <>
            {phcs.length === 0 ? (
              <InlineMessage tone="info">{t('noAssignedPhcs')}</InlineMessage>
            ) : null}
            <ChoiceField
              label={t('selectPhc')}
              value={phcId}
              options={phcs.map((phc) => ({ value: phc.id, label: `${phc.code} — ${phc.name}` }))}
              onChange={(value) => {
                setPhcId(value);
                setVillages([]);
                setVillageId('');
                setLoadingVillages(Boolean(value));
                setDuplicate(null);
                setError(null);
                setNotice(null);
              }}
            />
            <ChoiceField
              label={t('selectVillage')}
              value={villageId}
              options={villages.map((village) => ({ value: village.id, label: village.name }))}
              onChange={(value) => { setVillageId(value); setDuplicate(null); }}
            />
            {loadingVillages ? (
              <AppText size={13} color={colors.muted}>{t('loading')}</AppText>
            ) : phcId && villages.length === 0 ? (
              <InlineMessage tone="info">{t('noVillages')}</InlineMessage>
            ) : null}
          </>
        )}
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
        <AppText size={13} color={colors.muted}>{t('registrationConsentHelp')}</AppText>
        <ActionButton
          label={t('duplicateCheck')}
          secondary
          disabled={busy || !phcId || !villageId}
          onPress={() => { void checkDuplicates(); }}
        />
        {duplicate?.possibleMatch && !duplicate.requiresDoctorReview ? (
          <FormField
            label={t('duplicateReason')}
            value={duplicateReason}
            multiline
            onChangeText={setDuplicateReason}
          />
        ) : null}
        <ActionButton
          label={busy ? t('saving') : t('submitRegistration')}
          disabled={
            busy || !duplicate || duplicate.requiresDoctorReview ||
            !femaleConsent || !maleConsent || !phcId || !villageId
          }
          onPress={() => { void register(); }}
        />
      </Panel>
    </Page>
  );
}

function Credential({
  label,
  username,
  password,
}: {
  label: string;
  username: string;
  password: string;
}) {
  const { t } = useLanguage();
  return (
    <View style={{ gap: 4, paddingVertical: 6 }}>
      <AppText size={15} weight="semiBold" color={colors.navy}>{label}</AppText>
      <AppText size={14} color={colors.navy}>{t('username')}: {username}</AppText>
      <AppText size={14} color={colors.navy}>{t('password')}: {password}</AppText>
    </View>
  );
}
