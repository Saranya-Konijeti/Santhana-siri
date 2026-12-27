import {
  analyticsDashboardSchema,
  authPrincipalSchema,
  caseSheetHistoryResponseSchema,
  caseSheetHistorySaveResultSchema,
  caseSheetHistorySaveSchema,
  caseSheetClinicalSaveSchema,
  careNotificationSchema,
  counsellorCareWorkflowSchema,
  counsellorActivitySchema,
  counsellorCoupleSchema,
  counsellorDocumentSchema,
  counsellorDocumentUploadResultSchema,
  counsellorMonitoringSchema,
  counsellorFollowUpVisitCreatedSchema,
  counsellorPhcOptionSchema,
  counsellorSessionCreatedSchema,
  counsellorVillageOptionSchema,
  clinicalWorkspaceSchema,
  coupleRegistrationCredentialsSchema,
  coupleRegistrationSchema,
  doctorReviewQueueItemSchema,
  doctorReviewSchema,
  doctorReviewSaveResultSchema,
  documentStatusUpdateSchema,
  documentStatusResultSchema,
  investigationReviewSchema,
  investigationCatalogueItemSchema,
  referralCreateSchema,
  referralCreatedSchema,
  documentSharingConsentSchema,
  documentUploadSchema,
  loginSchema,
  mobileSessionSchema,
  patientPortalResponseSchema,
  passwordChangeSchema,
  registrationDuplicateCheckSchema,
  registrationDuplicateResultSchema,
  counsellingSessionSchema,
  followUpVisitSchema,
  reportDownloadResponseSchema,
  refreshSchema,
  staffDocumentSchema,
  type AnalyticsDashboard,
  type CareNotification,
  type CaseSheetClinicalSave,
  type CaseSheetHistorySave,
  type CaseSheetHistoryResponse,
  type CaseSheetHistorySaveResult,
  type ClinicalWorkspace,
  type CounsellorCareWorkflow,
  type CounsellorActivity,
  type CounsellorCouple,
  type CounsellorDocument,
  type CounsellorDocumentUploadResult,
  type CounsellorMonitoring,
  type CounsellorFollowUpVisitCreated,
  type CounsellorPhcOption,
  type CounsellorSessionCreated,
  type CounsellorVillageOption,
  type CoupleRegistrationCredentials,
  type CounsellingSessionDraft,
  type DoctorReview,
  type DoctorReviewQueueItem,
  type DocumentStatusUpdate,
  type DocumentStatusResult,
  type DoctorReviewSaveResult,
  type InvestigationReview,
  type InvestigationCatalogueItem,
  type FollowUpVisitDraft,
  type ReferralDraft,
  type RegistrationDuplicateResult,
  type AuthPrincipalResponse,
  type MobileSession,
  type PatientPortalResponse,
  type ReportDownloadResponse,
  type StaffDocument,
} from '@santhana/validation';

export interface RefreshTokenStore {
  get(): Promise<string | null>;
  set(token: string): Promise<void>;
  clear(): Promise<void>;
}

export interface ApiClientOptions {
  baseUrl: string;
  refreshTokenStore: RefreshTokenStore;
  fetcher?: typeof fetch;
}

export class ApiClientError extends Error {
  constructor(
    message: string,
    readonly status: number,
  ) {
    super(message);
    this.name = 'ApiClientError';
  }
}

export class ApiClient {
  private readonly baseUrl: string;
  private readonly fetcher: typeof fetch;
  private accessToken: string | null = null;
  private refreshPromise: Promise<boolean> | null = null;

  constructor(private readonly options: ApiClientOptions) {
    this.baseUrl = options.baseUrl.replace(/\/+$/, '');
    this.fetcher = options.fetcher ?? fetch;
  }

  /** Returns an API URL without trusting an origin supplied by a signed URL. */
  absoluteUrl(path: string): string {
    if (!this.baseUrl) {
      throw new ApiClientError(
        'Set EXPO_PUBLIC_API_URL to the API address reachable from this device.',
        0,
      );
    }
    return `${this.baseUrl}${path.startsWith('/') ? path : `/${path}`}`;
  }

  async login(username: string, password: string): Promise<MobileSession> {
    const credentials = loginSchema.parse({ username, password });
    const response = await this.fetcher(this.absoluteUrl('/auth/mobile/login'), {
      method: 'POST',
      headers: { accept: 'application/json', 'content-type': 'application/json' },
      body: JSON.stringify(credentials),
    });
    const session = mobileSessionSchema.parse(await this.readJson(response));
    await this.options.refreshTokenStore.set(session.refreshToken);
    this.accessToken = session.accessToken;
    return session;
  }

