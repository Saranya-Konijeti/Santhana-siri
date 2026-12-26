import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import type { PropsWithChildren } from 'react';
import type { PatientPortalResponse } from '@santhana/validation';
import { useLanguage } from '../i18n';
import type { MessageKey } from '../i18n';
import { apiClient } from '../services/api';
import { errorMessageKey } from '../services/errors';
import { cleanupTemporaryReports } from '../services/report-files';

interface PatientPortalContextValue {
  portal: PatientPortalResponse | null;
  loading: boolean;
  error: MessageKey | null;
  refresh(): Promise<void>;
}

const PatientPortalContext = createContext<PatientPortalContextValue | null>(
  null,
);

export function PatientPortalProvider({ children }: PropsWithChildren) {
  const { language } = useLanguage();
  const [portal, setPortal] = useState<PatientPortalResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<MessageKey | null>(null);

  const refresh = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      await cleanupTemporaryReports();
    } catch {
      setPortal(null);
      setError('secureFilesFailed');
      setLoading(false);
      return;
    }
    try {
      setPortal(await apiClient.getPatientPortal());
    } catch (caught) {
      setPortal(null);
      setError(errorMessageKey(caught, 'loadFailed'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void Promise.resolve().then(refresh);
  }, [refresh, language]);

  const value = useMemo(
    () => ({ portal, loading, error, refresh }),
    [error, loading, portal, refresh],
  );

  return (
    <PatientPortalContext.Provider value={value}>
      {children}
    </PatientPortalContext.Provider>
  );
}

export function usePatientPortal(): PatientPortalContextValue {
  const context = useContext(PatientPortalContext);
  if (!context) {
    throw new Error(
      'usePatientPortal must be used inside PatientPortalProvider.',
    );
  }
  return context;
}
