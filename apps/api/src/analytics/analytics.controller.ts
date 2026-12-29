import {
  BadRequestException,
  Body,
  Controller,
  Get,
  NotFoundException,
  Param,
  Patch,
  Post,
  Query,
  Req,
  Res,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { Role } from '@prisma/client';
import type { Request, Response } from 'express';
import {
  analyticsExportQuerySchema,
  analyticsFilterSchema,
  analyticsRegisterQuerySchema,
  announcementCreateSchema,
  announcementUpdateSchema,
} from '@santhana/validation';
import type { AuthPrincipal } from '../auth/auth.types';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { Roles } from '../auth/roles.decorator';
import { RolesGuard } from '../auth/roles.guard';
import { AnalyticsExportService } from './analytics-export.service';
import { AnalyticsService } from './analytics.service';
import { VisitorAnalyticsService } from './visitor-analytics.service';
import type { RegisterExportFormat } from './analytics-export.service';

const dashboardRoles = [Role.ADMIN, Role.DOCTOR, Role.COUNSELLOR];

@ApiTags('analytics')
@ApiBearerAuth()
@Controller('analytics')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(...dashboardRoles)
export class AnalyticsController {
  constructor(
    private readonly analytics: AnalyticsService,
    private readonly exports: AnalyticsExportService,
  ) {}

  @Get('dashboard')
  getDashboard(@Req() request: Request, @Query() query: unknown) {
    return this.analytics.getDashboard(
      this.principal(request),
      this.parseFilter(query),
    );
  }

  @Get('filters')
  getFilters(@Req() request: Request) {
    return this.analytics.getFilterOptions(this.principal(request));
  }

  @Get('register')
  getRegister(@Req() request: Request, @Query() query: unknown) {
    const parsed = analyticsRegisterQuerySchema.safeParse(query);
    if (!parsed.success) throw new BadRequestException(parsed.error.flatten());
    const { page, pageSize, ...filter } = parsed.data;
    return this.analytics.getRegisterPage(
      this.principal(request),
      filter,
      page,
      pageSize,
    );
  }

  @Get('register/export')
  async exportRegister(
    @Req() request: Request,
    @Query() query: unknown,
    @Res() response: Response,
  ) {
    const parsed = analyticsExportQuerySchema.safeParse(query);
    if (!parsed.success) {
      throw new BadRequestException(parsed.error.flatten());
    }
    if (parsed.data.from > parsed.data.to) {
      throw new BadRequestException(
        'The start date must not be after the end date',
      );
    }
    const principal = this.principal(request);
    const { format, language, ...filter } = parsed.data;
    const rows = await this.analytics.getRegister(principal, filter);
    if (filter.villageId && rows.length < 5) {
      throw new BadRequestException(
        'This village export is hidden because fewer than five records match.',
      );
    }
    const data = await this.exports.generate(rows, format, language);
    await this.analytics.auditRegisterExport(principal);
    const contentTypes: Record<RegisterExportFormat, string> = {
      csv: 'text/csv; charset=utf-8',
      xlsx: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      pdf: 'application/pdf',
    };
    response.setHeader('Content-Type', contentTypes[format]);
    response.setHeader(
      'Content-Disposition',
      `attachment; filename="phc-register-${language}.${format}"`,
    );
    response.send(data);
  }

  @Get('announcements/manage')
  @Roles(Role.ADMIN)
  getManagedAnnouncements() {
    return this.analytics.getManagedAnnouncements();
  }

  @Get('announcements')
  getPublishedAnnouncements() {
    return this.analytics.getPublishedAnnouncements();
  }

  @Post('announcements')
  @Roles(Role.ADMIN)
  createAnnouncement(@Req() request: Request, @Body() body: unknown) {
    const parsed = announcementCreateSchema.safeParse(body);
    if (!parsed.success) {
      throw new BadRequestException(parsed.error.flatten());
    }
    return this.analytics.createAnnouncement(
      this.principal(request),
      parsed.data,
    );
  }

  @Patch('announcements/:id')
  @Roles(Role.ADMIN)
  updateAnnouncement(
    @Req() request: Request,
    @Param('id') id: string,
    @Body() body: unknown,
  ) {
    const parsed = announcementUpdateSchema.safeParse(body);
    if (!parsed.success) {
      throw new BadRequestException(parsed.error.flatten());
    }
    return this.analytics.updateAnnouncement(
      this.principal(request),
      id,
      parsed.data,
    );
  }

  private parseFilter(query: unknown) {
    const parsed = analyticsFilterSchema.safeParse(query);
    if (!parsed.success) {
      throw new BadRequestException(parsed.error.flatten());
    }
    if (parsed.data.from > parsed.data.to) {
      throw new BadRequestException(
        'The start date must not be after the end date',
      );
    }
    return parsed.data;
  }

  private principal(request: Request): AuthPrincipal {
    const principal = request.user as AuthPrincipal | undefined;
    if (!principal) throw new NotFoundException();
    return principal;
  }
}

@ApiTags('analytics')
@Controller('analytics')
export class VisitorAnalyticsController {
  constructor(private readonly visitors: VisitorAnalyticsService) {}

  @Post('visitor')
  async recordVisitor(
    @Req() request: Request,
    @Res({ passthrough: true }) response: Response,
  ) {
    await this.visitors.recordHomePageView(request, response);
    return { recorded: true };
  }
}