  async restoreSession(): Promise<AuthPrincipalResponse | null> {
    const storedToken = await this.options.refreshTokenStore.get();
    if (!storedToken) return null;
    if (!(await this.refreshAccessToken())) return null;
    return this.me();
  }

  async me(): Promise<AuthPrincipalResponse> {
    return authPrincipalSchema.parse(await this.request('/auth/me'));
  }

  async getPatientPortal(): Promise<PatientPortalResponse> {
    return patientPortalResponseSchema.parse(
      await this.request('/patient/portal'),
    );
  }

  async getCounsellorDashboard(
    from: string,
    to: string,
  ): Promise<AnalyticsDashboard> {
    return this.getAnalyticsDashboard(from, to);
  }

  async getAnalyticsDashboard(
    from: string,
    to: string,
  ): Promise<AnalyticsDashboard> {
    const query = new URLSearchParams({ from, to });
    return analyticsDashboardSchema.parse(
      await this.request(`/analytics/dashboard?${query.toString()}`),
    );
  }

  async getDoctorReviewQueue(): Promise<DoctorReviewQueueItem[]> {
    return doctorReviewQueueItemSchema.array().parse(
      await this.request('/case-sheet/review-queue'),
    );
  }

  async getClinicalWorkspace(coupleId: string): Promise<ClinicalWorkspace> {
    return clinicalWorkspaceSchema.parse(
      await this.request(
        `/couples/${encodeURIComponent(coupleId)}/case-sheet/clinical`,
      ),
    );
  }

  async getClinicalCatalogue(
    coupleId: string,
  ): Promise<InvestigationCatalogueItem[]> {
    return investigationCatalogueItemSchema.array().parse(
      await this.request(
        `/couples/${encodeURIComponent(coupleId)}/case-sheet/catalogue`,
      ),
    );
  }

  async saveClinicalSection(
    coupleId: string,
    save: CaseSheetClinicalSave,
  ): Promise<DoctorReviewSaveResult> {
    const data = caseSheetClinicalSaveSchema.parse(save);
    return doctorReviewSaveResultSchema.parse(
      await this.request(
        `/couples/${encodeURIComponent(coupleId)}/case-sheet/clinical`,
        {
          method: 'PUT',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify(data),
        },
      ),
    );
  }

  async addDoctorReview(
    coupleId: string,
    review: DoctorReview,
  ): Promise<DoctorReviewSaveResult> {
    const data = doctorReviewSchema.parse(review);
    return doctorReviewSaveResultSchema.parse(
      await this.request(
        `/couples/${encodeURIComponent(coupleId)}/case-sheet/review`,
        {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify(data),
        },
      ),
    );
  }

  async reviewInvestigation(
    coupleId: string,
    review: InvestigationReview,
  ): Promise<DoctorReviewSaveResult> {
    const data = investigationReviewSchema.parse(review);
    return doctorReviewSaveResultSchema.parse(
      await this.request(
        `/couples/${encodeURIComponent(coupleId)}/case-sheet/investigations/review`,
        {
          method: 'PUT',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify(data),
        },
      ),
    );
  }

  async signOffCaseSummary(
    coupleId: string,
    summary: CaseSheetClinicalSave,
  ): Promise<DoctorReviewSaveResult> {
    const data = caseSheetClinicalSaveSchema.parse(summary);
    if (data.section !== 'caseSummary') {
      throw new TypeError('Only a case summary can be signed off.');
    }
    return doctorReviewSaveResultSchema.parse(
      await this.request(
        `/couples/${encodeURIComponent(coupleId)}/case-sheet/sign-off`,
        {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify(data),
        },
      ),
    );
  }

  async listStaffDocuments(coupleId: string): Promise<StaffDocument[]> {
    return staffDocumentSchema.array().parse(
      await this.request(
        `/couples/${encodeURIComponent(coupleId)}/documents`,
      ),
    );
  }

  async updateDocumentStatus(
    reportId: string,
    value: DocumentStatusUpdate,
  ): Promise<DocumentStatusResult> {
    const data = documentStatusUpdateSchema.parse(value);
    return documentStatusResultSchema.parse(
      await this.request(`/documents/${encodeURIComponent(reportId)}/status`, {
        method: 'PUT',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify(data),
      }),
    );
  }

