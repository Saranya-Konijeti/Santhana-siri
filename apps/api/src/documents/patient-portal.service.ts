import { Injectable, NotFoundException } from '@nestjs/common';
import { DocumentStatus, Role } from '@prisma/client';
import type { AuthPrincipal } from '../auth/auth.types';
import { PrismaService } from '../prisma/prisma.service';

const sharingPurposePrefix = 'PARTNER_DOCUMENT_SHARING:';

function dateOnly(value: Date | null): string | null {
  return value ? value.toISOString().slice(0, 10) : null;
}

@Injectable()
export class PatientPortalService {
  constructor(private readonly prisma: PrismaService) {}

  private async requirePartner(principal: AuthPrincipal) {
    if (principal.role !== Role.COUPLE || !principal.personId) {
      throw new NotFoundException();
    }
    const partner = await this.prisma.partnerProfile.findFirst({
      where: {
        personId: principal.personId,
        person: { user: { id: principal.sub, active: true } },
        couple: { archivedAt: null },
      },
      select: {
        personId: true,
        sex: true,
        coupleId: true,
        person: {
          select: {
            personId: true,
            name: true,
            age: true,
            user: { select: { username: true } },
          },
        },
      },
    });
    if (!partner) throw new NotFoundException();
    return partner;
  }

