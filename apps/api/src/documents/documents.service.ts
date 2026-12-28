import {
  BadRequestException,
  ForbiddenException,
  Inject,
  Injectable,
  NotFoundException,
  ServiceUnavailableException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { DocumentStatus, Prisma, Role, Sex } from '@prisma/client';
import { createHmac, randomUUID, timingSafeEqual } from 'node:crypto';
import sharp from 'sharp';
import {
  documentSharingConsentSchema,
  documentStatusUpdateSchema,
  documentUploadSchema,
} from '@santhana/validation';
import type { AuthPrincipal } from '../auth/auth.types';
import { RecordAccessService } from '../auth/record-access.service';
import { PrismaService } from '../prisma/prisma.service';
import {
  DOCUMENT_STORAGE_DRIVER,
  type DocumentStorageDriver,
} from './document-storage';
import { VirusScanService } from './virus-scan.service';

const maximumDocumentBytes = 15 * 1024 * 1024;
type AllowedMimeType = 'application/pdf' | 'image/jpeg' | 'image/png';

type UploadedDocument = {
  buffer: Buffer;
  originalname: string;
  size: number;
};

type DownloadPayload = {
  documentId: string;
  userId: string;
  role: Role;
  expiresAt: number;
};

type ReportAccessData = {
  id: string;
  coupleId: string;
  storageKey: string;
  documentName: string;
  originalFileName: string;
  mimeType: string;
  fileSizeBytes: number;
  category: string;
  description: string | null;
  partnerSex: Sex | null;
  status: DocumentStatus;
  archivedAt: Date | null;
};

function detectMimeType(buffer: Buffer): AllowedMimeType {
  if (buffer.subarray(0, 5).toString('ascii') === '%PDF-') {
    return 'application/pdf';
  }
  if (
    buffer.length >= 3 &&
    buffer[0] === 0xff &&
    buffer[1] === 0xd8 &&
    buffer[2] === 0xff
  ) {
    return 'image/jpeg';
  }
  if (
    buffer.length >= 8 &&
    buffer
      .subarray(0, 8)
      .equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))
  ) {
    return 'image/png';
  }
  throw new BadRequestException(
    'Only PDF, JPG, JPEG and PNG files are allowed.',
  );
}

async function removeImageMetadata(
  buffer: Buffer,
  mimeType: AllowedMimeType,
): Promise<Buffer> {
  if (mimeType === 'application/pdf') return buffer;
  const image = sharp(buffer, {
    failOn: 'error',
    limitInputPixels: 40_000_000,
  }).rotate();
  return mimeType === 'image/jpeg'
    ? image.jpeg({ quality: 92 }).toBuffer()
    : image.png().toBuffer();
}

function safeFileName(value: string): string {
  const baseName = value.replace(/[\\/]/g, '_').replace(/[\r\n\0]/g, '');
  return baseName.slice(0, 180) || 'medical-report';
}

function sharingPurpose(reportId: string): string {
  return `PARTNER_DOCUMENT_SHARING:${reportId}`;
}

