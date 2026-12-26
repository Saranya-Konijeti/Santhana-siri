import { ApiClientError } from '@santhana/api-client';
import type { MessageKey } from '../i18n';

export function errorMessageKey(
  error: unknown,
  fallback: MessageKey = 'requestFailed',
): MessageKey {
  if (error instanceof ApiClientError) {
    if (error.status === 0) return 'apiAddressMissing';
    if (error.status === 401) return 'sessionExpired';
    return fallback;
  }
  if (error instanceof TypeError) return 'connectionFailed';
  return fallback;
}
