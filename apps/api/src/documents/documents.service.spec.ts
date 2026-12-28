import {
  BadRequestException,
  ForbiddenException,
  NotFoundException,
} from '@nestjs/common';
import type { ExecutionContext } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { DocumentStatus, Role, Sex } from '@prisma/client';
import type { Server } from 'node:http';
import request from 'supertest';
import type { AuthPrincipal } from '../auth/auth.types';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { DocumentAccessController } from './documents.controller';
import { DocumentsService } from './documents.service';
import { PatientPortalService } from './patient-portal.service';

const coupleId = 'synthetic-document-couple';
const femalePersonId = 'synthetic-female-person';
const malePersonId = 'synthetic-male-person';
const femalePatient: AuthPrincipal = {
  sub: 'synthetic-female-user',
  role: Role.COUPLE,
  username: 'synthetic.female',
  personId: femalePersonId,
  forcePasswordChange: false,
};
const malePatient: AuthPrincipal = {
  sub: 'synthetic-male-user',
  role: Role.COUPLE,
  username: 'synthetic.male',
  personId: malePersonId,
  forcePasswordChange: false,
};
const counsellor: AuthPrincipal = {
  sub: 'synthetic-document-counsellor',
  role: Role.COUNSELLOR,
  username: 'synthetic.counsellor',
  personId: null,
  forcePasswordChange: false,
};
const doctor: AuthPrincipal = {
  ...counsellor,
  sub: 'synthetic-document-doctor',
  role: Role.DOCTOR,
  username: 'synthetic.doctor',
};

function createDocumentHarness() {
  const state = {
    report: {
      id: 'synthetic-report-00000000-0000-4000-8000-000000000001',
      coupleId,
      storageKey: '00000000-0000-4000-8000-000000000002',
      documentName: 'Synthetic laboratory report',
      category: 'LABORATORY',
      description: null as string | null,
      partnerSex: Sex.FEMALE as Sex | null,
      originalFileName: 'synthetic-report.pdf',
      mimeType: 'application/pdf',
      fileSizeBytes: 30,
      status: DocumentStatus.UPLOADED as DocumentStatus,
      uploadedByUserId: counsellor.sub,
      archivedAt: null as Date | null,
    },
    reviews: [] as Array<Record<string, unknown>>,
    consents: [] as Array<Record<string, unknown>>,
    audits: [] as Array<Record<string, unknown>>,
  };
  const tx = {
    medicalReport: {
      create: jest.fn(({ data }: { data: Record<string, unknown> }) => {
        state.report = { ...state.report, ...data };
        return {
          ...state.report,
          id: state.report.id,
          uploadedAt: new Date(),
        };
      }),
      update: jest.fn(
        ({
          data,
        }: {
          where: { id: string };
          data: Record<string, unknown>;
        }) => {
          state.report = { ...state.report, ...data };
          return {
            id: state.report.id,
            status: state.report.status,
            archivedAt: state.report.archivedAt,
          };
        },
      ),
    },
    reportReview: {
      createMany: jest.fn(
        ({ data }: { data: Array<Record<string, unknown>> }) => {
          state.reviews.push(
            ...data.map((item) => ({
              ...item,
              id: `review-${state.reviews.length + 1}`,
            })),
          );
          return { count: data.length };
        },
      ),
      findFirst: jest.fn(
        ({
          where,
        }: {
          where: {
            reportId: string;
            reviewStatus: DocumentStatus;
            releasedToPartnerSex?: Sex;
          };
        }) =>
          state.reviews.find(
            (review) =>
              review.reportId === where.reportId &&
              review.reviewStatus === where.reviewStatus &&
              (where.releasedToPartnerSex === undefined ||
                review.releasedToPartnerSex === where.releasedToPartnerSex),
          ) ?? null,
      ),
    },
    partnerProfile: {
      findFirst: jest.fn(
        ({
          where,
        }: {
          where: {
            coupleId: string;
            sex?: Sex;
            personId?: string;
          };
        }) => {
          const partner = [
            { personId: femalePersonId, sex: Sex.FEMALE },
            { personId: malePersonId, sex: Sex.MALE },
          ].find(
            (item) =>
              (!where.sex || item.sex === where.sex) &&
              (!where.personId || item.personId === where.personId),
          );
          return partner ?? null;
        },
      ),
    },
    consentRecord: {
      findFirst: jest.fn(
        ({
          where,
        }: {
          where: {
            personId: string;
            purpose: string;
            withdrawnAt: null;
          };
        }) =>
          state.consents.find(
            (item) =>
              item.personId === where.personId &&
              item.purpose === where.purpose &&
              item.withdrawnAt === null,
          ) ?? null,
      ),
      create: jest.fn(({ data }: { data: Record<string, unknown> }) => {
        const consent = {
          ...data,
          id: `consent-${state.consents.length + 1}`,
          withdrawnAt: null,
        };
        state.consents.push(consent);
        return consent;
      }),
      update: jest.fn(
        ({
          where,
          data,
        }: {
          where: { id: string };
          data: Record<string, unknown>;
        }) => {
          const consent = state.consents.find((item) => item.id === where.id);
          if (!consent) return null;
          Object.assign(consent, data);
          return consent;
        },
      ),
    },
    auditLog: {
      create: jest.fn(({ data }: { data: Record<string, unknown> }) => {
        state.audits.push(data);
        return data;
      }),
    },
  };
  const prisma = {
    ...tx,
    user: {
      findFirst: jest.fn(({ where }: { where: { id: string } }) => {
        const principal =
          where.id === femalePatient.sub
            ? femalePatient
            : where.id === malePatient.sub
              ? malePatient
              : null;
        return principal
          ? {
              id: principal.sub,
              role: principal.role,
              username: principal.username,
              personId: principal.personId,
              forcePasswordChange: false,
            }
          : null;
      }),
    },
    medicalReport: {
      ...tx.medicalReport,
      findUnique: jest.fn(() => state.report),
    },
    $transaction: jest.fn(
      (callback: (transaction: typeof tx) => Promise<unknown>) => callback(tx),
    ),
  };
  const storage = {
    save: jest.fn().mockResolvedValue(undefined),
    read: jest.fn().mockResolvedValue(Buffer.from('%PDF-synthetic')),
    delete: jest.fn().mockResolvedValue(undefined),
  };
  const scanner = { scan: jest.fn().mockResolvedValue(undefined) };
  const config = {
    get: jest.fn((key: string) =>
      key === 'DOCUMENT_DOWNLOAD_SECRET'
        ? 'synthetic-document-download-secret-0123456789'
        : undefined,
    ),
    getOrThrow: jest.fn((key: string) =>
      key === 'API_ORIGIN' ? 'http://localhost:3001' : undefined,
    ),
  };
  const requireCoupleAccess = jest.fn().mockResolvedValue(undefined);
  const documents = new DocumentsService(
    prisma as never,
    { requireCoupleAccess } as never,
    scanner,
    config as never,
    storage,
  );
  return {
    state,
    tx,
    prisma,
    storage,
    scanner,
    documents,
    requireCoupleAccess,
  };
}

