import { Injectable, NotFoundException } from '@nestjs/common';
import { CoupleStatus, Prisma, Role, SectionStatus, Sex } from '@prisma/client';
import type {
  AnalyticsFilter,
  PhcRegisterRow,
  AnnouncementCreate,
  AnnouncementUpdate,
} from '@santhana/validation';
import type { AuthPrincipal } from '../auth/auth.types';
import { RecordAccessService } from '../auth/record-access.service';
import { PrismaService } from '../prisma/prisma.service';
import { AuditService } from '../audit/audit.service';
import { calculateKpis, type AnalyticsCouple } from './kpi-calculator';
import { VISITOR_PAGE_HASH } from './analytics.constants';

const coupleAnalyticsSelect = {
  id: true,
  coupleId: true,
  status: true,
  createdAt: true,
  registration: {
    select: { registrationDate: true, infertilityType: true },
  },
  phc: { select: { id: true, code: true, name: true } },
  maleHistory: { select: { status: true } },
  femaleHistory: { select: { status: true } },
  examinations: { select: { partnerSex: true, status: true } },
  investigations: {
    select: { indicated: true, status: true },
  },
  referrals: { select: { status: true } },
  managementPlan: { select: { treatmentRequiredDecision: true } },
  caseSummary: { select: { treatmentRequiredDecision: true } },
  treatmentRecords: { select: { initiatedDate: true } },
  pregnancyOutcomes: {
    select: { outcome: true, achievedDate: true, outcomeDate: true },
  },
  followUps: { select: { completedAt: true, status: true } },
  followUpVisits: { select: { visitDate: true } },
  appointments: { select: { status: true } },
} satisfies Prisma.CoupleSelect;

type SelectedCouple = Prisma.CoupleGetPayload<{
  select: typeof coupleAnalyticsSelect;
}>;

function dashboardSelect(from: Date, toExclusive: Date) {
  return {
    ...coupleAnalyticsSelect,
    counsellingSessions: {
      where: { sessionDate: { gte: from, lt: toExclusive } },
      select: { status: true },
    },
    reports: {
      where: { uploadedAt: { gte: from, lt: toExclusive } },
      select: { status: true },
    },
    appointments: {
      where: { appointmentDate: { gte: from, lt: toExclusive } },
      select: { status: true },
    },
    followUps: {
      where: { dueDate: { gte: from, lt: toExclusive } },
      select: { dueDate: true, completedAt: true, status: true },
    },
  } satisfies Prisma.CoupleSelect;
}

type SelectedDashboardCouple = Prisma.CoupleGetPayload<{
  select: ReturnType<typeof dashboardSelect>;
}>;

export type RegisterRow = PhcRegisterRow;

const excludedStatuses = [CoupleStatus.CANCELLED, CoupleStatus.DUPLICATE];

