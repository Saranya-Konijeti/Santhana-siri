import { useCallback, useEffect, useState } from 'react';
import { View } from 'react-native';
import { FormField, ChoiceField } from '../../../counsellor/CounsellorUi';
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

type Phc = { id: string; code: string; name: string; type: string };
type Doctor = {
  id: string;
  designation: string | null;
  user: {
    id: string;
    username: string;
    active: boolean;
    person: { name: string } | null;
  };
  phcAssignments: { phc: Phc }[];
};
type Team = { id: string; name: string; members: { counsellorId: string }[] };

export default function AdminStaffScreen() {
  const { language, t } = useLanguage();
  const [doctors, setDoctors] = useState<Doctor[]>([]);
  const [phcs, setPhcs] = useState<Phc[]>([]);
  const [teams, setTeams] = useState<Team[]>([]);
  const [name, setName] = useState('');
  const [username, setUsername] = useState('');
  const [designation, setDesignation] = useState('');
  const [phcId, setPhcId] = useState('');
  const [teamName, setTeamName] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const copy = language === 'en'
    ? {
        title: 'Staff management',
        addDoctor: 'Add a doctor',
        name: 'Full name',
        username: 'Username',
        designation: 'Designation',
        phc: 'Assigned PHC',
        createDoctor: 'Create doctor',
        doctors: 'Doctors',
        active: 'Active',
        inactive: 'Inactive',
        activate: 'Activate',
        deactivate: 'Deactivate',
        assignPhc: 'Assign PHC',
        teams: 'Counselling teams',
        teamName: 'Team name',
        createTeam: 'Create team',
        noDoctors: 'No doctors.',
        noTeams: 'No teams.',
      }
    : {
        title: 'సిబ్బంది నిర్వహణ',
        addDoctor: 'వైద్యుడిని చేర్చండి',
        name: 'పూర్తి పేరు',
        username: 'వినియోగదారు పేరు',
        designation: 'హోదా',
        phc: 'కేటాయించిన పీహెచ్‌సీ',
        createDoctor: 'వైద్యుడిని సృష్టించండి',
        doctors: 'వైద్యులు',
        active: 'క్రియాశీలం',
        inactive: 'నిష్క్రియం',
        activate: 'సక్రియం చేయండి',
        deactivate: 'నిష్క్రియం చేయండి',
        assignPhc: 'పీహెచ్‌సీ కేటాయించండి',
        teams: 'కౌన్సెలింగ్ బృందాలు',
        teamName: 'బృందం పేరు',
        createTeam: 'బృందాన్ని సృష్టించండి',
        noDoctors: 'వైద్యులు లేరు.',
        noTeams: 'బృందాలు లేవు.',
      };

  const load = useCallback(async () => {
    setBusy(true);
    setError(null);
    try {
      const [doctorRows, phcRows, teamRows] = await Promise.all([
        apiClient.request('/organisation/doctors'),
        apiClient.request('/organisation/phcs'),
        apiClient.request('/organisation/teams'),
      ]);
      setDoctors(doctorRows as Doctor[]);
      setPhcs(phcRows as Phc[]);
      setTeams(teamRows as Team[]);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : t('loadFailed'));
    } finally {
      setBusy(false);
    }
  }, [t]);

  useEffect(() => {
    void Promise.resolve().then(load);
  }, [load]);

  async function createDoctor() {
    if (!name.trim() || !username.trim()) return;
    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      const created = await apiClient.request('/organisation/doctors', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          name: name.trim(),
          username: username.trim(),
          designation: designation.trim() || undefined,
          phcId: phcId || undefined,
        }),
      }) as { temporaryPassword: string };
      setNotice(`${created.temporaryPassword}`);
      setName('');
      setUsername('');
      setDesignation('');
      setPhcId('');
      await load();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : t('requestFailed'));
    } finally {
      setBusy(false);
    }
  }

  async function changeStatus(doctor: Doctor) {
    setBusy(true);
    setError(null);
    try {
      await apiClient.request(
        `/auth/admin/users/${doctor.user.id}/${doctor.user.active ? 'deactivate' : 'activate'}`,
        { method: 'POST' },
      );
      await load();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : t('requestFailed'));
    } finally {
      setBusy(false);
    }
  }

  async function assignPhc(doctor: Doctor) {
    if (!phcId) return;
    setBusy(true);
    setError(null);
    try {
      await apiClient.request(`/organisation/doctors/${doctor.id}/phc-assignments`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ phcId }),
      });
      await load();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : t('requestFailed'));
    } finally {
      setBusy(false);
    }
  }

  async function createTeam() {
    if (!teamName.trim()) return;
    setBusy(true);
    setError(null);
    try {
      await apiClient.request('/organisation/teams', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ name: teamName.trim(), active: true }),
      });
      setTeamName('');
      await load();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : t('requestFailed'));
    } finally {
      setBusy(false);
    }
  }

  return (
    <Page refreshing={busy} onRefresh={() => void load()}>
      <PageHeader title={copy.title} subtitle={t('authorisedScope')} />
      {error ? <InlineMessage>{error}</InlineMessage> : null}
      {notice ? <InlineMessage tone="success">{notice}</InlineMessage> : null}
      <Panel title={copy.addDoctor}>
        <FormField label={copy.name} value={name} onChangeText={setName} />
        <FormField label={copy.username} value={username} onChangeText={setUsername} autoCapitalize="none" />
        <FormField label={copy.designation} value={designation} onChangeText={setDesignation} />
        <ChoiceField
          label={copy.phc}
          value={phcId}
          options={[{ value: '', label: t('notAvailable') }, ...phcs.map((phc) => ({ value: phc.id, label: `${phc.code} — ${phc.name}` }))]}
          onChange={setPhcId}
        />
        <ActionButton label={copy.createDoctor} disabled={busy} onPress={() => void createDoctor()} />
      </Panel>
      <Panel title={copy.doctors}>
        {doctors.length === 0 ? <EmptyState>{copy.noDoctors}</EmptyState> : doctors.map((doctor) => (
          <View key={doctor.id} style={{ gap: 8 }}>
            <AppText size={15} weight="semiBold" color={colors.navy}>
              {doctor.user.person?.name ?? doctor.user.username}
            </AppText>
            <AppText size={13} color={colors.muted}>
              {doctor.user.username} · {doctor.user.active ? copy.active : copy.inactive}
            </AppText>
            <AppText size={13} color={colors.navy}>
              {doctor.phcAssignments.map(({ phc }) => phc.code).join(', ') || t('notAvailable')}
            </AppText>
            <ActionButton
              label={doctor.user.active ? copy.deactivate : copy.activate}
              secondary
              disabled={busy}
              onPress={() => void changeStatus(doctor)}
            />
            {phcId ? (
              <ActionButton label={copy.assignPhc} secondary disabled={busy} onPress={() => void assignPhc(doctor)} />
            ) : null}
          </View>
        ))}
      </Panel>
      <Panel title={copy.teams}>
        <FormField label={copy.teamName} value={teamName} onChangeText={setTeamName} />
        <ActionButton label={copy.createTeam} disabled={busy} onPress={() => void createTeam()} />
        {teams.length === 0 ? <EmptyState>{copy.noTeams}</EmptyState> : teams.map((team) => (
          <AppText key={team.id} size={14} color={colors.navy}>
            {team.name} · {team.members.length}
          </AppText>
        ))}
      </Panel>
    </Page>
  );
}
