import { useCallback, useEffect, useState } from 'react';
import { View } from 'react-native';
import { ChoiceField, FormField } from '../../../counsellor/CounsellorUi';
import { useLanguage } from '../../../i18n';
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

type Phc = { id: string; code: string; name: string; type: 'PHC' | 'UPHC' };
type Village = { id: string; name: string; code: string | null; phcId: string };

export default function AdminLocationsScreen() {
  const { language, t } = useLanguage();
  const [phcs, setPhcs] = useState<Phc[]>([]);
  const [villages, setVillages] = useState<Village[]>([]);
  const [selectedPhc, setSelectedPhc] = useState('');
  const [code, setCode] = useState('');
  const [name, setName] = useState('');
  const [type, setType] = useState<'PHC' | 'UPHC'>('PHC');
  const [villageName, setVillageName] = useState('');
  const [villageCode, setVillageCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const copy = language === 'en'
    ? {
        title: 'PHCs & villages',
        addFacility: 'Add a PHC or UPHC',
        code: 'Facility code',
        name: 'Facility name',
        type: 'Facility type',
        create: 'Create facility',
        facilities: 'Facilities',
        villages: 'Villages',
        villageName: 'Village name',
        villageCode: 'Village code',
        createVillage: 'Create village',
        selectFacility: 'Select facility',
        noFacilities: 'No facilities.',
        noVillages: 'No villages.',
      }
    : {
        title: 'పీహెచ్‌సీలు & గ్రామాలు',
        addFacility: 'పీహెచ్‌సీ లేదా యూపీహెచ్‌సీ చేర్చండి',
        code: 'కేంద్రం కోడ్',
        name: 'కేంద్రం పేరు',
        type: 'కేంద్రం రకం',
        create: 'కేంద్రాన్ని సృష్టించండి',
        facilities: 'ఆరోగ్య కేంద్రాలు',
        villages: 'గ్రామాలు',
        villageName: 'గ్రామం పేరు',
        villageCode: 'గ్రామం కోడ్',
        createVillage: 'గ్రామాన్ని సృష్టించండి',
        selectFacility: 'కేంద్రాన్ని ఎంచుకోండి',
        noFacilities: 'కేంద్రాలు లేవు.',
        noVillages: 'గ్రామాలు లేవు.',
      };

  const loadPhcs = useCallback(async () => {
    setBusy(true);
    setError(null);
    try {
      const rows = await apiClient.request('/organisation/phcs') as Phc[];
      setPhcs(rows);
      setSelectedPhc((current) => current || rows[0]?.id || '');
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : t('loadFailed'));
    } finally {
      setBusy(false);
    }
  }, [t]);

  const loadVillages = useCallback(async () => {
    if (!selectedPhc) {
      setVillages([]);
      return;
    }
    setBusy(true);
    try {
      setVillages(await apiClient.request(`/organisation/phcs/${selectedPhc}/villages`) as Village[]);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : t('loadFailed'));
    } finally {
      setBusy(false);
    }
  }, [selectedPhc, t]);

  useEffect(() => {
    void Promise.resolve().then(loadPhcs);
  }, [loadPhcs]);

  useEffect(() => {
    void Promise.resolve().then(loadVillages);
  }, [loadVillages]);

  async function createPhc() {
    if (!code.trim() || !name.trim()) return;
    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      const created = await apiClient.request('/organisation/phcs', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ code: code.trim(), name: name.trim(), type }),
      }) as Phc;
      setCode('');
      setName('');
      setSelectedPhc(created.id);
      await loadPhcs();
      setNotice(copy.create);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : t('requestFailed'));
    } finally {
      setBusy(false);
    }
  }

  async function createVillage() {
    if (!selectedPhc || !villageName.trim()) return;
    setBusy(true);
    setError(null);
    try {
      await apiClient.request(`/organisation/phcs/${selectedPhc}/villages`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          name: villageName.trim(),
          code: villageCode.trim() || undefined,
        }),
      });
      setVillageName('');
      setVillageCode('');
      await loadVillages();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : t('requestFailed'));
    } finally {
      setBusy(false);
    }
  }

  return (
    <Page refreshing={busy} onRefresh={() => void loadPhcs()}>
      <PageHeader title={copy.title} subtitle={t('authorisedScope')} />
      {error ? <InlineMessage>{error}</InlineMessage> : null}
      {notice ? <InlineMessage tone="success">{notice}</InlineMessage> : null}
      <Panel title={copy.addFacility}>
        <FormField label={copy.code} value={code} onChangeText={setCode} autoCapitalize="characters" />
        <FormField label={copy.name} value={name} onChangeText={setName} />
        <ChoiceField
          label={copy.type}
          value={type}
          options={[{ value: 'PHC', label: 'PHC' }, { value: 'UPHC', label: 'UPHC' }]}
          onChange={(value) => setType(value as 'PHC' | 'UPHC')}
        />
        <ActionButton label={copy.create} disabled={busy} onPress={() => void createPhc()} />
      </Panel>
      <Panel title={copy.facilities}>
        {phcs.length === 0 ? <EmptyState>{copy.noFacilities}</EmptyState> : (
          <ChoiceField
            label={copy.selectFacility}
            value={selectedPhc}
            options={phcs.map((phc) => ({ value: phc.id, label: `${phc.code} — ${phc.name}` }))}
            onChange={setSelectedPhc}
          />
        )}
        {phcs.map((phc) => (
          <View key={phc.id}>
            <AppText size={14} weight="semiBold" color={colors.navy}>{phc.code} — {phc.name}</AppText>
            <AppText size={12} color={colors.muted}>{phc.type}</AppText>
          </View>
        ))}
      </Panel>
      <Panel title={copy.villages}>
        <FormField label={copy.villageName} value={villageName} onChangeText={setVillageName} />
        <FormField label={copy.villageCode} value={villageCode} onChangeText={setVillageCode} />
        <ActionButton label={copy.createVillage} disabled={busy || !selectedPhc} onPress={() => void createVillage()} />
        {villages.length === 0 ? <EmptyState>{copy.noVillages}</EmptyState> : villages.map((village) => (
          <AppText key={village.id} size={14} color={colors.navy}>
            {village.name}{village.code ? ` · ${village.code}` : ''}
          </AppText>
        ))}
      </Panel>
    </Page>
  );
}
