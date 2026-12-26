import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class AuditService {
  constructor(private readonly prisma: PrismaService) {}

  /** Appends an audit event without accepting clinical values or request bodies. */
  async append(input: {
    actorUserId?: string;
    coupleId?: string;
    action: string;
    entityType: string;
    entityId?: string;
  }): Promise<void> {
    await this.prisma.auditLog.create({
      data: {
        actorUserId: input.actorUserId,
        coupleId: input.coupleId,
        action: input.action,
        entityType: input.entityType,
        entityId: input.entityId,
      },
    });
  }
}
