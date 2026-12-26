import { Injectable, NotFoundException } from '@nestjs/common';
import { Prisma, Role } from '@prisma/client';
import type { AuthPrincipal } from './auth.types';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class RecordAccessService {
  constructor(private readonly prisma: PrismaService) {}

  /** Enforces couple record scope for every later module. */
  async requireCoupleAccess(
    principal: AuthPrincipal,
    coupleId: string,
  ): Promise<void> {
    if (principal.role === Role.ADMIN) throw new NotFoundException();

    if (principal.role === Role.COUNSELLOR) {
      const assignment = await this.prisma.coupleAssignment.findFirst({
        where: {
          coupleId,
          active: true,
          counsellor: { userId: principal.sub },
        },
        select: { id: true },
      });
      if (!assignment) throw new NotFoundException();
      return;
    }

    if (principal.role === Role.DOCTOR) {
      const access = await this.prisma.couple.findFirst({
        where: {
          id: coupleId,
          phc: {
            doctorAssignments: {
              some: { active: true, doctor: { userId: principal.sub } },
            },
          },
        },
        select: { id: true },
      });
      if (!access) throw new NotFoundException();
      return;
    }

    if (principal.role === Role.COUPLE) {
      const own = await this.prisma.partnerProfile.findFirst({
        where: { coupleId, person: { user: { id: principal.sub } } },
        select: { id: true },
      });
      if (!own) throw new NotFoundException();
      return;
    }

    throw new NotFoundException();
  }

  /** Admin and doctors receive district/KPI scope; couples receive no aggregate KPI scope. */
  async requireAggregateScope(principal: AuthPrincipal): Promise<void> {
    await Promise.resolve();
    if (principal.role === Role.ADMIN || principal.role === Role.DOCTOR) return;
    throw new NotFoundException();
  }

  /** Returns an aggregate-only couple scope without exposing out-of-scope records. */
  getAggregateCoupleScope(principal: AuthPrincipal): Prisma.CoupleWhereInput {
    if (principal.role === Role.ADMIN) return {};
    if (principal.role === Role.DOCTOR) {
      return {
        phc: {
          doctorAssignments: {
            some: { active: true, doctor: { userId: principal.sub } },
          },
        },
      };
    }
    if (principal.role === Role.COUNSELLOR) {
      return {
        assignments: {
          some: {
            active: true,
            counsellor: { userId: principal.sub },
          },
        },
      };
    }
    throw new NotFoundException();
  }
}