describe('DocumentsService', () => {
  it('sniffs content, stores uploads privately, and starts unreleased', async () => {
    const { documents, state, storage, scanner } = createDocumentHarness();
    const uploaded = await documents.upload(
      counsellor,
      coupleId,
      {
        documentName: 'Synthetic report',
        category: 'LABORATORY',
        description: '',
        partnerScope: 'FEMALE',
      },
      {
        buffer: Buffer.from('%PDF-1.7\nSynthetic PDF body'),
        size: 27,
        originalname: '..\\synthetic-report.pdf',
      },
    );

    expect(uploaded).toMatchObject({ status: DocumentStatus.UPLOADED });
    expect(state.report.status).toBe(DocumentStatus.UPLOADED);
    expect(state.report.partnerSex).toBe(Sex.FEMALE);
    expect(storage.save).toHaveBeenCalledWith(
      expect.any(String),
      expect.any(Buffer),
      'application/pdf',
    );
    expect(scanner.scan).toHaveBeenCalledTimes(1);
    await expect(
      documents.createDownloadUrl(femalePatient, state.report.id),
    ).rejects.toBeInstanceOf(NotFoundException);
  });

  it('enforces review and release transitions before generating a download URL', async () => {
    const { documents, state } = createDocumentHarness();
    const uploadedFile = {
      buffer: Buffer.from('%PDF-1.7\nSynthetic PDF body'),
      size: 27,
      originalname: 'synthetic-report.pdf',
    };
    const uploaded = await documents.upload(
      counsellor,
      coupleId,
      {
        documentName: 'Synthetic report',
        category: 'LABORATORY',
        description: null,
        partnerScope: 'FEMALE',
      },
      uploadedFile,
    );
    const reportId = String(uploaded.id);
    await documents.updateStatus(counsellor, reportId, {
      status: 'PENDING_REVIEW',
    });
    await documents.updateStatus(doctor, reportId, {
      status: 'REVIEWED',
      notes: 'Synthetic first review completed.',
    });
    await documents.updateStatus(doctor, reportId, {
      status: 'APPROVED_FOR_RELEASE',
    });
    await documents.updateStatus(doctor, reportId, {
      status: 'RELEASED_TO_PATIENT',
      releasedPartnerSexes: ['FEMALE'],
    });

    expect(state.report.status).toBe(DocumentStatus.RELEASED_TO_PATIENT);
    expect(state.reviews.map((review) => review.reviewStatus)).toEqual([
      DocumentStatus.PENDING_REVIEW,
      DocumentStatus.REVIEWED,
      DocumentStatus.APPROVED_FOR_RELEASE,
      DocumentStatus.RELEASED_TO_PATIENT,
    ]);
    const signed = await documents.createDownloadUrl(femalePatient, reportId);
    expect(signed.downloadUrl).toContain('/documents/');
    expect(signed.downloadUrl).toContain('token=');
    expect(signed.mimeType).toBe('application/pdf');
    expect(signed.fileName).toBe('synthetic-report.pdf');
    const file = await documents.readSignedDocument(
      reportId,
      new URL(signed.downloadUrl).searchParams.get('token') ?? undefined,
    );
    expect(file.buffer.toString()).toBe('%PDF-synthetic');
    expect(file.mimeType).toBe('application/pdf');
    await expect(
      documents.createDownloadUrl(malePatient, reportId),
    ).rejects.toBeInstanceOf(NotFoundException);
  });

  it('rejects unreleased, rejected, archived and revoked documents on direct access', async () => {
    const { documents, state } = createDocumentHarness();
    for (const status of [
      DocumentStatus.UPLOADED,
      DocumentStatus.PENDING_REVIEW,
      DocumentStatus.APPROVED_FOR_RELEASE,
      DocumentStatus.REJECTED,
      DocumentStatus.RELEASED,
      DocumentStatus.ARCHIVED,
    ]) {
      state.report.status = status;
      state.report.archivedAt =
        status === DocumentStatus.ARCHIVED ? new Date() : null;
      await expect(
        documents.createDownloadUrl(femalePatient, state.report.id),
      ).rejects.toBeInstanceOf(NotFoundException);
    }

    state.report.status = DocumentStatus.RELEASED_TO_PATIENT;
    state.report.archivedAt = null;
    state.reviews.push({
      reportId: state.report.id,
      reviewStatus: DocumentStatus.RELEASED_TO_PATIENT,
      releasedToPartnerSex: Sex.FEMALE,
    });
    const signed = await documents.createDownloadUrl(
      femalePatient,
      state.report.id,
    );
    await documents.updateStatus(doctor, state.report.id, {
      status: 'APPROVED_FOR_RELEASE',
    });
    await expect(
      documents.readSignedDocument(
        state.report.id,
        new URL(signed.downloadUrl).searchParams.get('token') ?? undefined,
      ),
    ).rejects.toBeInstanceOf(NotFoundException);
  });

  it('requires the report owner’s current consent before sharing it with the other partner', async () => {
    const { documents, state } = createDocumentHarness();
    state.report.status = DocumentStatus.RELEASED_TO_PATIENT;
    state.reviews.push({
      reportId: state.report.id,
      reviewStatus: DocumentStatus.RELEASED_TO_PATIENT,
      releasedToPartnerSex: Sex.FEMALE,
    });
    await expect(
      documents.createDownloadUrl(malePatient, state.report.id),
    ).rejects.toBeInstanceOf(NotFoundException);

    state.consents.push({
      personId: femalePersonId,
      purpose: `PARTNER_DOCUMENT_SHARING:${state.report.id}`,
      withdrawnAt: null,
    });
    await expect(
      documents.createDownloadUrl(malePatient, state.report.id),
    ).rejects.toBeInstanceOf(NotFoundException);
    state.reviews.push({
      reportId: state.report.id,
      reviewStatus: DocumentStatus.RELEASED_TO_PATIENT,
      releasedToPartnerSex: Sex.MALE,
    });
    const signed = await documents.createDownloadUrl(
      malePatient,
      state.report.id,
    );
    expect(signed.downloadUrl).toContain('token=');
    state.consents[0].withdrawnAt = new Date();
    await expect(
      documents.createDownloadUrl(malePatient, state.report.id),
    ).rejects.toBeInstanceOf(NotFoundException);
  });

  it('restricts review actions to doctors and record scope', async () => {
    const { documents, requireCoupleAccess } = createDocumentHarness();
    await expect(
      documents.updateStatus(counsellor, 'report-id', {
        status: 'APPROVED_FOR_RELEASE',
      }),
    ).rejects.toBeInstanceOf(ForbiddenException);
    requireCoupleAccess.mockRejectedValue(new NotFoundException());
    await expect(
      documents.updateStatus(doctor, 'report-id', {
        status: 'APPROVED_FOR_RELEASE',
      }),
    ).rejects.toBeInstanceOf(NotFoundException);
  });

  it('rejects unrecognized document content', async () => {
    const { documents, storage } = createDocumentHarness();
    await expect(
      documents.upload(
        counsellor,
        coupleId,
        {
          documentName: 'Synthetic report',
          category: 'LABORATORY',
          partnerScope: 'BOTH',
        },
        {
          buffer: Buffer.from('not a PDF or image'),
          size: 18,
          originalname: 'synthetic.pdf',
        },
      ),
    ).rejects.toBeInstanceOf(BadRequestException);
    expect(storage.save).not.toHaveBeenCalled();
  });

  it('refuses protected report URLs through direct HTTP requests', async () => {
    const { documents, state, prisma } = createDocumentHarness();
    const guard = {
      canActivate: (context: ExecutionContext) => {
        const req = context
          .switchToHttp()
          .getRequest<{ user?: AuthPrincipal }>();
        req.user = femalePatient;
        return true;
      },
    };
    const moduleRef = await Test.createTestingModule({
      controllers: [DocumentAccessController],
      providers: [{ provide: DocumentsService, useValue: documents }],
    })
      .overrideGuard(JwtAuthGuard)
      .useValue(guard)
      .compile();
    const app = moduleRef.createNestApplication();
    await app.init();
    try {
      const endpoint = `/documents/${encodeURIComponent(state.report.id)}/download-url`;
      for (const status of [
        DocumentStatus.UPLOADED,
        DocumentStatus.PENDING_REVIEW,
        DocumentStatus.APPROVED_FOR_RELEASE,
        DocumentStatus.REJECTED,
        DocumentStatus.ARCHIVED,
      ]) {
        state.report.status = status;
        state.report.archivedAt =
          status === DocumentStatus.ARCHIVED ? new Date() : null;
        await request(app.getHttpServer() as Server)
          .get(endpoint)
          .expect(404);
      }

      state.report.status = DocumentStatus.RELEASED_TO_PATIENT;
      state.report.archivedAt = null;
      state.report.partnerSex = Sex.MALE;
      state.reviews.push({
        reportId: state.report.id,
        reviewStatus: DocumentStatus.RELEASED_TO_PATIENT,
        releasedToPartnerSex: Sex.MALE,
      });
      await request(app.getHttpServer() as Server)
        .get(endpoint)
        .expect(404);

      state.consents.push({
        personId: malePersonId,
        purpose: `PARTNER_DOCUMENT_SHARING:${state.report.id}`,
        withdrawnAt: null,
      });
      state.reviews.push({
        reportId: state.report.id,
        reviewStatus: DocumentStatus.RELEASED_TO_PATIENT,
        releasedToPartnerSex: Sex.FEMALE,
      });
      await request(app.getHttpServer() as Server)
        .get(endpoint)
        .expect(200);

      state.report.status = DocumentStatus.APPROVED_FOR_RELEASE;
      state.report.partnerSex = Sex.FEMALE;
      await request(app.getHttpServer() as Server)
        .get(endpoint)
        .expect(404);

      prisma.partnerProfile.findFirst.mockImplementation(() => null);
      state.report.status = DocumentStatus.RELEASED_TO_PATIENT;
      await request(app.getHttpServer() as Server)
        .get(endpoint)
        .expect(404);
    } finally {
      await app.close();
    }
  });
});

