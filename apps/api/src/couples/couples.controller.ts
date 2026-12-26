import {
  BadRequestException,
  Body,
  Controller,
  Get,
  Param,
  Post,
  Req,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import type { Request } from 'express';
import {
  coupleRegistrationSchema,
  registrationDuplicateCheckSchema,
} from '@santhana/validation';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import type { AuthPrincipal } from '../auth/auth.types';
import { CouplesService } from './couples.service';

@ApiTags('couples')
@Controller('couples')
@UseGuards(JwtAuthGuard)
@ApiBearerAuth()
export class CouplesController {
  constructor(private readonly couples: CouplesService) {}

  @Post('registration/duplicate-check')
  @ApiOperation({
    summary: 'Check possible registration duplicates without returning records',
  })
  async checkDuplicates(@Req() request: Request, @Body() body: unknown) {
    const parsed = registrationDuplicateCheckSchema.safeParse(body);
    if (!parsed.success) throw new BadRequestException(parsed.error.flatten());
    const principal = (request as unknown as { user: AuthPrincipal }).user;
    return this.couples.checkDuplicates(principal, parsed.data);
  }

  @Post('registration')
  @ApiOperation({
    summary: 'Register a couple and create individual accounts atomically',
  })
  async register(@Req() request: Request, @Body() body: unknown) {
    const parsed = coupleRegistrationSchema.safeParse(body);
    if (!parsed.success) throw new BadRequestException(parsed.error.flatten());
    const principal = (request as unknown as { user: AuthPrincipal }).user;
    return this.couples.register(principal, parsed.data);
  }

  @Get('mine')
  async listMyCouples(@Req() request: Request) {
    const principal = (request as unknown as { user: AuthPrincipal }).user;
    return this.couples.listMyCouples(principal);
  }

  @Get(':coupleId')
  async getCoupleOverview(
    @Req() request: Request,
    @Param('coupleId') coupleId: string,
  ) {
    const principal = (request as unknown as { user: AuthPrincipal }).user;
    return this.couples.getCoupleOverview(principal, coupleId);
  }
}