@Injectable()
export class DocumentsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly recordAccess: RecordAccessService,
    private readonly scanner: VirusScanService,
    private readonly config: ConfigService,
    @Inject(DOCUMENT_STORAGE_DRIVER)
    private readonly storage: DocumentStorageDriver,
  ) {}

  private async requireStaffAccess(
    principal: AuthPrincipal,
    coupleId: string,
  ): Promise<void> {
    if (principal.role !== Role.COUNSELLOR && principal.role !== Role.DOCTOR) {
      throw new NotFoundException();
    }
    await this.recordAccess.requireCoupleAccess(principal, coupleId);
  }

  private downloadSecret(): string {
    const secret = this.config.get<string>('DOCUMENT_DOWNLOAD_SECRET');
    if (!secret || secret.length < 32) {
      throw new ServiceUnavailableException(
        'Secure document downloads are not configured.',
      );
    }
    return secret;
  }

  async listForStaff(principal: AuthPrincipal, coupleId: string) {
    await this.requireStaffAccess(principal, coupleId);
    return this.prisma.medicalReport.findMany({
      where: { coupleId, archivedAt: null },
      orderBy: { uploadedAt: 'desc' },
      select: {
        id: true,
        documentName: true,
        category: true,
        description: true,
        partnerSex: true,
        originalFileName: true,
        mimeType: true,
        fileSizeBytes: true,
        status: true,
        uploadedAt: true,
        uploadedByUserId: true,
        reviews: {
          orderBy: { createdAt: 'desc' },
          take: 1,
          select: {
            reviewStatus: true,
            reviewNotes: true,
            reviewerUserId: true,
            createdAt: true,
            releasedAt: true,
            releasedToPartnerSex: true,
          },
        },
      },
    });
  }

  async upload(
    principal: AuthPrincipal,
    coupleId: string,
    input: unknown,
    file: UploadedDocument | undefined,
  ) {
    await this.requireStaffAccess(principal, coupleId);
    if (!file || !Buffer.isBuffer(file.buffer)) {
      throw new BadRequestException('Choose a document to upload.');
    }
    if (
      file.size < 1 ||
      file.size > maximumDocumentBytes ||
      file.buffer.length > maximumDocumentBytes
    ) {
      throw new BadRequestException(
        'Document size must be between 1 byte and 15 MB.',
      );
    }
    const parsed = documentUploadSchema.safeParse(input);
    if (!parsed.success) throw new BadRequestException(parsed.error.flatten());

    const mimeType = detectMimeType(file.buffer);
    const sanitized = await removeImageMetadata(file.buffer, mimeType);
    if (sanitized.length > maximumDocumentBytes) {
      throw new BadRequestException(
        'Processed document exceeds the 15 MB limit.',
      );
    }
    if (detectMimeType(sanitized) !== mimeType) {
      throw new BadRequestException(
        'The document format could not be verified.',
      );
    }
    await this.scanner.scan(sanitized);

    const storageKey = randomUUID();
    await this.storage.save(storageKey, sanitized, mimeType);
    try {
      const report = await this.prisma.$transaction(async (tx) => {
        const created = await tx.medicalReport.create({
          data: {
            coupleId,
            storageKey,
            documentName: parsed.data.documentName,
            category: parsed.data.category,
            description: parsed.data.description,
            partnerSex:
              parsed.data.partnerScope === 'BOTH'
                ? null
                : parsed.data.partnerScope,
            originalFileName: safeFileName(file.originalname),
            mimeType,
            fileSizeBytes: sanitized.length,
            status: DocumentStatus.UPLOADED,
            uploadedByUserId: principal.sub,
          },
          select: {
            id: true,
            documentName: true,
            category: true,
            partnerSex: true,
            status: true,
            uploadedAt: true,
          },
        });
        await tx.auditLog.create({
          data: {
            actorUserId: principal.sub,
            coupleId,
            action: 'UPLOAD_MEDICAL_REPORT',
            entityType: 'MEDICAL_REPORT',
            entityId: created.id,
          },
        });
        return created;
      });
      return report;
    } catch (error) {
      try {
        await this.storage.delete(storageKey);
      } catch (cleanupError) {
        throw new AggregateError(
          [error, cleanupError],
          'Document metadata save and private-storage cleanup both failed.',
        );
      }
      throw error;
    }
  }

  async updateStatus(
    principal: AuthPrincipal,
    reportId: string,
    input: unknown,
  ) {
    const parsed = documentStatusUpdateSchema.safeParse(input);
    if (!parsed.success) throw new BadRequestException(parsed.error.flatten());
    if (
      principal.role !== Role.DOCTOR &&
      !(
        principal.role === Role.COUNSELLOR &&
        parsed.data.status === 'PENDING_REVIEW'
      )
    ) {
      throw new ForbiddenException();
    }

    const report = await this.prisma.medicalReport.findUnique({
      where: { id: reportId },
      select: {
        id: true,
        coupleId: true,
        partnerSex: true,
        status: true,
        archivedAt: true,
      },
    });
    if (!report || report.archivedAt) throw new NotFoundException();
    await this.requireStaffAccess(principal, report.coupleId);

    const nextStatus = parsed.data.status as DocumentStatus;
    this.assertAllowedTransition(report.status, nextStatus);
    const releasedAt =
      nextStatus === DocumentStatus.RELEASED_TO_PATIENT ? new Date() : null;

    return this.prisma.$transaction(async (tx) => {
      if (nextStatus === DocumentStatus.RELEASED_TO_PATIENT) {
        await this.assertReleaseRecipients(
          tx,
          report.coupleId,
          report.id,
          report.partnerSex,
          parsed.data.releasedPartnerSexes,
        );
      } else if (parsed.data.releasedPartnerSexes.length > 0) {
        throw new BadRequestException(
          'Choose release recipients only when releasing a report.',
        );
      }

      const updated = await tx.medicalReport.update({
        where: { id: report.id },
        data: {
          status: nextStatus,
          ...(nextStatus === DocumentStatus.ARCHIVED
            ? { archivedAt: new Date() }
            : {}),
        },
        select: { id: true, status: true, archivedAt: true },
      });
      const recipients =
        nextStatus === DocumentStatus.RELEASED_TO_PATIENT
          ? parsed.data.releasedPartnerSexes
          : [null];
      await tx.reportReview.createMany({
        data: recipients.map((releasedToPartnerSex) => ({
          reportId: report.id,
          reviewerUserId: principal.sub,
          reviewStatus: nextStatus,
          reviewNotes: parsed.data.notes,
          releasedAt,
          releasedToPartnerSex,
        })),
      });
      await tx.auditLog.create({
        data: {
          actorUserId: principal.sub,
          coupleId: report.coupleId,
          action: 'UPDATE_MEDICAL_REPORT_STATUS',
          entityType: 'MEDICAL_REPORT',
          entityId: report.id,
          metadata: { from: report.status, to: nextStatus },
        },
      });
      return updated;
    });
  }

  private assertAllowedTransition(
    current: DocumentStatus,
    next: DocumentStatus,
  ): void {
    if (
      next === DocumentStatus.ARCHIVED &&
      current !== DocumentStatus.ARCHIVED
    ) {
      return;
    }
    const allowed: Partial<Record<DocumentStatus, DocumentStatus[]>> = {
      [DocumentStatus.UPLOADED]: [DocumentStatus.PENDING_REVIEW],
      [DocumentStatus.PENDING_REVIEW]: [
        DocumentStatus.REVIEWED,
        DocumentStatus.APPROVED_FOR_RELEASE,
        DocumentStatus.REJECTED,
      ],
      [DocumentStatus.REVIEWED]: [
        DocumentStatus.APPROVED_FOR_RELEASE,
        DocumentStatus.REJECTED,
      ],
      [DocumentStatus.APPROVED_FOR_RELEASE]: [
        DocumentStatus.RELEASED_TO_PATIENT,
      ],
      [DocumentStatus.RELEASED_TO_PATIENT]: [
        DocumentStatus.APPROVED_FOR_RELEASE,
      ],
    };
    if (!allowed[current]?.includes(next)) {
      throw new BadRequestException(
        'This document status transition is not allowed.',
      );
    }
  }

  private async assertReleaseRecipients(
    tx: Prisma.TransactionClient,
    coupleId: string,
    reportId: string,
    ownerSex: Sex | null,
    recipients: Sex[],
  ): Promise<void> {
    if (
      recipients.length === 0 ||
      new Set(recipients).size !== recipients.length
    ) {
      throw new BadRequestException('Select at least one release recipient.');
    }
    if (ownerSex === null) {
      if (recipients.length !== 2) {
        throw new BadRequestException(
          'A shared couple document must be released to both partners.',
        );
      }
      return;
    }
    if (!recipients.includes(ownerSex)) {
      throw new BadRequestException(
        'A partner-specific report must be released to its owner.',
      );
    }
    const otherSex = ownerSex === Sex.FEMALE ? Sex.MALE : Sex.FEMALE;
    if (!recipients.includes(otherSex)) return;
    const owner = await tx.partnerProfile.findFirst({
      where: { coupleId, sex: ownerSex },
      select: { personId: true },
    });
    if (!owner) throw new NotFoundException();
    const consent = await tx.consentRecord.findFirst({
      where: {
        coupleId,
        personId: owner.personId,
        purpose: sharingPurpose(reportId),
        withdrawnAt: null,
      },
      select: { id: true },
    });
    if (!consent) {
      throw new ForbiddenException(
        'The document owner has not consented to partner sharing.',
      );
    }
  }

  async createDownloadUrl(principal: AuthPrincipal, reportId: string) {
    const report = await this.getReport(reportId);
    await this.requireReadAccess(principal, report);
    const payload: DownloadPayload = {
      documentId: report.id,
      userId: principal.sub,
      role: principal.role,
      expiresAt: Math.floor(Date.now() / 1000) + 5 * 60,
    };
    const encoded = Buffer.from(JSON.stringify(payload)).toString('base64url');
    const signature = createHmac('sha256', this.downloadSecret())
      .update(encoded)
      .digest('base64url');
    const token = `${encoded}.${signature}`;
    const apiOrigin = this.config.getOrThrow<string>('API_ORIGIN');
    await this.prisma.auditLog.create({
      data: {
        actorUserId: principal.sub,
        coupleId: report.coupleId,
        action: 'ISSUE_MEDICAL_REPORT_DOWNLOAD',
        entityType: 'MEDICAL_REPORT',
        entityId: report.id,
      },
    });
    return {
      downloadUrl: `${apiOrigin}/documents/${encodeURIComponent(report.id)}/file?token=${encodeURIComponent(token)}`,
      fileName: report.originalFileName,
      mimeType: report.mimeType,
      expiresAt: new Date(payload.expiresAt * 1000).toISOString(),
    };
  }

  async readSignedDocument(reportId: string, token: string | undefined) {
    if (!token) throw new NotFoundException();
    const payload = this.verifyDownloadToken(reportId, token);
    const user = await this.prisma.user.findFirst({
      where: {
        id: payload.userId,
        active: true,
        archivedAt: null,
        role: payload.role,
      },
      select: {
        id: true,
        role: true,
        username: true,
        personId: true,
        forcePasswordChange: true,
      },
    });
    if (!user) throw new NotFoundException();
    const principal: AuthPrincipal = {
      sub: user.id,
      role: user.role,
      username: user.username,
      personId: user.personId,
      forcePasswordChange: user.forcePasswordChange,
    };
    const report = await this.getReport(reportId);
    await this.requireReadAccess(principal, report);
    const buffer = await this.storage.read(report.storageKey);
    await this.prisma.auditLog.create({
      data: {
        actorUserId: principal.sub,
        coupleId: report.coupleId,
        action: 'DOWNLOAD_MEDICAL_REPORT',
        entityType: 'MEDICAL_REPORT',
        entityId: report.id,
      },
    });
    return {
      buffer,
      mimeType: report.mimeType,
      fileName: safeFileName(report.originalFileName),
    };
  }

  private verifyDownloadToken(
    reportId: string,
    token: string,
  ): DownloadPayload {
    const parts = token.split('.');
    if (parts.length !== 2) throw new NotFoundException();
    const [encoded, signatureText] = parts;
    const expected = createHmac('sha256', this.downloadSecret())
      .update(encoded)
      .digest();
    let supplied: Buffer;
    let payload: DownloadPayload;
    try {
      supplied = Buffer.from(signatureText, 'base64url');
      payload = JSON.parse(
        Buffer.from(encoded, 'base64url').toString('utf8'),
      ) as DownloadPayload;
    } catch {
      throw new NotFoundException();
    }
    if (
      supplied.length !== expected.length ||
      !timingSafeEqual(supplied, expected) ||
      payload.documentId !== reportId ||
      !payload.userId ||
      !Object.values(Role).includes(payload.role) ||
      !Number.isInteger(payload.expiresAt) ||
      payload.expiresAt <= Math.floor(Date.now() / 1000)
    ) {
      throw new NotFoundException();
    }
    return payload;
  }

  private async getReport(reportId: string): Promise<ReportAccessData> {
    const report = await this.prisma.medicalReport.findUnique({
      where: { id: reportId },
      select: {
        id: true,
        coupleId: true,
        storageKey: true,
        documentName: true,
        originalFileName: true,
        mimeType: true,
        fileSizeBytes: true,
        category: true,
        description: true,
        partnerSex: true,
        status: true,
        archivedAt: true,
      },
    });
    if (!report || report.archivedAt) throw new NotFoundException();
    return report;
  }

  private async requireReadAccess(
    principal: AuthPrincipal,
    report: ReportAccessData,
  ): Promise<void> {
    if (principal.role === Role.COUNSELLOR || principal.role === Role.DOCTOR) {
      await this.requireStaffAccess(principal, report.coupleId);
      return;
    }
    if (principal.role !== Role.COUPLE) throw new NotFoundException();
    if (report.status !== DocumentStatus.RELEASED_TO_PATIENT) {
      throw new NotFoundException();
    }
    const partner = await this.prisma.partnerProfile.findFirst({
      where: {
        coupleId: report.coupleId,
        personId: principal.personId ?? undefined,
        person: { user: { id: principal.sub, active: true } },
      },
      select: { sex: true, personId: true },
    });
    if (!partner) throw new NotFoundException();
    const release = await this.prisma.reportReview.findFirst({
      where: {
        reportId: report.id,
        reviewStatus: DocumentStatus.RELEASED_TO_PATIENT,
        releasedToPartnerSex: partner.sex,
      },
      select: { id: true },
    });
    if (!release) throw new NotFoundException();
    if (
      report.partnerSex !== null &&
      report.partnerSex !== partner.sex &&
      !(await this.hasSharingConsent(
        this.prisma,
        report.coupleId,
        report.id,
        report.partnerSex,
      ))
    ) {
      throw new NotFoundException();
    }
  }

  private async hasSharingConsent(
    db: PrismaService | Prisma.TransactionClient,
    coupleId: string,
    reportId: string,
    ownerSex: Sex,
  ): Promise<boolean> {
    const owner = await db.partnerProfile.findFirst({
      where: { coupleId, sex: ownerSex },
      select: { personId: true },
    });
    if (!owner) return false;
    const consent = await db.consentRecord.findFirst({
      where: {
        coupleId,
        personId: owner.personId,
        purpose: sharingPurpose(reportId),
        withdrawnAt: null,
      },
      select: { id: true },
    });
    return Boolean(consent);
  }

  async updatePartnerSharingConsent(
    principal: AuthPrincipal,
    reportId: string,
    input: unknown,
  ) {
    if (principal.role !== Role.COUPLE || !principal.personId) {
      throw new NotFoundException();
    }
    const parsed = documentSharingConsentSchema.safeParse(input);
    if (!parsed.success) throw new BadRequestException(parsed.error.flatten());
    const report = await this.getReport(reportId);
    if (report.status !== DocumentStatus.RELEASED_TO_PATIENT) {
      throw new NotFoundException();
    }
    const owner = await this.prisma.partnerProfile.findFirst({
      where: {
        coupleId: report.coupleId,
        personId: principal.personId,
        sex: report.partnerSex ?? undefined,
        person: { user: { id: principal.sub, active: true } },
      },
      select: { personId: true, sex: true },
    });
    if (!owner || report.partnerSex === null) throw new NotFoundException();
    const ownerRelease = await this.prisma.reportReview.findFirst({
      where: {
        reportId: report.id,
        reviewStatus: DocumentStatus.RELEASED_TO_PATIENT,
        releasedToPartnerSex: owner.sex,
      },
      select: { id: true },
    });
    if (!ownerRelease) throw new NotFoundException();
    const purpose = sharingPurpose(report.id);
    await this.prisma.$transaction(async (tx) => {
      const existing = await tx.consentRecord.findFirst({
        where: {
          coupleId: report.coupleId,
          personId: owner.personId,
          purpose,
          withdrawnAt: null,
        },
        orderBy: { createdAt: 'desc' },
        select: { id: true },
      });
      if (parsed.data.enabled && !existing) {
        await tx.consentRecord.create({
          data: {
            coupleId: report.coupleId,
            personId: owner.personId,
            purpose,
            policyVersion: 'document-sharing-v1',
            language: parsed.data.language,
            givenByUserId: principal.sub,
          },
        });
      } else if (!parsed.data.enabled && existing) {
        await tx.consentRecord.update({
          where: { id: existing.id },
          data: { withdrawnAt: new Date() },
        });
      }
      await tx.auditLog.create({
        data: {
          actorUserId: principal.sub,
          coupleId: report.coupleId,
          action: parsed.data.enabled
            ? 'GRANT_PARTNER_DOCUMENT_SHARING'
            : 'WITHDRAW_PARTNER_DOCUMENT_SHARING',
          entityType: 'MEDICAL_REPORT',
          entityId: report.id,
        },
      });
    });
    return { enabled: parsed.data.enabled };
  }
}