describe('PatientPortalService', () => {
  it('returns only released records for the signed-in partner and never returns safety notes', async () => {
    const safetySentinel = 'SYNTHETIC PRIVATE SAFETY NOTE';
    const notificationFindMany = jest.fn(
      (args: { where: { userId: string } }) => {
        expect(args.where.userId).toBe(femalePatient.sub);
        return [
          { id: 'own-notification', readAt: null, createdAt: new Date() },
        ];
      },
    );
    const coupleFindFirst = jest.fn().mockResolvedValue({
      coupleId: 'SL-WG-2026-000123-C',
      status: 'ACTIVE',
      registration: {
        registrationDate: new Date('2026-01-10T00:00:00.000Z'),
        historyStatus: 'COMPLETE',
      },
      phc: { code: 'SYN', name: 'Synthetic PHC' },
      partners: [
        { personId: femalePersonId, sex: Sex.FEMALE },
        { personId: malePersonId, sex: Sex.MALE },
      ],
      caseSummary: {
        signedAt: null,
        nextFollowUpDate: null,
        identifiedRiskFactors: safetySentinel,
      },
      sexualHistory: { safetyConcerns: safetySentinel },
    });
    const sharedReportReviews: Array<{
      releasedAt: Date;
      releasedToPartnerSex: Sex;
    }> = [
      {
        releasedAt: new Date('2026-12-22T00:00:00.000Z'),
        releasedToPartnerSex: Sex.MALE,
      },
    ];
    const sharedPrivateReport = {
      id: 'released-male-report',
      documentName: 'Synthetic partner report',
      category: 'LABORATORY',
      partnerSex: Sex.MALE,
      uploadedAt: new Date('2026-12-20T00:00:00.000Z'),
      reviews: sharedReportReviews,
    };
    const prisma = {
      partnerProfile: {
        findFirst: jest.fn().mockResolvedValue({
          personId: femalePersonId,
          sex: Sex.FEMALE,
          coupleId,
          person: {
            personId: 'SLP-SYNTHETIC-FEMALE',
            name: 'Synthetic Female',
            age: 28,
            user: { username: 'synthetic.female' },
          },
        }),
      },
      couple: { findFirst: coupleFindFirst },
      appointment: {
        findMany: jest.fn().mockResolvedValue([
          {
            id: 'appointment-1',
            appointmentDate: new Date('2027-01-10T00:00:00.000Z'),
            purpose: 'Synthetic follow-up',
            location: 'Synthetic PHC',
            status: 'SCHEDULED',
            safetyNotes: safetySentinel,
          },
        ]),
      },
      counsellingSession: {
        findMany: jest.fn().mockResolvedValue([
          {
            sessionId: 'synthetic-session',
            sessionDate: new Date('2026-12-20T00:00:00.000Z'),
            category: 'FOLLOW_UP',
            nextAppointmentDate: new Date('2027-01-10T00:00:00.000Z'),
            counsellor: { counsellorId: 'COUNSELLOR-SYNTHETIC' },
            counsellingProvided: safetySentinel,
          },
        ]),
      },
      referral: {
        findMany: jest.fn().mockResolvedValue([
          {
            referralId: 'synthetic-referral',
            referralDate: new Date('2026-12-21T00:00:00.000Z'),
            appointmentDate: null,
            status: 'CREATED',
            reason: safetySentinel,
          },
        ]),
      },
      followUp: {
        findMany: jest.fn().mockResolvedValue([]),
      },
      notification: {
        findMany: notificationFindMany,
      },
      medicalReport: {
        findMany: jest.fn().mockResolvedValue([
          {
            id: 'released-female-report',
            documentName: 'Synthetic female report',
            category: 'LABORATORY',
            partnerSex: Sex.FEMALE,
            uploadedAt: new Date('2026-12-20T00:00:00.000Z'),
            reviews: [
              {
                releasedAt: new Date('2026-12-22T00:00:00.000Z'),
                releasedToPartnerSex: Sex.FEMALE,
              },
            ],
          },
          sharedPrivateReport,
        ]),
      },
      consentRecord: {
        findMany: jest.fn().mockResolvedValue([
          {
            personId: malePersonId,
            purpose: `PARTNER_DOCUMENT_SHARING:${sharedPrivateReport.id}`,
          },
        ]),
      },
      auditLog: { create: jest.fn().mockResolvedValue(undefined) },
      sexualHistory: { findUnique: jest.fn() },
    };
    const service = new PatientPortalService(prisma as never);

    const portal = await service.getPortal(femalePatient);
    const response = JSON.stringify(portal);
    expect(response).not.toContain(safetySentinel);
    expect(portal.reports.map((report) => report.id)).toEqual([
      'released-female-report',
    ]);
    expect(portal.appointments[0]?.counsellorId).toBe('COUNSELLOR-SYNTHETIC');
    expect(portal.notifications).toEqual([
      expect.objectContaining({ messageCode: 'GENERIC_UPDATE' }),
    ]);
    expect(prisma.sexualHistory.findUnique).not.toHaveBeenCalled();

    sharedPrivateReport.reviews.push({
      releasedAt: new Date('2026-12-23T00:00:00.000Z'),
      releasedToPartnerSex: Sex.FEMALE,
    });
    const consentedPortal = await service.getPortal(femalePatient);
    expect(consentedPortal.reports.map((report) => report.id)).toEqual([
      'released-female-report',
      'released-male-report',
    ]);
  });

  it('does not allow a patient to read another user’s notification', async () => {
    const service = new PatientPortalService({
      notification: {
        findFirst: jest.fn().mockResolvedValue(null),
      },
    } as never);
    await expect(
      service.markNotificationRead(femalePatient, 'someone-elses-notification'),
    ).rejects.toBeInstanceOf(NotFoundException);
  });
});
