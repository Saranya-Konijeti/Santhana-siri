import {
  BadRequestException,
  Body,
  Controller,
  Get,
  Param,
  Post,
  Put,
  Query,
  Req,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import type { Request } from 'express';
import {
  caseSheetClinicalSaveSchema,
  doctorReviewSchema,
  investigationReviewSchema,
} from '@santhana/validation';
import type { AuthPrincipal } from '../auth/auth.types';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { ClinicalWorkflowService } from './clinical-workflow.service';

@ApiTags('case-sheet-clinical')
@Controller('couples/:coupleId/case-sheet')
@UseGuards(JwtAuthGuard)
@ApiBearerAuth()
export class ClinicalWorkflowController {
  constructor(private readonly workflow: ClinicalWorkflowService) {}

  @Get('clinical')
  getClinical(@Req() request: Request, @Param('coupleId') coupleId: string) {
    return this.workflow.getClinical(
      (request as unknown as { user: AuthPrincipal }).user,
      coupleId,
    );
  }

  @Get('catalogue')
  getCatalogue(
    @Req() request: Request,
    @Param('coupleId') coupleId: string,
    @Query('partnerSex') partnerSex?: string,
  ) {
    const principal = (request as unknown as { user: AuthPrincipal }).user;
    return this.workflow.getCatalogue(principal, coupleId, partnerSex);
  }

  @Put('clinical')
  saveClinical(
    @Req() request: Request,
    @Param('coupleId') coupleId: string,
    @Body() body: unknown,
  ) {
    const parsed = caseSheetClinicalSaveSchema.safeParse(body);
    if (!parsed.success) {
      throw new BadRequestException(parsed.error.flatten());
    }
    return this.workflow.saveClinical(
      (request as unknown as { user: AuthPrincipal }).user,
      coupleId,
      parsed.data,
    );
  }

  @Put('investigations/review')
  reviewInvestigation(
    @Req() request: Request,
    @Param('coupleId') coupleId: string,
    @Body() body: unknown,
  ) {
    const parsed = investigationReviewSchema.safeParse(body);
    if (!parsed.success) {
      throw new BadRequestException(parsed.error.flatten());
    }
    return this.workflow.reviewInvestigation(
      (request as unknown as { user: AuthPrincipal }).user,
      coupleId,
      parsed.data,
    );
  }

  @Post('review')
  addDoctorReview(
    @Req() request: Request,
    @Param('coupleId') coupleId: string,
    @Body() body: unknown,
  ) {
    const parsed = doctorReviewSchema.safeParse(body);
    if (!parsed.success) {
      throw new BadRequestException(parsed.error.flatten());
    }
    return this.workflow.addDoctorReview(
      (request as unknown as { user: AuthPrincipal }).user,
      coupleId,
      parsed.data,
    );
  }

  @Post('sign-off')
  signOff(
    @Req() request: Request,
    @Param('coupleId') coupleId: string,
    @Body() body: unknown,
  ) {
    const parsed = caseSheetClinicalSaveSchema.safeParse(body);
    if (!parsed.success) {
      throw new BadRequestException(parsed.error.flatten());
    }
    return this.workflow.signOff(
      (request as unknown as { user: AuthPrincipal }).user,
      coupleId,
      parsed.data,
    );
  }

  @Post('close-review')
  closeReview(
    @Req() request: Request,
    @Param('coupleId') coupleId: string,
  ) {
    return this.workflow.closeReview(
      (request as unknown as { user: AuthPrincipal }).user,
      coupleId,
    );
  }
}
