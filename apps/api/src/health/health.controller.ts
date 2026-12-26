import { Controller, Get, ServiceUnavailableException } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import type { HealthResponse } from '@santhana/shared-types';
import { PrismaService } from '../prisma/prisma.service';

@ApiTags('health')
@Controller('health')
export class HealthController {
  constructor(private readonly prisma: PrismaService) {}

  @Get()
  @ApiOperation({ summary: 'Report API and PostgreSQL availability' })
  async getHealth(): Promise<HealthResponse> {
    try {
      await this.prisma.isDatabaseConnected();
      return {
        status: 'ok',
        database: 'connected',
        timestamp: new Date().toISOString(),
      };
    } catch {
      throw new ServiceUnavailableException({
        status: 'degraded',
        database: 'disconnected',
        timestamp: new Date().toISOString(),
      } satisfies HealthResponse);
    }
  }
}
