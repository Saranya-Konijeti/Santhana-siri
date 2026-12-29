import {
  BadRequestException,
  Body,
  Controller,
  Get,
  Param,
  Patch,
  Post,
  Query,
  Req,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import type { Request } from 'express';
import { Role } from '@prisma/client';
import {
  assignmentSchema,
  counsellorUpdateSchema,
  coupleSearchSchema,
  phcCreateSchema,
  phcUpdateSchema,
  doctorPhcAssignmentSchema,
  staffCreateSchema,
  staffUpdateSchema,
  villageCreateSchema,
  villageUpdateSchema,
  teamCreateSchema,
} from '@santhana/validation';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { Roles } from '../auth/roles.decorator';
import { RolesGuard } from '../auth/roles.guard';
import type { AuthPrincipal } from '../auth/auth.types';
import { OrganisationService } from './organisation.service';

@ApiTags('organisation')
@Controller('organisation')
@UseGuards(JwtAuthGuard)
@ApiBearerAuth()
export class OrganisationController {
  constructor(private readonly organisation: OrganisationService) {}

  @Get('phcs')
  @ApiOperation({ summary: 'List PHCs visible to the caller' })
  async listPhcs(@Req() request: Request) {
    const principal = (request as unknown as { user: AuthPrincipal }).user;
    return this.organisation.listPhcs(principal);
  }

  @Post('phcs')
  @UseGuards(RolesGuard)
  @Roles(Role.ADMIN)
  async createPhc(@Req() request: Request, @Body() body: unknown) {
    const parsed = phcCreateSchema.safeParse(body);
    if (!parsed.success) throw new BadRequestException(parsed.error.flatten());
    const principal = (request as unknown as { user: AuthPrincipal }).user;
    return this.organisation.createPhc(principal, parsed.data);
  }

  @Patch('phcs/:phcId')
  @UseGuards(RolesGuard)
  @Roles(Role.ADMIN)
  async updatePhc(
    @Req() request: Request,
    @Param('phcId') phcId: string,
    @Body() body: unknown,
  ) {
    const parsed = phcUpdateSchema.safeParse(body);
    if (!parsed.success) throw new BadRequestException(parsed.error.flatten());
    const principal = (request as unknown as { user: AuthPrincipal }).user;
    return this.organisation.updatePhc(principal, phcId, parsed.data);
  }

  @Get('phcs/:phcId/villages')
  async listVillages(@Req() request: Request, @Param('phcId') phcId: string) {
    const principal = (request as unknown as { user: AuthPrincipal }).user;
    return this.organisation.listVillages(principal, phcId);
  }

  @Post('phcs/:phcId/villages')
  async createVillage(
    @Req() request: Request,
    @Param('phcId') phcId: string,
    @Body() body: unknown,
  ) {
    const parsed = villageCreateSchema.safeParse(body);
    if (!parsed.success) throw new BadRequestException(parsed.error.flatten());
    const principal = (request as unknown as { user: AuthPrincipal }).user;
    return this.organisation.createVillage(principal, phcId, parsed.data);
  }

  @Patch('villages/:villageId')
  @UseGuards(RolesGuard)
  @Roles(Role.ADMIN)
  async updateVillage(
    @Req() request: Request,
    @Param('villageId') villageId: string,
    @Body() body: unknown,
  ) {
    const parsed = villageUpdateSchema.safeParse(body);
    if (!parsed.success) throw new BadRequestException(parsed.error.flatten());
    const principal = (request as unknown as { user: AuthPrincipal }).user;
    return this.organisation.updateVillage(principal, villageId, parsed.data);
  }

  @Get('doctors')
  @UseGuards(RolesGuard)
  @Roles(Role.ADMIN)
  async listDoctors(@Req() request: Request) {
    const principal = (request as unknown as { user: AuthPrincipal }).user;
    return this.organisation.listDoctors(principal);
  }

  @Get('doctors/:profileId/caseload')
  @UseGuards(RolesGuard)
  @Roles(Role.ADMIN)
  async doctorCaseload(
    @Req() request: Request,
    @Param('profileId') profileId: string,
    @Query('page') pageValue?: string,
  ) {
    const page = pageValue === undefined ? 1 : Number(pageValue);
    if (!Number.isSafeInteger(page) || page < 1 || page > 100_000) {
      throw new BadRequestException('page must be a positive integer');
    }
    const principal = (request as unknown as { user: AuthPrincipal }).user;
    return this.organisation.doctorCaseload(principal, profileId, page, 20);
  }

  @Patch('doctors/:profileId')
  @UseGuards(RolesGuard)
  @Roles(Role.ADMIN)
  async updateDoctor(
    @Req() request: Request,
    @Param('profileId') profileId: string,
    @Body() body: unknown,
  ) {
    const parsed = staffUpdateSchema.safeParse(body);
    if (!parsed.success) throw new BadRequestException(parsed.error.flatten());
    const principal = (request as unknown as { user: AuthPrincipal }).user;
    return this.organisation.updateDoctor(principal, profileId, parsed.data);
  }

  @Post('doctors/:profileId/phc-assignments')
  @UseGuards(RolesGuard)
  @Roles(Role.ADMIN)
  async assignDoctorToPhc(
    @Req() request: Request,
    @Param('profileId') profileId: string,
    @Body() body: unknown,
  ) {
    const parsed = doctorPhcAssignmentSchema.safeParse(body);
    if (!parsed.success) throw new BadRequestException(parsed.error.flatten());
    const principal = (request as unknown as { user: AuthPrincipal }).user;
    return this.organisation.assignDoctorToPhc(
      principal,
      profileId,
      parsed.data.phcId,
    );
  }

  @Post('doctors')
  @UseGuards(RolesGuard)
  @Roles(Role.ADMIN)
  async createDoctor(@Req() request: Request, @Body() body: unknown) {
    const parsed = staffCreateSchema.safeParse(body);
    if (!parsed.success) throw new BadRequestException(parsed.error.flatten());
    const principal = (request as unknown as { user: AuthPrincipal }).user;
    return this.organisation.createDoctor(principal, {
      ...parsed.data,
      sex: parsed.data.sex ? parsed.data.sex : undefined,
    });
  }

  @Get('counsellors')
  async listCounsellors(@Req() request: Request) {
    const principal = (request as unknown as { user: AuthPrincipal }).user;
    return this.organisation.listCounsellors(principal);
  }

  @Get('teams')
  async listTeams(@Req() request: Request) {
    const principal = (request as unknown as { user: AuthPrincipal }).user;
    return this.organisation.listTeams(principal);
  }

  @Post('teams')
  @UseGuards(RolesGuard)
  @Roles(Role.ADMIN)
  async createTeam(@Req() request: Request, @Body() body: unknown) {
    const parsed = teamCreateSchema.safeParse(body);
    if (!parsed.success) throw new BadRequestException(parsed.error.flatten());
    const principal = (request as unknown as { user: AuthPrincipal }).user;
    return this.organisation.createTeam(principal, parsed.data);
  }

  @Post('teams/:teamId/members/:counsellorProfileId')
  async addTeamMember(
    @Req() request: Request,
    @Param('teamId') teamId: string,
    @Param('counsellorProfileId') counsellorProfileId: string,
  ) {
    const principal = (request as unknown as { user: AuthPrincipal }).user;
    return this.organisation.addTeamMember(
      principal,
      teamId,
      counsellorProfileId,
    );
  }

  @Post('counsellors')
  async createCounsellor(@Req() request: Request, @Body() body: unknown) {
    const parsed = staffCreateSchema.safeParse(body);
    if (!parsed.success) throw new BadRequestException(parsed.error.flatten());
    if (!parsed.data.phcId) throw new BadRequestException('phcId is required');
    const principal = (request as unknown as { user: AuthPrincipal }).user;
    return this.organisation.createCounsellor(principal, {
      username: parsed.data.username,
      name: parsed.data.name,
      designation: parsed.data.designation,
      phcId: parsed.data.phcId,
      sex: parsed.data.sex ? parsed.data.sex : undefined,
    });
  }

  @Patch('counsellors/:profileId')
  async updateCounsellor(
    @Req() request: Request,
    @Param('profileId') profileId: string,
    @Body() body: unknown,
  ) {
    const parsed = counsellorUpdateSchema.safeParse(body);
    if (!parsed.success) throw new BadRequestException(parsed.error.flatten());
    const principal = (request as unknown as { user: AuthPrincipal }).user;
    return this.organisation.updateCounsellor(
      principal,
      profileId,
      parsed.data,
    );
  }

  @Get('counsellors/:profileId/activity')
  async counsellorActivity(
    @Req() request: Request,
    @Param('profileId') profileId: string,
  ) {
    const principal = (request as unknown as { user: AuthPrincipal }).user;
    return this.organisation.counsellorActivity(principal, profileId);
  }

  @Post('couples/:coupleId/assignment')
  async assignCouple(
    @Req() request: Request,
    @Param('coupleId') coupleId: string,
    @Body() body: unknown,
  ) {
    const parsed = assignmentSchema.safeParse(body);
    if (!parsed.success) throw new BadRequestException(parsed.error.flatten());
    const principal = (request as unknown as { user: AuthPrincipal }).user;
    return this.organisation.assignCouple(
      principal,
      coupleId,
      parsed.data.counsellorId,
      parsed.data.reason,
    );
  }

  @Get('couples/search')
  async searchCouples(@Req() request: Request, @Query('q') query: string) {
    const parsed = coupleSearchSchema.safeParse(query);
    if (!parsed.success) throw new BadRequestException(parsed.error.flatten());
    const principal = (request as unknown as { user: AuthPrincipal }).user;
    return this.organisation.searchCouples(principal, parsed.data);
  }

  @Get('couples/:coupleId/assignment/history')
  async assignmentHistory(
    @Req() request: Request,
    @Param('coupleId') coupleId: string,
  ) {
    const principal = (request as unknown as { user: AuthPrincipal }).user;
    return this.organisation.assignmentHistory(principal, coupleId);
  }
}
