import { useCallback, useEffect, useState } from 'react';
import { useLocalSearchParams } from 'expo-router';
import * as DocumentPicker from 'expo-document-picker';
import * as ImagePicker from 'expo-image-picker';
import { File } from 'expo-file-system';
import { View } from 'react-native';
import type {
  CounsellorDocument,
  DocumentCategory,
  DocumentPartnerScope,
} from '@santhana/validation';
import { FormField, ChoiceField } from '../../../../counsellor/CounsellorUi';
import { apiClient } from '../../../../services/api';
import { formatDate, localizedCategory, localizedStatus, useLanguage } from '../../../../i18n';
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

interface SelectedDocument {
  file: File;
  name: string;
  size: number;
  deleteAfterUpload: boolean;
}

const categories: DocumentCategory[] = [
  'LABORATORY',
  'ULTRASOUND',
  'SEMEN_ANALYSIS',
  'PRESCRIPTION',
  'SPECIALIST_CONSULTATION',
  'REFERRAL',
  'OTHER',
];

export default function CounsellorDocumentsScreen() {
  const { coupleId } = useLocalSearchParams<{ coupleId: string }>();
  const { language, t } = useLanguage();
  const [documents, setDocuments] = useState<CounsellorDocument[]>([]);
  const [selected, setSelected] = useState<SelectedDocument | null>(null);
  const [documentName, setDocumentName] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState<DocumentCategory>('OTHER');
  const [partnerScope, setPartnerScope] = useState<DocumentPartnerScope>('BOTH');
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      setDocuments(await apiClient.listCounsellorDocuments(coupleId));
      setError(null);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : t('loadFailed'));
    } finally {
      setLoading(false);
    }
  }, [coupleId, t]);
  useEffect(() => {
    let active = true;
    apiClient.listCounsellorDocuments(coupleId).then((result) => {
      if (active) {
        setDocuments(result);
        setError(null);
      }
    }).catch((cause: unknown) => {
      if (active) setError(cause instanceof Error ? cause.message : t('loadFailed'));
    }).finally(() => {
      if (active) setLoading(false);
    });
    return () => { active = false; };
  }, [coupleId, t]);

  useEffect(() => () => {
    if (selected?.deleteAfterUpload) {
      try {
        selected.file.delete();
      } catch (cause) {
        console.warn('Could not remove temporary image asset.', cause);
      }
    }
  }, [selected]);

  const acceptAsset = (
    uri: string,
    name: string,
    deleteAfterUpload: boolean,
  ) => {
    try {
      const file = new File(uri);
      const fileName = name || file.name;
      setSelected({
        file,
        name: fileName,
        size: file.size,
        deleteAfterUpload,
      });
      setError(null);
      setNotice(null);
      if (!documentName) setDocumentName(fileName.replace(/\.[^.]+$/, ''));
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : t('filePickFailed'));
    }
  };

  const chooseFile = async () => {
    try {
      const result = await DocumentPicker.getDocumentAsync({
        type: ['application/pdf', 'image/*'],
        copyToCacheDirectory: false,
      });
      if (result.canceled) return;
      const asset = result.assets[0];
      if (asset) acceptAsset(asset.uri, asset.name, false);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : t('filePickFailed'));
    }
  };

  const takePhoto = async () => {
    try {
      const permission = await ImagePicker.requestCameraPermissionsAsync();
      if (!permission.granted) {
        setError(t('cameraPermissionDenied'));
        return;
      }
      const result = await ImagePicker.launchCameraAsync({
        mediaTypes: ['images'],
        quality: 1,
      });
      if (result.canceled) return;
      const asset = result.assets[0];
      if (asset) acceptAsset(asset.uri, asset.fileName ?? '', true);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : t('cameraFailed'));
    }
  };

  const upload = async () => {
    if (!selected) {
      setError(t('noFileSelected'));
      return;
    }
    if (selected.size > 15 * 1024 * 1024) {
      setError(t('fileTooLarge'));
      return;
    }
    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      const formData = new FormData();
      formData.append('file', selected.file, selected.name);
      await apiClient.uploadCounsellorDocument(
        coupleId,
        { documentName, category, description, partnerScope },
        formData,
      );
      setSelected(null);
      setDocumentName('');
      setDescription('');
      setNotice(t('documentUploaded'));
      await load();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : t('requestFailed'));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Page onRefresh={() => { void load(); }} refreshing={loading}>
      <PageHeader title={t('documents')} subtitle={coupleId} />
      {error ? <InlineMessage>{error}</InlineMessage> : null}
      {error && documents.length === 0 ? (
        <ActionButton label={t('retry')} secondary onPress={() => { void load(); }} />
      ) : null}
      {notice ? <InlineMessage tone="success">{notice}</InlineMessage> : null}
      <Panel title={t('uploadDocument')}>
        <View style={{ gap: 8 }}>
          <ActionButton label={t('takePhoto')} secondary onPress={() => { void takePhoto(); }} />
          <ActionButton label={t('chooseFile')} secondary onPress={() => { void chooseFile(); }} />
        </View>
        {selected ? (
          <AppText size={13} color={colors.muted}>
            {t('fileName')}: {selected.name} ({Math.ceil(selected.size / 1024)} KB)
          </AppText>
        ) : null}
        <FormField label={t('documentName')} value={documentName} onChangeText={setDocumentName} />
        <ChoiceField
          label={t('documentCategory')}
          value={category}
          options={categories.map((value) => ({
            value,
            label: localizedCategory(value, language),
          }))}
          onChange={(value) => setCategory(value as DocumentCategory)}
        />
        <FormField label={t('documentDescription')} value={description} multiline onChangeText={setDescription} />
        <ChoiceField
          label={t('partnerScope')}
          value={partnerScope}
          options={[
            { value: 'BOTH', label: t('documentScopeBoth') },
            { value: 'FEMALE', label: t('female') },
            { value: 'MALE', label: t('male') },
          ]}
          onChange={(value) => setPartnerScope(value as DocumentPartnerScope)}
        />
        <ActionButton
          label={busy ? t('uploading') : t('uploadDocument')}
          disabled={busy || !selected}
          onPress={() => { void upload(); }}
        />
      </Panel>
      <Panel title={t('reports')}>
        {loading ? <EmptyState>{t('loading')}</EmptyState> : null}
        {!loading && documents.length === 0 ? <EmptyState>{t('noDocuments')}</EmptyState> : null}
        {documents.map((document) => (
          <View key={document.id} style={{ gap: 4, borderBottomWidth: 1, borderBottomColor: colors.border, paddingBottom: 10 }}>
            <AppText size={15} weight="semiBold" color={colors.navy}>{document.documentName}</AppText>
            <AppText size={13} color={colors.muted}>
              {localizedCategory(document.category, language)} · {formatDate(document.uploadedAt, language, t('emptyStatus'))}
            </AppText>
            <AppText size={13} color={colors.teal}>{localizedStatus(document.status, language)}</AppText>
            {document.reviews[0] ? (
              <AppText size={13} color={colors.muted}>{document.reviews[0].reviewNotes}</AppText>
            ) : null}
          </View>
        ))}
      </Panel>
    </Page>
  );
}