@Injectable()
export class AnalyticsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly recordAccess: RecordAccessService,
    private readonly audit: AuditService,
  ) {}

  private dateRange(filter: AnalyticsFilter) {
    const from = new Date(`${filter.from}T00:00:00.000Z`);
    const toExclusive = new Date(`${filter.to}T00:00:00.000Z`);
    toExclusive.setUTCDate(toExclusive.getUTCDate() + 1);
    return { from, toExclusive };
  }

  private coupleWhere(
    principal: AuthPrincipal,
    filter: AnalyticsFilter,
    registrationRange?: { from: Date; toExclusive: Date },
  ): Prisma.CoupleWhereInput {
    const clauses: Prisma.CoupleWhereInput[] = [
      this.recordAccess.getAggregateCoupleScope(principal),
      { archivedAt: null, status: { notIn: excludedStatuses } },
      { registration: { isNot: null } },
    ];
    if (filter.phcId) clauses.push({ phcId: filter.phcId });
    if (filter.villageId) clauses.push({ villageId: filter.villageId });
    if (filter.status) clauses.push({ status: filter.status });
    if (filter.doctorId) {
      clauses.push({
        phc: {
          doctorAssignments: {
            some: { active: true, doctorId: filter.doctorId },
          },
        },
      });
    }
    if (filter.counsellorId) {
      clauses.push({
        assignments: {
          some: { active: true, counsellorId: filter.counsellorId },
        },
      });
    }
    if (registrationRange) {
      clauses.push({
        registration: {
          is: {
            registrationDate: {
              gte: registrationRange.from,
              lt: registrationRange.toExclusive,
            },
          },
        },
      });
    }
    return { AND: clauses };
  }

  private toKpiCouple(couple: SelectedCouple): AnalyticsCouple {
    const treatmentDecisions = [
      ...couple.managementPlan.map((item) => item.treatmentRequiredDecision),
      ...(couple.caseSummary
        ? [couple.caseSummary.treatmentRequiredDecision]
        : []),
    ];
    return {
      id: couple.id,
      status: couple.status,
      registrationDate:
        couple.registration?.registrationDate ?? couple.createdAt,
      infertilityType: couple.registration?.infertilityType ?? 'UNKNOWN',
      maleHistoryStatus: couple.maleHistory?.status ?? null,
      femaleHistoryStatus: couple.femaleHistory?.status ?? null,
      examinations: couple.examinations,
      investigations: couple.investigations,
      referrals: couple.referrals,
      treatmentRequired: treatmentDecisions.includes('YES'),
      treatmentDates: couple.treatmentRecords.map(
        (record) => record.initiatedDate,
      ),
      pregnancyOutcomes: couple.pregnancyOutcomes,
    };
  }

  /** Computes role-scoped, de-identified dashboard aggregates from source records. */
  async getDashboard(principal: AuthPrincipal, filter: AnalyticsFilter) {
    const { from, toExclusive } = this.dateRange(filter);
    const where = this.coupleWhere(principal, filter, { from, toExclusive });
    const registrationRecords = await this.prisma.couple.findMany({
      where,
      select: dashboardSelect(from, toExclusive),
      orderBy: { registration: { registrationDate: 'asc' } },
    });
    const treatmentRecords = await this.prisma.couple.findMany({
      where: {
        AND: [
          this.coupleWhere(principal, filter),
          {
            treatmentRecords: {
              some: {
                initiatedDate: { gte: from, lt: toExclusive },
              },
            },
          },
        ],
      },
      select: coupleAnalyticsSelect,
    });
    const kpiRegistrationData = registrationRecords.map((record) =>
      this.toKpiCouple(record),
    );
    const kpiTreatmentData = treatmentRecords.map((record) =>
      this.toKpiCouple(record),
    );
    const registrationsByMonth = this.registrationMonths(
      registrationRecords,
      from,
      toExclusive,
    );
    const phcCounts = new Map<
      string,
      { phcId: string; label: string; count: number }
    >();
    for (const couple of registrationRecords) {
      const current = phcCounts.get(couple.phc.id) ?? {
        phcId: couple.phc.id,
        label: `${couple.phc.code} — ${couple.phc.name}`,
        count: 0,
      };
      current.count += 1;
      phcCounts.set(couple.phc.id, current);
    }
    const visitors =
      principal.role === Role.ADMIN
        ? await this.getVisitorSummary(from, toExclusive)
        : null;
    const activity = await this.getActivity(
      principal,
      registrationRecords,
      filter.phcId,
      filter.counsellorId,
    );

    return {
      kpis: calculateKpis(
        kpiRegistrationData,
        kpiTreatmentData,
        from,
        toExclusive,
        new Date(),
      ),
      registrationsByMonth,
      phcBreakdown: [...phcCounts.values()],
      visitors,
      activity,
    };
  }

  private async getActivity(
    principal: AuthPrincipal,
    records: SelectedDashboardCouple[],
    phcFilter?: string,
    counsellorFilter?: string,
  ) {
    let registeredUsers: number | null = null;
    let activeDoctors: number | null = null;
    let activeCounsellors: number | null = null;
    let assignedCounsellors: number | null = null;
    let assignedCases: number | null = null;
    if (principal.role === Role.ADMIN) {
      [registeredUsers, activeDoctors, activeCounsellors] = await Promise.all([
        this.prisma.user.count({
          where: { archivedAt: null },
        }),
        this.prisma.doctorProfile.count({
          where: { user: { active: true, archivedAt: null } },
        }),
        this.prisma.counsellorProfile.count({
          where: { user: { active: true, archivedAt: null } },
        }),
      ]);
    } else if (principal.role === Role.DOCTOR) {
      const assignments = await this.prisma.doctorAssignment.findMany({
        where: {
          active: true,
          doctor: { userId: principal.sub },
          ...(phcFilter ? { phcId: phcFilter } : {}),
        },
        select: { phcId: true },
      });
      const phcIds = [
        ...new Set(assignments.map((assignment) => assignment.phcId)),
      ];
      assignedCounsellors = phcIds.length
        ? await this.prisma.counsellorProfile.count({
            where: {
              ...(counsellorFilter ? { id: counsellorFilter } : {}),
              user: { active: true, archivedAt: null },
              phcAssignments: {
                some: { active: true, phcId: { in: phcIds } },
              },
            },
          })
        : 0;
    } else {
      assignedCases = records.length;
    }

    const sessions = records.flatMap((record) => record.counsellingSessions);
    const followUps = records.flatMap((record) => record.followUps);
    const now = new Date();
    return {
      registeredUsers,
      activeDoctors,
      activeCounsellors,
      assignedCounsellors,
      assignedCases,
      counsellingSessions: sessions.length,
      completedSessions: sessions.filter(
        (session) => session.status === 'COMPLETED',
      ).length,
      pendingSessions: sessions.filter(
        (session) => session.status === 'SCHEDULED',
      ).length,
      referrals: records.reduce(
        (sum, record) => sum + record.referrals.length,
        0,
      ),
      reportsUploaded: records.reduce(
        (sum, record) => sum + record.reports.length,
        0,
      ),
      pendingReportReviews: records.reduce(
        (sum, record) =>
          sum +
          record.reports.filter((report) =>
            ['UPLOADED', 'SUBMITTED', 'PENDING_REVIEW'].includes(report.status),
          ).length,
        0,
      ),
      followUpAppointments: records.reduce(
        (sum, record) => sum + record.appointments.length,
        0,
      ),
      followUpsDue: followUps.filter(
        (followUp) =>
          followUp.dueDate <= now &&
          followUp.completedAt === null &&
          followUp.status !== 'COMPLETED' &&
          followUp.status !== 'CANCELLED',
      ).length,
      pendingInvestigations: records.reduce(
        (sum, record) =>
          sum +
          record.investigations.filter(
            (investigation) =>
              investigation.indicated && investigation.status !== 'REVIEWED',
          ).length,
        0,
      ),
      casesAwaitingReferral: records.filter(
        (record) => record.status === CoupleStatus.REFERRAL_PENDING,
      ).length,
      casesRequiringAttention: records.filter(
        (record) =>
          record.status === CoupleStatus.ASSESSMENT_PENDING ||
          record.status === CoupleStatus.REFERRAL_PENDING,
      ).length,
    };
  }

  private registrationMonths(
    records: SelectedCouple[],
    from: Date,
    toExclusive: Date,
  ) {
    const counts = new Map<string, number>();
    const cursor = new Date(from);
    cursor.setUTCDate(1);
    while (cursor < toExclusive) {
      const month = cursor.toISOString().slice(0, 7);
      counts.set(month, 0);
      cursor.setUTCMonth(cursor.getUTCMonth() + 1);
    }
    for (const record of records) {
      const month = record.registration?.registrationDate
        .toISOString()
        .slice(0, 7);
      if (month && counts.has(month)) counts.set(month, counts.get(month)! + 1);
    }
    return [...counts].map(([month, count]) => ({ month, count }));
  }

  private async getVisitorSummary(from: Date, toExclusive: Date) {
    const rows = await this.prisma.visitorAnalytics.findMany({
      where: {
        pagePathHash: VISITOR_PAGE_HASH,
        day: { gte: from, lt: toExclusive },
      },
      select: { day: true, visitCount: true, uniqueVisitorCount: true },
      orderBy: { day: 'asc' },
    });
    return {
      total: rows.reduce((sum, row) => sum + row.visitCount, 0),
      unique: rows.reduce((sum, row) => sum + row.uniqueVisitorCount, 0),
      daily: rows.map((row) => ({
        day: row.day.toISOString().slice(0, 10),
        visits: row.visitCount,
        unique: row.uniqueVisitorCount,
      })),
    };
  }

  /** Returns only PHCs and staff identities that can participate in this user's scope. */
  async getFilterOptions(principal: AuthPrincipal) {
    const scope = this.recordAccess.getAggregateCoupleScope(principal);
    const phcs = await this.prisma.pHC.findMany({
      where:
        principal.role === Role.ADMIN
          ? { archivedAt: null }
          : principal.role === Role.DOCTOR
            ? {
                archivedAt: null,
                doctorAssignments: {
                  some: { active: true, doctor: { userId: principal.sub } },
                },
              }
            : {
                archivedAt: null,
                couples: {
                  some: {
                    AND: [
                      scope,
                      { archivedAt: null, status: { notIn: excludedStatuses } },
                    ],
                  },
                },
              },
      select: { id: true, code: true, name: true },
      orderBy: { name: 'asc' },
    });
    const phcIds = phcs.map((phc) => phc.id);
    const villages = phcIds.length
      ? await this.prisma.village.findMany({
          where: { phcId: { in: phcIds } },
          select: { id: true, name: true, phcId: true },
          orderBy: { name: 'asc' },
        })
      : [];
    const doctors =
      principal.role === Role.COUNSELLOR
        ? []
        : await this.prisma.doctorProfile.findMany({
            where: {
              user: { active: true, archivedAt: null },
              phcAssignments: {
                some: { active: true, phcId: { in: phcIds } },
              },
            },
            select: {
              id: true,
              user: { select: { username: true } },
            },
            orderBy: { user: { username: 'asc' } },
          });
    const counsellors =
      principal.role === Role.COUNSELLOR
        ? []
        : await this.prisma.counsellorProfile.findMany({
            where: {
              user: { active: true, archivedAt: null },
              phcAssignments: {
                some: { active: true, phcId: { in: phcIds } },
              },
            },
            select: {
              id: true,
              user: { select: { username: true } },
            },
            orderBy: { user: { username: 'asc' } },
          });
    return {
      phcs,
      villages,
      doctors: doctors.map(({ id, user }) => ({ id, label: user.username })),
      counsellors: counsellors.map(({ id, user }) => ({
        id,
        label: user.username,
      })),
      statuses: [
        'REGISTERED',
        'ASSESSMENT_PENDING',
        'ACTIVE',
        'REFERRAL_PENDING',
        'FOLLOW_UP',
        'CLOSED',
      ],
    };
  }

  /** Produces the restricted PHC line-list; no partner names or village are selected. */
  async getRegister(
    principal: AuthPrincipal,
    filter: AnalyticsFilter,
  ): Promise<RegisterRow[]> {
    const { from, toExclusive } = this.dateRange(filter);
    const records = await this.prisma.couple.findMany({
      where: this.coupleWhere(principal, filter, { from, toExclusive }),
      select: coupleAnalyticsSelect,
      orderBy: { registration: { registrationDate: 'asc' } },
    });
    return records
      .filter((couple) => couple.registration !== null)
      .map((couple) => this.toRegisterRow(couple));
  }

  async getRegisterPage(
    principal: AuthPrincipal,
    filter: AnalyticsFilter,
    page: number,
    pageSize: number,
  ) {
    const { from, toExclusive } = this.dateRange(filter);
    const where = this.coupleWhere(principal, filter, { from, toExclusive });
    const [total, records] = await Promise.all([
      this.prisma.couple.count({ where }),
      this.prisma.couple.findMany({
        where,
        select: coupleAnalyticsSelect,
        orderBy: { registration: { registrationDate: 'asc' } },
        skip: (page - 1) * pageSize,
        take: pageSize,
      }),
    ]);
    const rows = records
      .filter((couple) => couple.registration !== null)
      .map((couple) => this.toRegisterRow(couple));
    return { rows, total, page, pageSize };
  }

  private toRegisterRow(couple: SelectedCouple) {
    const statusFor = (sex: Sex) => {
      const history =
        sex === Sex.MALE
          ? couple.maleHistory?.status
          : couple.femaleHistory?.status;
      const partnerExaminations = couple.examinations.filter(
        (item) => item.partnerSex === sex,
      );
      return history === SectionStatus.COMPLETE &&
        partnerExaminations.some(
          (item) => item.status === SectionStatus.COMPLETE,
        )
        ? 'COMPLETE'
        : history || partnerExaminations.length
          ? 'INCOMPLETE'
          : 'NOT_STARTED';
    };
    const indicated = couple.investigations.filter((item) => item.indicated);
    const investigationStatus = indicated.length
      ? indicated.every((item) => item.status === 'REVIEWED')
        ? 'COMPLETE'
        : 'PENDING'
      : 'NOT_INDICATED';
    const referralStatuses = [
      ...new Set(couple.referrals.map((item) => item.status)),
    ].sort();
    const followUpStatuses = [
      ...couple.followUps.map((item) =>
        item.completedAt || item.status === 'COMPLETED'
          ? 'COMPLETED'
          : item.status === 'CANCELLED'
            ? 'CANCELLED'
            : 'PENDING',
      ),
      ...couple.appointments.map((item) => item.status),
      ...(couple.followUpVisits.length ? ['COMPLETED'] : []),
    ];
    const followUpStatus = followUpStatuses.length
      ? followUpStatuses.some(
          (status) => status !== 'COMPLETED' && status !== 'CANCELLED',
        )
        ? 'PENDING'
        : followUpStatuses.every((status) => status === 'CANCELLED')
          ? 'CANCELLED'
          : 'COMPLETED'
      : 'NOT_SCHEDULED';
    return {
      coupleId: couple.coupleId,
      registrationDate: couple
        .registration!.registrationDate.toISOString()
        .slice(0, 10),
      phc: `${couple.phc.code} — ${couple.phc.name}`,
      infertilityType: couple.registration!.infertilityType,
      maleAssessmentStatus: statusFor(Sex.MALE),
      femaleAssessmentStatus: statusFor(Sex.FEMALE),
      investigationStatus,
      referralStatus: referralStatuses.join(', ') || 'NONE',
      followUpStatus,
    };
  }

  async getPublishedAnnouncements() {
    return this.prisma.announcement.findMany({
      where: { published: true, publishedAt: { not: null } },
      select: {
        id: true,
        titleEnglish: true,
        titleTelugu: true,
        bodyEnglish: true,
        bodyTelugu: true,
        publishedAt: true,
      },
      orderBy: { publishedAt: 'desc' },
    });
  }

  async getManagedAnnouncements() {
    return this.prisma.announcement.findMany({
      select: {
        id: true,
        titleEnglish: true,
        titleTelugu: true,
        bodyEnglish: true,
        bodyTelugu: true,
        published: true,
        publishedAt: true,
        createdAt: true,
      },
      orderBy: { updatedAt: 'desc' },
    });
  }

  async createAnnouncement(
    principal: AuthPrincipal,
    input: AnnouncementCreate,
  ) {
    if (principal.role !== Role.ADMIN) throw new NotFoundException();
    const announcement = await this.prisma.announcement.create({
      data: {
        ...input,
        approvedByUserId: input.published ? principal.sub : null,
        publishedAt: input.published ? new Date() : null,
      },
    });
    await this.audit.append({
      actorUserId: principal.sub,
      action: input.published
        ? 'ANNOUNCEMENT_PUBLISHED'
        : 'ANNOUNCEMENT_CREATED',
      entityType: 'ANNOUNCEMENT',
      entityId: announcement.id,
    });
    return announcement;
  }

  async updateAnnouncement(
    principal: AuthPrincipal,
    id: string,
    input: AnnouncementUpdate,
  ) {
    if (principal.role !== Role.ADMIN) throw new NotFoundException();
    const existing = await this.prisma.announcement.findUnique({
      where: { id },
      select: { id: true, published: true },
    });
    if (!existing) throw new NotFoundException();
    const announcement = await this.prisma.announcement.update({
      where: { id },
      data: {
        ...input,
        ...(input.published === undefined
          ? {}
          : {
              approvedByUserId: input.published ? principal.sub : null,
              publishedAt: input.published ? new Date() : null,
            }),
      },
    });
    await this.audit.append({
      actorUserId: principal.sub,
      action:
        input.published === undefined
          ? 'ANNOUNCEMENT_UPDATED'
          : input.published
            ? 'ANNOUNCEMENT_PUBLISHED'
            : 'ANNOUNCEMENT_UNPUBLISHED',
      entityType: 'ANNOUNCEMENT',
      entityId: id,
    });
    return announcement;
  }

  async auditRegisterExport(principal: AuthPrincipal): Promise<void> {
    await this.audit.append({
      actorUserId: principal.sub,
      action: 'EXPORT',
      entityType: 'PHC_REGISTER',
    });
  }
}
