import { Controller, Get, Req, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import type { Request } from 'express';
import type { AuthPrincipal } from '../auth/auth.types';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { ClinicalWorkflowService } from './clinical-workflow.service';

@ApiTags('case-sheet-clinical')
@Controller('case-sheet')
@UseGuards(JwtAuthGuard)
@ApiBearerAuth()
export class DoctorReviewQueueController {
  constructor(private readonly workflow: ClinicalWorkflowService) {}

  @Get('review-queue')
  getReviewQueue(@Req() request: Request) {
    return this.workflow.getDoctorReviewQueue(
      (request as unknown as { user: AuthPrincipal }).user,
    );
  }
}