  async getCounsellors(): Promise<CounsellorMonitoring[]> {
    return counsellorMonitoringSchema.array().parse(
      await this.request('/organisation/counsellors'),
    );
  }

  async getCounsellorActivity(profileId: string): Promise<CounsellorActivity> {
    return counsellorActivitySchema.parse(
      await this.request(
        `/organisation/counsellors/${encodeURIComponent(profileId)}/activity`,
      ),
    );
  }

  async getCareNotifications(): Promise<CareNotification[]> {
    return careNotificationSchema.array().parse(
      await this.request('/care/notifications'),
    );
  }

  async markCareNotificationRead(notificationId: string): Promise<void> {
    await this.request(
      `/care/notifications/${encodeURIComponent(notificationId)}/read`,
      { method: 'PUT' },
    );
  }

  async getMyCouples(): Promise<CounsellorCouple[]> {
    const response = await this.request('/couples/mine');
    return counsellorCoupleSchema.array().parse(response);
  }

  async getAssignedPhcs(): Promise<CounsellorPhcOption[]> {
    const response = await this.request('/organisation/phcs');
    return counsellorPhcOptionSchema.array().parse(response);
  }

  async getPhcVillages(phcId: string): Promise<CounsellorVillageOption[]> {
    const response = await this.request(
      `/organisation/phcs/${encodeURIComponent(phcId)}/villages`,
    );
    return counsellorVillageOptionSchema.array().parse(response);
  }

