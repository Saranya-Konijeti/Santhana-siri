import { Directory, File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import { apiClient } from './api';

const temporaryDirectoryName = 'santhana-report-session';

const extensionByMimeType = {
  'application/pdf': 'pdf',
  'image/jpeg': 'jpg',
  'image/png': 'png',
} as const;

/** Removes report bytes left in the private cache by an interrupted app session. */
export async function cleanupTemporaryReports(): Promise<void> {
  const directory = new Directory(Paths.cache, temporaryDirectoryName);
  if (directory.exists) await directory.delete();
}

/** Streams an authorized report to a private cache file and opens the native share/view sheet. */
export async function openOrSaveReport(
  reportId: string,
  title: string,
): Promise<void> {
  const download = await apiClient.createReportDownloadUrl(reportId);
  const parsedUrl = new URL(download.downloadUrl);
  const expectedPath = `/documents/${encodeURIComponent(reportId)}/file`;
  if (
    parsedUrl.pathname !== expectedPath ||
    !parsedUrl.searchParams.has('token')
  ) {
    throw new Error('The report download response is invalid.');
  }

  const directory = new Directory(Paths.cache, temporaryDirectoryName);
  if (!directory.exists) directory.create({ intermediates: true });
  const fileName = `report-${Date.now()}-${Math.random()
    .toString(36)
    .slice(2)}.${extensionByMimeType[download.mimeType]}`;
  const localFile = new File(directory, fileName);

  try {
    const file = await File.downloadFileAsync(
      apiClient.absoluteUrl(`${parsedUrl.pathname}${parsedUrl.search}`),
      localFile,
    );
    if (!(await Sharing.isAvailableAsync())) {
      throw new Error('Native file sharing is unavailable on this device.');
    }
    await Sharing.shareAsync(file.uri, {
      mimeType: download.mimeType,
      dialogTitle: title,
    });
  } finally {
    if (localFile.exists) localFile.delete();
  }
}
