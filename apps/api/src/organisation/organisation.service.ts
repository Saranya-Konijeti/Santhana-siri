import {
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Role, Sex } from '@prisma/client';
import * as argon2 from 'argon2';
import { randomBytes } from 'node:crypto';
import { PrismaService } from '../prisma/prisma.service';
import type { AuthPrincipal } from '../auth/auth.types';
import { AuditService } from '../audit/audit.service';

@Injectable()
export class OrganisationService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
  ) {}

  private requireAdmin(principal: AuthPrincipal): void {
    if (principal.role !== Role.ADMIN) throw new ForbiddenException();
  }

  private async doctorCanUsePhc(
    principal: AuthPrincipal,
    phcId: string,
  ): Promise<void> {
    if (principal.role === Role.ADMIN) return;
    if (principal.role !== Role.DOCTOR) throw new ForbiddenException();
    const assignment = await this.prisma.doctorAssignment.findFirst({
      where: { phcId, active: true, doctor: { userId: principal.sub } },
      select: { id: true },
    });
    if (!assignment) throw new NotFoundException();
  }

  private async requirePhcReadAccess(
    principal: AuthPrincipal,
    phcId: string,
  ): Promise<void> {
    if (principal.role === Role.ADMIN) return;
    if (principal.role === Role.DOCTOR) {
      await this.doctorCanUsePhc(principal, phcId);
      return;
    }
    if (principal.role !== Role.COUNSELLOR) throw new ForbiddenException();
    const assignment = await this.prisma.counsellorAssignment.findFirst({
      where: {
        phcId,
        active: true,
        counsellor: { userId: principal.sub },
      },
      select: { id: true },
    });
    if (!assignment) throw new NotFoundException();
  }

  private async requireCounsellorInScope(
    principal: AuthPrincipal,
    counsellorProfileId: string,
  ): Promise<void> {
    if (principal.role === Role.ADMIN) return;
    if (principal.role !== Role.DOCTOR) throw new ForbiddenException();
    const assignment = await this.prisma.counsellorAssignment.findFirst({
      where: {
        counsellorId: counsellorProfileId,
        active: true,
        phc: {
          doctorAssignments: {
            some: { active: true, doctor: { userId: principal.sub } },
          },
        },
      },
      select: { id: true },
    });
    if (!assignment) throw new NotFoundException();
  }

  async listPhcs(principal: AuthPrincipal) {
    if (principal.role === Role.ADMIN) {
      return this.prisma.pHC.findMany({
        where: { archivedAt: null },
        orderBy: { code: 'asc' },
      });
    }
    if (principal.role === Role.DOCTOR) {
      return this.prisma.pHC.findMany({
        where: {
          archivedAt: null,
          doctorAssignments: {
            some: { active: true, doctor: { userId: principal.sub } },
          },
        },
        orderBy: { code: 'asc' },
      });
    }
    if (principal.role === Role.COUNSELLOR) {
      return this.prisma.pHC.findMany({
        where: {
          archivedAt: null,
          counsellorAssignments: {
            some: {
              active: true,
              counsellor: { userId: principal.sub },
            },
          },
        },
        orderBy: { code: 'asc' },
      });
    }
    throw new ForbiddenException();
  }

  async createPhc(
    principal: AuthPrincipal,
    input: { code: string; name: string; type: 'PHC' | 'UPHC' },
  ) {
    this.requireAdmin(principal);
    const phc = await this.prisma.pHC.create({ data: input });
    await this.audit.append({
      actorUserId: principal.sub,
      action: 'CREATE_PHC',
      entityType: 'PHC',
      entityId: phc.id,
    });
    return phc;
  }

  /** Applies a validated facility edit and writes an audit event. */
  async updatePhc(
    principal: AuthPrincipal,
    phcId: string,
    input: { code?: string; name?: string; type?: 'PHC' | 'UPHC' },
  ) {
    this.requireAdmin(principal);
    const phc = await this.prisma.pHC.update({
      where: { id: phcId },
      data: input,
    });
    await this.audit.append({
      actorUserId: principal.sub,
      action: 'UPDATE_PHC',
      entityType: 'PHC',
      entityId: phcId,
    });
    return phc;
  }

  async listVillages(principal: AuthPrincipal, phcId: string) {
    await this.requirePhcReadAccess(principal, phcId);
    return this.prisma.village.findMany({
      where: { phcId },
      orderBy: { name: 'asc' },
    });
  }

  async createVillage(
    principal: AuthPrincipal,
    phcId: string,
    input: { name: string; code?: string },
  ) {
    this.requireAdmin(principal);
    const phc = await this.prisma.pHC.findUnique({
      where: { id: phcId },
      select: { id: true },
    });
    if (!phc) throw new NotFoundException();
    const village = await this.prisma.village.create({
      data: { phcId, ...input },
    });
    await this.audit.append({
      actorUserId: principal.sub,
      action: 'CREATE_VILLAGE',
      entityType: 'VILLAGE',
      entityId: village.id,
    });
    return village;
  }

  /** Applies a validated village edit and writes an audit event. */
  async updateVillage(
    principal: AuthPrincipal,
    villageId: string,
    input: { name?: string; code?: string | null },
  ) {
    this.requireAdmin(principal);
    const village = await this.prisma.village.update({
      where: { id: villageId },
      data: input,
    });
    await this.audit.append({
      actorUserId: principal.sub,
      action: 'UPDATE_VILLAGE',
      entityType: 'VILLAGE',
      entityId: villageId,
    });
    return village;
  }

  async listDoctors(principal: AuthPrincipal) {
    this.requireAdmin(principal);
    return this.prisma.doctorProfile.findMany({
      include: {
        user: {
          select: {
            id: true,
            username: true,
            active: true,
            person: { select: { name: true } },
          },
        },
        phcAssignments: { where: { active: true }, include: { phc: true } },
      },
      orderBy: { createdAt: 'asc' },
    });
  }

  /** Returns a programme-safe, paginated case roster for a doctor's active PHCs. */
  async doctorCaseload(
    principal: AuthPrincipal,
    profileId: string,
    page: number,
    pageSize: number,
  ) {
    this.requireAdmin(principal);
    const doctor = await this.prisma.doctorProfile.findUnique({
      where: { id: profileId },
      select: {
        id: true,
        phcAssignments: {
          where: { active: true },
          select: {
            phcId: true,
            phc: { select: { code: true, name: true } },
          },
        },
      },
    });
    if (!doctor) throw new NotFoundException();

    const phcIds = doctor.phcAssignments.map(({ phcId }) => phcId);
    if (phcIds.length === 0) {
      return { phcs: [], cases: [], total: 0, page, pageSize };
    }

    const where = { archivedAt: null, phcId: { in: phcIds } };
    const [total, cases] = await Promise.all([
      this.prisma.couple.count({ where }),
      this.prisma.couple.findMany({
        where,
        select: {
          id: true,
          coupleId: true,
          status: true,
          phc: { select: { code: true, name: true } },
          assignments: {
            where: { active: true },
            select: {
              counsellor: {
                select: {
                  counsellorId: true,
                  user: { select: { username: true } },
                },
              },
            },
          },
        },
        orderBy: { coupleId: 'asc' },
        skip: (page - 1) * pageSize,
        take: pageSize,
      }),
    ]);

    return {
      phcs: doctor.phcAssignments.map(({ phc }) => phc),
      cases,
      total,
      page,
      pageSize,
    };
  }

  async createDoctor(
    principal: AuthPrincipal,
    input: {
      username: string;
      name: string;
      designation?: string;
      phcId?: string;
      sex?: Sex;
    },
  ) {
    this.requireAdmin(principal);
    if (input.phcId) await this.doctorCanUsePhc(principal, input.phcId);
    const temporaryPassword = `Temp-${randomBytes(6).toString('hex')}`;
    const passwordHash = await argon2.hash(temporaryPassword);
    const personId = `SLP-WG-${new Date().getUTCFullYear()}-${String((await this.prisma.person.count()) + 1).padStart(6, '0')}`;
    return this.prisma.$transaction(async (tx) => {
      const person = await tx.person.create({
        data: {
          personId,
          name: input.name,
          sex: input.sex ?? Sex.UNKNOWN,
          active: true,
        },
      });
      const user = await tx.user.create({
        data: {
          username: input.username,
          role: Role.DOCTOR,
          passwordHash,
          forcePasswordChange: true,
          personId: person.id,
        },
      });
      const doctor = await tx.doctorProfile.create({
        data: { userId: user.id, designation: input.designation },
      });
      if (input.phcId) {
        await tx.doctorAssignment.create({
          data: { doctorId: doctor.id, phcId: input.phcId, active: true },
        });
      }
      await this.audit.append({
        actorUserId: principal.sub,
        action: 'CREATE_DOCTOR',
        entityType: 'USER',
        entityId: user.id,
      });
      return { id: doctor.id, userId: user.id, temporaryPassword };
    });
  }

  /** Updates only an administrator-managed doctor profile and records the action. */
  async updateDoctor(
    principal: AuthPrincipal,
    profileId: string,
    input: { name?: string; designation?: string },
  ) {
    this.requireAdmin(principal);
    const profile = await this.prisma.doctorProfile.findUnique({
      where: { id: profileId },
      select: { id: true, user: { select: { personId: true } } },
    });
    if (!profile) throw new NotFoundException();
    if (input.name !== undefined && !profile.user.personId) {
      throw new NotFoundException();
    }

    const updated = await this.prisma.$transaction(async (tx) => {
      const doctor = await tx.doctorProfile.update({
        where: { id: profileId },
        data: { designation: input.designation },
      });
      if (input.name !== undefined && profile.user.personId) {
        await tx.person.update({
          where: { id: profile.user.personId },
          data: { name: input.name },
        });
      }
      return doctor;
    });
    await this.audit.append({
      actorUserId: principal.sub,
      action: 'UPDATE_DOCTOR',
      entityType: 'DOCTOR',
      entityId: profileId,
    });
    return updated;
  }

  /** Creates or restores the administrator-authorized doctor-to-PHC assignment. */
  async assignDoctorToPhc(
    principal: AuthPrincipal,
    doctorProfileId: string,
    phcId: string,
  ) {
    this.requireAdmin(principal);
    const [doctor, phc] = await Promise.all([
      this.prisma.doctorProfile.findUnique({
        where: { id: doctorProfileId },
        select: { id: true },
      }),
      this.prisma.pHC.findUnique({
        where: { id: phcId },
        select: { id: true },
      }),
    ]);
    if (!doctor || !phc) throw new NotFoundException();
    const assignment = await this.prisma.doctorAssignment.upsert({
      where: {
        doctorId_phcId: { doctorId: doctorProfileId, phcId },
      },
      update: { active: true },
      create: { doctorId: doctorProfileId, phcId, active: true },
    });
    await this.audit.append({
      actorUserId: principal.sub,
      action: 'ASSIGN_DOCTOR_PHC',
      entityType: 'DOCTOR',
      entityId: doctorProfileId,
    });
    return assignment;
  }

  async listCounsellors(principal: AuthPrincipal) {
    if (principal.role === Role.ADMIN) {
      return this.prisma.counsellorProfile.findMany({
        include: {
          user: {
            select: {
              id: true,
              username: true,
              active: true,
              person: { select: { name: true, sex: true } },
            },
          },
          phcAssignments: { where: { active: true }, include: { phc: true } },
          assignments: {
            where: { active: true },
            include: {
              couple: {
                select: {
                  id: true,
                  coupleId: true,
                  status: true,
                  phc: { select: { code: true, name: true } },
                },
              },
            },
          },
        },
        orderBy: { createdAt: 'asc' },
      });
    }
    if (principal.role !== Role.DOCTOR) throw new ForbiddenException();
    return this.prisma.counsellorProfile.findMany({
      where: {
        phcAssignments: {
          some: {
            active: true,
            phc: {
              doctorAssignments: {
                some: { active: true, doctor: { userId: principal.sub } },
              },
            },
          },
        },
      },
      include: {
        user: {
          select: {
            id: true,
            username: true,
            active: true,
            person: { select: { name: true, sex: true } },
          },
        },
        phcAssignments: { where: { active: true }, include: { phc: true } },
        assignments: {
          where: {
            active: true,
            couple: {
              phc: {
                doctorAssignments: {
                  some: { active: true, doctor: { userId: principal.sub } },
                },
              },
            },
          },
          include: {
            couple: {
              select: {
                id: true,
                coupleId: true,
                status: true,
                phc: { select: { code: true, name: true } },
              },
            },
          },
        },
      },
      orderBy: { createdAt: 'asc' },
    });
  }

  async createCounsellor(
    principal: AuthPrincipal,
    input: {
      username: string;
      name: string;
      designation?: string;
      phcId: string;
      sex?: Sex;
    },
  ) {
    await this.doctorCanUsePhc(principal, input.phcId);
    const temporaryPassword = `Temp-${randomBytes(6).toString('hex')}`;
    const passwordHash = await argon2.hash(temporaryPassword);
    const count = await this.prisma.counsellorProfile.count();
    const counsellorId = `COUNSELLOR-${String(count + 1).padStart(6, '0')}`;
    const personId = `SLP-WG-${new Date().getUTCFullYear()}-${String((await this.prisma.person.count()) + 1).padStart(6, '0')}`;
    return this.prisma.$transaction(async (tx) => {
      const person = await tx.person.create({
        data: {
          personId,
          name: input.name,
          sex: input.sex ?? Sex.UNKNOWN,
          active: true,
        },
      });
      const user = await tx.user.create({
        data: {
          username: input.username,
          role: Role.COUNSELLOR,
          passwordHash,
          forcePasswordChange: true,
          personId: person.id,
        },
      });
      const counsellor = await tx.counsellorProfile.create({
        data: { counsellorId, userId: user.id, designation: input.designation },
      });
      await tx.counsellorAssignment.create({
        data: { counsellorId: counsellor.id, phcId: input.phcId, active: true },
      });
      await this.audit.append({
        actorUserId: principal.sub,
        action: 'CREATE_COUNSELLOR',
        entityType: 'USER',
        entityId: user.id,
      });
      return {
        id: counsellor.id,
        counsellorId,
        userId: user.id,
        temporaryPassword,
      };
    });
  }

  async updateCounsellor(
    principal: AuthPrincipal,
    profileId: string,
    input: { designation?: string; active?: boolean },
  ) {
    const profile = await this.prisma.counsellorProfile.findUnique({
      where: { id: profileId },
      include: { phcAssignments: { where: { active: true } } },
    });
    if (!profile) throw new NotFoundException();
    if (principal.role === Role.DOCTOR) {
      if (profile.phcAssignments.length === 0) throw new NotFoundException();
      for (const assignment of profile.phcAssignments) {
        await this.doctorCanUsePhc(principal, assignment.phcId);
      }
    } else {
      this.requireAdmin(principal);
    }
    const updated = await this.prisma.$transaction(async (tx) => {
      const profileUpdate = await tx.counsellorProfile.update({
        where: { id: profileId },
        data: { designation: input.designation },
      });
      if (input.active !== undefined) {
        await tx.user.update({
          where: { id: profile.userId },
          data: { active: input.active },
        });
        if (!input.active) {
          await tx.refreshSession.updateMany({
            where: { userId: profile.userId, revokedAt: null },
            data: { revokedAt: new Date() },
          });
        }
      }
      return profileUpdate;
    });
    await this.audit.append({
      actorUserId: principal.sub,
      action: 'UPDATE_COUNSELLOR',
      entityType: 'COUNSELLOR',
      entityId: profileId,
    });
    return updated;
  }

  async assignCouple(
    principal: AuthPrincipal,
    coupleId: string,
    counsellorProfileId: string,
    reason: string,
  ) {
    const couple = await this.prisma.couple.findUnique({
      where: { id: coupleId },
      select: { id: true, phcId: true },
    });
    if (!couple) throw new NotFoundException();
    await this.doctorCanUsePhc(principal, couple.phcId);
    await this.requireCounsellorInScope(principal, counsellorProfileId);
    const existing = await this.prisma.coupleAssignment.findFirst({
      where: { coupleId, active: true },
      select: { id: true, counsellorId: true },
    });
    if (existing?.counsellorId === counsellorProfileId) return existing;
    return this.prisma.$transaction(async (tx) => {
      if (existing) {
        await tx.coupleAssignment.update({
          where: { id: existing.id },
          data: { active: false, reassignedAt: new Date() },
        });
      }
      const assignment = await tx.coupleAssignment.create({
        data: { coupleId, counsellorId: counsellorProfileId, active: true },
      });
      await tx.coupleAssignmentHistory.create({
        data: {
          coupleId,
          assignmentId: assignment.id,
          counsellorId: counsellorProfileId,
          previousCounsellorId: existing?.counsellorId,
          action: existing ? 'REASSIGNED' : 'ASSIGNED',
          reason,
          changedByUserId: principal.sub,
        },
      });
      await this.audit.append({
        actorUserId: principal.sub,
        coupleId,
        action: existing ? 'REASSIGN_COUPLE' : 'ASSIGN_COUPLE',
        entityType: 'COUPLE',
        entityId: coupleId,
      });
      return assignment;
    });
  }

  async assignmentHistory(principal: AuthPrincipal, coupleId: string) {
    const couple = await this.prisma.couple.findUnique({
      where: { id: coupleId },
      select: { id: true, phcId: true },
    });
    if (!couple) throw new NotFoundException();
    await this.doctorCanUsePhc(principal, couple.phcId);
    return this.prisma.coupleAssignmentHistory.findMany({
      where: { coupleId },
      include: {
        counsellor: { include: { user: { select: { username: true } } } },
      },
      orderBy: { changedAt: 'desc' },
    });
  }

  /** Returns assignment-safe couple identifiers within the caller's authorised PHCs. */
  async searchCouples(principal: AuthPrincipal, query: string) {
    if (principal.role !== Role.ADMIN && principal.role !== Role.DOCTOR) {
      throw new ForbiddenException();
    }
    const compactQuery = query.trim().replace(/[\s-]/g, '').toUpperCase();
    const numericSequence = compactQuery.match(/^\d+$/)
      ? compactQuery.replace(/^0+(?=\d)/, '')
      : null;
    const searchTerms = [
      query.trim().toUpperCase(),
      compactQuery,
      ...(numericSequence
        ? [numericSequence, numericSequence.padStart(6, '0')]
        : []),
    ].filter(
      (term, index, terms) => term.length > 0 && terms.indexOf(term) === index,
    );
    return this.prisma.couple.findMany({
      where: {
        archivedAt: null,
        OR: [
          ...searchTerms.flatMap((term) => [
            { coupleId: { contains: term, mode: 'insensitive' as const } },
            { id: term },
          ]),
          {
            registration: {
              is: { femaleName: { contains: query, mode: 'insensitive' } },
            },
          },
          {
            registration: {
              is: { maleName: { contains: query, mode: 'insensitive' } },
            },
          },
        ],
        ...(principal.role === Role.DOCTOR
          ? {
              phc: {
                doctorAssignments: {
                  some: {
                    active: true,
                    doctor: { userId: principal.sub },
                  },
                },
              },
            }
          : {}),
      },
      select: {
        id: true,
        coupleId: true,
        status: true,
        registration: { select: { femaleName: true, maleName: true } },
        phc: { select: { code: true, name: true } },
        assignments: {
          where: { active: true },
          select: {
            counsellorId: true,
            counsellor: {
              select: {
                counsellorId: true,
                user: { select: { username: true } },
              },
            },
          },
        },
      },
      orderBy: { coupleId: 'asc' },
      take: 20,
    });
  }

  async counsellorActivity(principal: AuthPrincipal, profileId: string) {
    await this.requireCounsellorInScope(principal, profileId);
    const [activeCases, sessions, profile] = await Promise.all([
      this.prisma.coupleAssignment.count({
        where: { counsellorId: profileId, active: true },
      }),
      this.prisma.counsellingSession.count({
        where: { counsellorId: profileId },
      }),
      this.prisma.counsellorProfile.findUnique({
        where: { id: profileId },
        include: { user: { select: { active: true, lastLoginAt: true } } },
      }),
    ]);
    if (!profile) throw new NotFoundException();
    return {
      counsellorId: profile.counsellorId,
      activeCases,
      totalSessions: sessions,
      active: profile.user.active,
      lastLoginAt: profile.user.lastLoginAt,
    };
  }

  async listTeams(principal: AuthPrincipal) {
    if (principal.role === Role.ADMIN) {
      return this.prisma.counsellingTeam.findMany({
        include: {
          members: {
            include: {
              counsellor: {
                include: { user: { select: { username: true, active: true } } },
              },
            },
          },
        },
        orderBy: { name: 'asc' },
      });
    }
    if (principal.role !== Role.DOCTOR) throw new ForbiddenException();
    return this.prisma.counsellingTeam.findMany({
      where: { active: true },
      include: {
        members: {
          where: {
            counsellor: {
              phcAssignments: {
                some: {
                  active: true,
                  phc: {
                    doctorAssignments: {
                      some: { active: true, doctor: { userId: principal.sub } },
                    },
                  },
                },
              },
            },
          },
          include: {
            counsellor: {
              include: { user: { select: { username: true, active: true } } },
            },
          },
        },
      },
      orderBy: { name: 'asc' },
    });
  }

  async createTeam(
    principal: AuthPrincipal,
    input: { name: string; active: boolean },
  ) {
    this.requireAdmin(principal);
    const team = await this.prisma.counsellingTeam.create({ data: input });
    await this.audit.append({
      actorUserId: principal.sub,
      action: 'CREATE_COUNSELLING_TEAM',
      entityType: 'TEAM',
      entityId: team.id,
    });
    return team;
  }

  async addTeamMember(
    principal: AuthPrincipal,
    teamId: string,
    counsellorProfileId: string,
  ) {
    await this.requireCounsellorInScope(principal, counsellorProfileId);
    const team = await this.prisma.counsellingTeam.findUnique({
      where: { id: teamId },
    });
    if (!team) throw new NotFoundException();
    const member = await this.prisma.counsellingTeamMember.upsert({
      where: {
        teamId_counsellorId: { teamId, counsellorId: counsellorProfileId },
      },
      update: {},
      create: { teamId, counsellorId: counsellorProfileId },
    });
    await this.audit.append({
      actorUserId: principal.sub,
      action: 'ADD_TEAM_MEMBER',
      entityType: 'TEAM',
      entityId: teamId,
    });
    return member;
  }
}
