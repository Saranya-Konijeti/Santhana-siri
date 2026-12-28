import { useCallback, useEffect, useMemo, useState } from 'react';
import { View } from 'react-native';
import { ChoiceField, FormField } from '../counsellor/CounsellorUi';
import { useLanguage } from '../i18n';
import { apiClient } from '../services/api';
import {
  ActionButton,
  EmptyState,
  InlineMessage,
  Panel,
} from '../ui/PatientComponents';
import { AppText } from '../ui/AppText';
import { colors } from '../ui/theme';

type Phc = { id: string; code: string; name: string };
type Counsellor = {
  id: string;
  counsellorId: string;
  designation: string | null;
  user: {
    id: string;
    username: string;
    active: boolean;
    person: { name: string; sex: string } | null;
  };
  phcAssignments: { phc: Phc }[];
  assignments: { couple: { id: string; coupleId: string } }[];
};
type Team = { id: string; name: string; members: { counsellorId: string }[] };
type Couple = {
  id: string;
  coupleId: string;
  status: string;
  phc: { code: string; name: string };
  assignments: { counsellorId: string; counsellor: { counsellorId: string; user: { username: string } } }[];
};

export function DoctorCounsellorManagement() {
  const { language, t } = useLanguage();
  const [phcs, setPhcs] = useState<Phc[]>([]);
  const [counsellors, setCounsellors] = useState<Counsellor[]>([]);
  const [teams, setTeams] = useState<Team[]>([]);
  const [name, setName] = useState('');
  const [username, setUsername] = useState('');
  const [designation, setDesignation] = useState('');
  const [sex, setSex] = useState('UNKNOWN');
  const [phcId, setPhcId] = useState('');
  const [teamId, setTeamId] = useState('');
  const [teamMemberId, setTeamMemberId] = useState('');
  const [coupleQuery, setCoupleQuery] = useState('');
  const [couple, setCouple] = useState<Couple | null>(null);
  const [assignmentCounsellorId, setAssignmentCounsellorId] = useState('');
  const [assignmentReason, setAssignmentReason] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const copy = language === 'en'
    ? {
        create: 'Create counsellor',
        name: 'Full name',
        username: 'Username',
        designation: 'Designation',
        sex: 'Counsellor sex',
        phc: 'Assigned PHC',
        counsellors: 'Counsellors',
        teams: 'Counselling teams',
        team: 'Team',
        member: 'Counsellor',
        addMember: 'Add team member',
        assignment: 'Couple assignment',
        search: 'Search Santhana Siri ID',
        find: 'Find couple',
        chooseCounsellor: 'Choose counsellor',
        reason: 'Assignment/reassignment reason',
        assign: 'Assign counsellor',
        activate: 'Activate',
        deactivate: 'Deactivate',
        noCounsellors: 'No counsellors.',
        noTeams: 'No teams.',
      }
    : {
        create: 'కౌన్సెలర్‌ను సృష్టించండి',
        name: 'పూర్తి పేరు',
        username: 'వినియోగదారు పేరు',
        designation: 'హోదా',
        sex: 'కౌన్సెలర్ లింగం',
        phc: 'కేటాయించిన పీహెచ్‌సీ',
        counsellors: 'కౌన్సెలర్లు',
        teams: 'కౌన్సెలింగ్ బృందాలు',
        team: 'బృందం',
        member: 'కౌన్సెలర్',
        addMember: 'బృంద సభ్యుడిని చేర్చండి',
        assignment: 'దంపతుల కేటాయింపు',
        search: 'సంతాన లక్ష్మి ఐడీతో వెతకండి',
        find: 'దంపతులను వెతకండి',
        chooseCounsellor: 'కౌన్సెలర్‌ను ఎంచుకోండి',
        reason: 'కేటాయింపు లేదా బదిలీ కారణం',
        assign: 'కౌన్సెలర్‌ను కేటాయించండి',
        activate: 'సక్రియం చేయండి',
        deactivate: 'నిష్క్రియం చేయండి',
        noCounsellors: 'కౌన్సెలర్లు లేరు.',
        noTeams: 'బృందాలు లేవు.',
      };

  const load = useCallback(async () => {
    setBusy(true);
    setError(null);
    try {
      const [phcRows, counsellorRows, teamRows] = await Promise.all([
        apiClient.request('/organisation/phcs'),
        apiClient.request('/organisation/counsellors'),
        apiClient.request('/organisation/teams'),
      ]);
      setPhcs(phcRows as Phc[]);
      setCounsellors(counsellorRows as Counsellor[]);
      setTeams(teamRows as Team[]);
      setTeamId((current) => current || (teamRows as Team[])[0]?.id || '');
      setTeamMemberId((current) => current || (counsellorRows as Counsellor[])[0]?.id || '');
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : t('loadFailed'));
    } finally {
      setBusy(false);
    }
  }, [t]);

  useEffect(() => {
    void Promise.resolve().then(load);
  }, [load]);

  const sexOptions = useMemo(() => [
    { value: 'UNKNOWN', label: t('notAvailable') },
    { value: 'MALE', label: t('male') },
    { value: 'FEMALE', label: t('female') },
    { value: 'OTHER', label: language === 'en' ? 'Other' : 'ఇతర' },
  ], [t]);

  async function createCounsellor() {
    if (!name.trim() || !username.trim() || !phcId) return;
    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      const created = await apiClient.request('/organisation/counsellors', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          name: name.trim(),
          username: username.trim(),
          designation: designation.trim() || undefined,
          sex,
          phcId,
        }),
      }) as { temporaryPassword: string };
      setNotice(created.temporaryPassword);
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

  async function changeStatus(counsellor: Counsellor) {
    setBusy(true);
    setError(null);
    try {
      await apiClient.request(`/organisation/counsellors/${counsellor.id}`, {
        method: 'PATCH',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ active: !counsellor.user.active }),
      });
      await load();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : t('requestFailed'));
    } finally {
      setBusy(false);
    }
  }

  async function addTeamMember() {
    if (!teamId || !teamMemberId) return;
    setBusy(true);
    setError(null);
    try {
      await apiClient.request(`/organisation/teams/${teamId}/members/${teamMemberId}`, {
        method: 'POST',
      });
      await load();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : t('requestFailed'));
    } finally {
      setBusy(false);
    }
  }

  async function findCouple() {
    if (!coupleQuery.trim()) return;
    setBusy(true);
    setError(null);
    try {
      const rows = await apiClient.request(
        `/organisation/couples/search?q=${encodeURIComponent(coupleQuery.trim())}`,
      ) as Couple[];
      setCouple(rows[0] ?? null);
      setAssignmentCounsellorId(rows[0]?.assignments[0]?.counsellorId ?? '');
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : t('requestFailed'));
    } finally {
      setBusy(false);
    }
  }

  async function assignCouple() {
    if (!couple || !assignmentCounsellorId || assignmentReason.trim().length < 5) return;
    setBusy(true);
    setError(null);
    try {
      await apiClient.request(`/organisation/couples/${couple.id}/assignment`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          counsellorId: assignmentCounsellorId,
          reason: assignmentReason.trim(),
        }),
      });
      setAssignmentReason('');
      setNotice(t('saved'));
      await findCouple();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : t('requestFailed'));
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      {error ? <InlineMessage>{error}</InlineMessage> : null}
      {notice ? <InlineMessage tone="success">{notice}</InlineMessage> : null}
      <Panel title={copy.create}>
        <FormField label={copy.name} value={name} onChangeText={setName} />
        <FormField label={copy.username} value={username} onChangeText={setUsername} autoCapitalize="none" />
        <FormField label={copy.designation} value={designation} onChangeText={setDesignation} />
        <ChoiceField label={copy.sex} value={sex} options={sexOptions} onChange={setSex} />
        <ChoiceField
          label={copy.phc}
          value={phcId}
          options={phcs.map((phc) => ({ value: phc.id, label: `${phc.code} — ${phc.name}` }))}
          onChange={setPhcId}
        />
        <ActionButton label={copy.create} disabled={busy || !phcId} onPress={() => void createCounsellor()} />
      </Panel>
      <Panel title={copy.counsellors}>
        {counsellors.length === 0 ? <EmptyState>{copy.noCounsellors}</EmptyState> : counsellors.map((counsellor) => (
          <View key={counsellor.id} style={{ gap: 7 }}>
            <AppText size={15} weight="semiBold" color={colors.navy}>
              {counsellor.user.person?.name ?? counsellor.user.username}
            </AppText>
            <AppText size={13} color={colors.muted}>
              {counsellor.counsellorId} · {counsellor.user.username}
            </AppText>
            <AppText size={13} color={colors.navy}>
              {counsellor.phcAssignments.map(({ phc }) => phc.code).join(', ') || t('notAvailable')}
              {' · '}
              {counsellor.assignments.length}
            </AppText>
            <ActionButton
              label={counsellor.user.active ? copy.deactivate : copy.activate}
              secondary
              disabled={busy}
              onPress={() => void changeStatus(counsellor)}
            />
          </View>
        ))}
      </Panel>
      <Panel title={copy.teams}>
        {teams.length === 0 ? <EmptyState>{copy.noTeams}</EmptyState> : (
          <>
            <ChoiceField
              label={copy.team}
              value={teamId}
              options={teams.map((team) => ({ value: team.id, label: team.name }))}
              onChange={setTeamId}
            />
            <ChoiceField
              label={copy.member}
              value={teamMemberId}
              options={counsellors.map((counsellor) => ({
                value: counsellor.id,
                label: `${counsellor.counsellorId} — ${counsellor.user.username}`,
              }))}
              onChange={setTeamMemberId}
            />
            <ActionButton label={copy.addMember} disabled={busy || !teamId || !teamMemberId} onPress={() => void addTeamMember()} />
          </>
        )}
      </Panel>
      <Panel title={copy.assignment}>
        <FormField label={copy.search} value={coupleQuery} onChangeText={setCoupleQuery} autoCapitalize="characters" />
        <ActionButton label={copy.find} disabled={busy} onPress={() => void findCouple()} />
        {couple ? (
          <>
            <AppText size={15} weight="semiBold" color={colors.navy}>
              {couple.coupleId} · {couple.phc.code}
            </AppText>
            <ChoiceField
              label={copy.chooseCounsellor}
              value={assignmentCounsellorId}
              options={counsellors.filter((item) => item.user.active).map((item) => ({
                value: item.id,
                label: `${item.counsellorId} — ${item.user.username}`,
              }))}
              onChange={setAssignmentCounsellorId}
            />
            <FormField label={copy.reason} value={assignmentReason} onChangeText={setAssignmentReason} multiline />
            <ActionButton label={copy.assign} disabled={busy || assignmentReason.trim().length < 5} onPress={() => void assignCouple()} />
          </>
        ) : null}
      </Panel>
    </>
  );
}