  async getPortal(principal: AuthPrincipal) {
    const partner = await this.requirePartner(principal);
    const [
      couple,
      appointments,
      counsellingSessions,
      referrals,
      followUps,
      notifications,
      reports,
      sharingConsents,
    ] = await Promise.all([
      this.prisma.couple.findFirst({
        where: { id: partner.coupleId, archivedAt: null },
        select: {
          coupleId: true,
          status: true,
          registration: {
            select: { registrationDate: true, historyStatus: true },
          },
          phc: { select: { code: true, name: true } },
          partners: { select: { personId: true, sex: true } },
          caseSummary: { select: { signedAt: true, nextFollowUpDate: true } },
        },
      }),
      this.prisma.appointment.findMany({
        where: { coupleId: partner.coupleId },
        orderBy: { appointmentDate: 'asc' },
        select: {
          id: true,
          appointmentDate: true,
          purpose: true,
          location: true,
          status: true,
        },
      }),
      this.prisma.counsellingSession.findMany({
        where: { coupleId: partner.coupleId, status: 'COMPLETED' },
        orderBy: { sessionDate: 'desc' },
        select: {
          sessionId: true,
          sessionDate: true,
          category: true,
          nextAppointmentDate: true,
          counsellor: {
            select: { counsellorId: true },
          },
        },
      }),
      this.prisma.referral.findMany({
        where: { coupleId: partner.coupleId },
        orderBy: { referralDate: 'desc' },
        select: {
          referralId: true,
          referralDate: true,
          status: true,
          appointmentDate: true,
        },
      }),
      this.prisma.followUp.findMany({
        where: { coupleId: partner.coupleId },
        orderBy: { dueDate: 'asc' },
        select: { id: true, dueDate: true, completedAt: true, status: true },
      }),
      this.prisma.notification.findMany({
        where: { userId: principal.sub },
        orderBy: { createdAt: 'desc' },
        take: 50,
        select: { id: true, readAt: true, createdAt: true },
      }),
      this.prisma.medicalReport.findMany({
        where: {
          coupleId: partner.coupleId,
          status: DocumentStatus.RELEASED_TO_PATIENT,
          archivedAt: null,
          reviews: {
            some: { reviewStatus: DocumentStatus.RELEASED_TO_PATIENT },
          },
        },
        orderBy: { uploadedAt: 'desc' },
        select: {
          id: true,
          documentName: true,
          category: true,
          partnerSex: true,
          uploadedAt: true,
          reviews: {
            where: { reviewStatus: DocumentStatus.RELEASED_TO_PATIENT },
            orderBy: { createdAt: 'desc' },
            select: { releasedAt: true, releasedToPartnerSex: true },
          },
        },
      }),
      this.prisma.consentRecord.findMany({
        where: {
          coupleId: partner.coupleId,
          purpose: { startsWith: sharingPurposePrefix },
          withdrawnAt: null,
        },
        select: { personId: true, purpose: true },
      }),
    ]);
    if (!couple) throw new NotFoundException();

    const counsellorByAppointmentDate = new Map(
      counsellingSessions
        .filter((session) => session.nextAppointmentDate !== null)
        .map((session) => [
          dateOnly(session.nextAppointmentDate),
          session.counsellor.counsellorId,
        ]),
    );
    const consentedShares = new Set(
      sharingConsents.map(
        (consent) =>
          `${consent.personId}:${consent.purpose.slice(sharingPurposePrefix.length)}`,
      ),
    );
    const releasedReports = reports
      .filter((report) => {
        if (report.partnerSex === null) {
          return report.reviews.some(
            (review) => review.releasedToPartnerSex === partner.sex,
          );
        }
        const owner = couple.partners.find(
          (item) => item.sex === report.partnerSex,
        );
        const releasedToOwner = report.reviews.some(
          (review) => review.releasedToPartnerSex === report.partnerSex,
        );
        const releasedToPartner = report.reviews.some(
          (review) => review.releasedToPartnerSex === partner.sex,
        );
        if (!owner || !releasedToOwner || !releasedToPartner) return false;
        if (report.partnerSex === partner.sex) return true;
        return (
          owner.personId !== partner.personId &&
          consentedShares.has(`${owner.personId}:${report.id}`)
        );
      })
      .map((report) => {
        const release = report.reviews.find(
          (review) => review.releasedToPartnerSex === partner.sex,
        );
        const partnerSharingEnabled =
          report.partnerSex === partner.sex &&
          consentedShares.has(`${partner.personId}:${report.id}`);
        return {
          id: report.id,
          documentName: report.documentName,
          category: report.category,
          uploadedAt: report.uploadedAt.toISOString(),
          releasedAt: release?.releasedAt?.toISOString() ?? null,
          allowPartnerSharing: report.partnerSex === partner.sex,
          partnerSharingEnabled,
        };
      });

    await this.prisma.auditLog.create({
      data: {
        actorUserId: principal.sub,
        coupleId: partner.coupleId,
        action: 'VIEW_PATIENT_PORTAL',
        entityType: 'PATIENT_PORTAL',
        entityId: partner.coupleId,
      },
    });

    const today = new Date();
    return {
      profile: {
        username: partner.person.user?.username ?? null,
        personId: partner.person.personId,
        name: partner.person.name,
        age: partner.person.age,
        sex: partner.sex,
      },
      registration: {
        coupleId: couple.coupleId,
        status: couple.status,
        registrationDate: dateOnly(
          couple.registration?.registrationDate ?? null,
        ),
        historyStatus: couple.registration?.historyStatus ?? null,
        phc: couple.phc,
      },
      recordsSummary: {
        programmeStatus: couple.status,
        caseSummarySignedAt:
          couple.caseSummary?.signedAt?.toISOString() ?? null,
        nextFollowUpDate: dateOnly(
          couple.caseSummary?.nextFollowUpDate ?? null,
        ),
      },
      appointments: appointments.map((appointment) => ({
        id: appointment.id,
        appointmentDate: dateOnly(appointment.appointmentDate),
        purpose: appointment.purpose,
        location: appointment.location,
        status: appointment.status,
        counsellorId:
          counsellorByAppointmentDate.get(
            dateOnly(appointment.appointmentDate),
          ) ?? null,
        upcoming: appointment.appointmentDate >= today,
      })),
      counsellingHistory: counsellingSessions.map((session) => ({
        sessionId: session.sessionId,
        sessionDate: dateOnly(session.sessionDate),
        category: session.category,
      })),
      referrals: referrals.map((referral) => ({
        referralId: referral.referralId,
        referralDate: dateOnly(referral.referralDate),
        appointmentDate: dateOnly(referral.appointmentDate),
        status: referral.status,
      })),
      followUps: followUps.map((followUp) => ({
        id: followUp.id,
        dueDate: dateOnly(followUp.dueDate),
        completed: followUp.completedAt !== null,
        status: followUp.status,
      })),
      reports: releasedReports,
      notifications: notifications.map((notification) => ({
        id: notification.id,
        messageCode: 'GENERIC_UPDATE',
        readAt: notification.readAt?.toISOString() ?? null,
        createdAt: notification.createdAt.toISOString(),
      })),
    };
  }

  async markNotificationRead(principal: AuthPrincipal, notificationId: string) {
    if (principal.role !== Role.COUPLE) throw new NotFoundException();
    const notification = await this.prisma.notification.findFirst({
      where: { id: notificationId, userId: principal.sub },
      select: { id: true },
    });
    if (!notification) throw new NotFoundException();
    return this.prisma.notification.update({
      where: { id: notification.id },
      data: { readAt: new Date() },
      select: { id: true, readAt: true },
    });
  }
}