  async checkRegistrationDuplicates(
    value: unknown,
  ): Promise<RegistrationDuplicateResult> {
    const identity = registrationDuplicateCheckSchema.parse(value);
    return registrationDuplicateResultSchema.parse(
      await this.request('/couples/registration/duplicate-check', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify(identity),
      }),
    );
  }

  async registerCouple(value: unknown): Promise<CoupleRegistrationCredentials> {
    const registration = coupleRegistrationSchema.parse(value);
    return coupleRegistrationCredentialsSchema.parse(
      await this.request('/couples/registration', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify(registration),
      }),
    );
  }

  async getCaseSheetHistory(
    coupleId: string,
  ): Promise<CaseSheetHistoryResponse> {
    return caseSheetHistoryResponseSchema.parse(
      await this.request(
        `/couples/${encodeURIComponent(coupleId)}/history`,
      ),
    );
  }

  async saveCaseSheetHistory(
    coupleId: string,
    value: CaseSheetHistorySave,
  ): Promise<CaseSheetHistorySaveResult> {
    const data = caseSheetHistorySaveSchema.parse(value);
    return caseSheetHistorySaveResultSchema.parse(
      await this.request(`/couples/${encodeURIComponent(coupleId)}/history`, {
        method: 'PUT',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify(data),
      }),
    );
  }

  async getCounsellorCareWorkflow(
    coupleId: string,
  ): Promise<CounsellorCareWorkflow> {
    return counsellorCareWorkflowSchema.parse(
      await this.request(
        `/couples/${encodeURIComponent(coupleId)}/care`,
      ),
    );
  }

  async createCounsellingSession(
    coupleId: string,
    value: CounsellingSessionDraft,
  ): Promise<CounsellorSessionCreated> {
    const session = counsellingSessionSchema.parse(value);
    return counsellorSessionCreatedSchema.parse(
      await this.request(`/couples/${encodeURIComponent(coupleId)}/care/sessions`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify(session),
      }),
    );
  }

  async createFollowUpVisit(
    coupleId: string,
    value: FollowUpVisitDraft,
  ): Promise<CounsellorFollowUpVisitCreated> {
    const visit = followUpVisitSchema.parse(value);
    return counsellorFollowUpVisitCreatedSchema.parse(
      await this.request(
        `/couples/${encodeURIComponent(coupleId)}/care/follow-up-visits`,
        {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify(visit),
        },
      ),
    );
  }

  async createReferral(
    coupleId: string,
    value: ReferralDraft,
  ): Promise<{ id: string; referralId: string }> {
    const referral = referralCreateSchema.parse(value);
    return referralCreatedSchema.parse(
      await this.request(
        `/couples/${encodeURIComponent(coupleId)}/care/referrals`,
        {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify(referral),
        },
      ),
    );
  }

  async listCounsellorDocuments(
    coupleId: string,
  ): Promise<CounsellorDocument[]> {
    const response = await this.request(
      `/couples/${encodeURIComponent(coupleId)}/documents`,
    );
    return counsellorDocumentSchema.array().parse(response);
  }

  async uploadCounsellorDocument(
    coupleId: string,
    value: unknown,
    body: FormData,
  ): Promise<CounsellorDocumentUploadResult> {
    const metadata = documentUploadSchema.parse(value);
    for (const [key, fieldValue] of Object.entries(metadata)) {
      body.append(key, fieldValue ?? '');
    }
    return counsellorDocumentUploadResultSchema.parse(
      await this.request(
        `/couples/${encodeURIComponent(coupleId)}/documents`,
        { method: 'POST', body },
      ),
    );
  }

  async markNotificationRead(notificationId: string): Promise<void> {
    await this.request(
      `/patient/notifications/${encodeURIComponent(notificationId)}/read`,
      { method: 'PUT' },
    );
  }

  async createReportDownloadUrl(
    reportId: string,
  ): Promise<ReportDownloadResponse> {
    return reportDownloadResponseSchema.parse(
      await this.request(
        `/documents/${encodeURIComponent(reportId)}/download-url`,
      ),
    );
  }

  async updateReportSharingConsent(
    reportId: string,
    enabled: boolean,
    language: 'en' | 'te',
  ): Promise<void> {
    const body = documentSharingConsentSchema.parse({ enabled, language });
    await this.request(
      `/patient/reports/${encodeURIComponent(reportId)}/sharing-consent`,
      {
        method: 'PUT',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify(body),
      },
    );
  }

  async changePassword(
    currentPassword: string,
    newPassword: string,
  ): Promise<void> {
    const body = passwordChangeSchema.parse({
      currentPassword,
      newPassword,
    });
    await this.request('/auth/password/change', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(body),
    });
  }

  async logout(): Promise<void> {
    const refreshToken = await this.options.refreshTokenStore.get();
    try {
      if (refreshToken) {
        const body = refreshSchema.parse({ refreshToken });
        const response = await this.fetcher(
          this.absoluteUrl('/auth/mobile/logout'),
          {
            method: 'POST',
            headers: {
              accept: 'application/json',
              'content-type': 'application/json',
            },
            body: JSON.stringify(body),
          },
        );
        await this.readJson(response);
      }
    } finally {
      this.accessToken = null;
      await this.options.refreshTokenStore.clear();
    }
  }

  async request(path: string, init: RequestInit = {}): Promise<unknown> {
    const execute = () => {
      const headers = new Headers(init.headers);
      headers.set('accept', 'application/json');
      if (this.accessToken) {
        headers.set('authorization', `Bearer ${this.accessToken}`);
      }
      return this.fetcher(this.absoluteUrl(path), { ...init, headers });
    };

    let response = await execute();
    if (response.status === 401 && (await this.refreshAccessToken())) {
      response = await execute();
    }
    return this.readJson(response);
  }

  private async refreshAccessToken(): Promise<boolean> {
    if (this.refreshPromise) return this.refreshPromise;
    this.refreshPromise = this.rotateRefreshToken();
    try {
      return await this.refreshPromise;
    } finally {
      this.refreshPromise = null;
    }
  }

  private async rotateRefreshToken(): Promise<boolean> {
    const refreshToken = await this.options.refreshTokenStore.get();
    if (!refreshToken) {
      this.accessToken = null;
      return false;
    }
    const body = refreshSchema.parse({ refreshToken });
    const response = await this.fetcher(
      this.absoluteUrl('/auth/mobile/refresh'),
      {
        method: 'POST',
        headers: {
          accept: 'application/json',
          'content-type': 'application/json',
        },
        body: JSON.stringify(body),
      },
    );
    if (response.status === 401 || response.status === 403) {
      this.accessToken = null;
      await this.options.refreshTokenStore.clear();
      return false;
    }
    const session = mobileSessionSchema.parse(await this.readJson(response));
    await this.options.refreshTokenStore.set(session.refreshToken);
    this.accessToken = session.accessToken;
    return true;
  }

  private async readJson(response: Response): Promise<unknown> {
    const body = (await response.json().catch(() => null)) as
      | { message?: unknown }
      | null;
    if (!response.ok) {
      const message =
        typeof body?.message === 'string'
          ? body.message
          : `Request failed (${response.status}).`;
      throw new ApiClientError(message, response.status);
    }
    return body;
  }
}

export async function getHealth(baseUrl: string): Promise<Response> {
  return fetch(`${baseUrl.replace(/\/$/, '')}/health`, {
    method: 'GET',
    headers: { accept: 'application/json' },
  });
}
