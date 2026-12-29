import {
  BadRequestException,
  Body,
  Controller,
  Get,
  Param,
  Put,
  Req,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import type { Request } from 'express';
import { caseSheetHistorySaveSchema } from '@santhana/validation';
import type { AuthPrincipal } from '../auth/auth.types';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { CaseSheetsService } from './case-sheets.service';

@ApiTags('case-sheets')
@Controller('couples/:coupleId/history')
@UseGuards(JwtAuthGuard)
@ApiBearerAuth()
export class CaseSheetsController {
  constructor(private readonly caseSheets: CaseSheetsService) {}

  @Get()
  async getHistory(
    @Req() request: Request,
    @Param('coupleId') coupleId: string,
  ) {
    const principal = (request as unknown as { user: AuthPrincipal }).user;
    return this.caseSheets.getHistory(principal, coupleId);
  }

  @Put()
  async saveHistory(
    @Req() request: Request,
    @Param('coupleId') coupleId: string,
    @Body() body: unknown,
  ) {
    const parsed = caseSheetHistorySaveSchema.safeParse(body);
    if (!parsed.success) {
      throw new BadRequestException(parsed.error.flatten());
    }
    const principal = (request as unknown as { user: AuthPrincipal }).user;
    return this.caseSheets.saveHistory(principal, coupleId, parsed.data);
  }

  @Put('complete')
  async completeHistory(
    @Req() request: Request,
    @Param('coupleId') coupleId: string,
  ) {
    const principal = (request as unknown as { user: AuthPrincipal }).user;
    return this.caseSheets.completeHistory(principal, coupleId);
  }
}
