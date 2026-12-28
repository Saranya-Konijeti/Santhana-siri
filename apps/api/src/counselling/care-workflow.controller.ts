import {
  BadRequestException,
  Body,
  Controller,
  Get,
  Param,
  Post,
  Put,
  Req,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import type { Request } from 'express';
import {
  appointmentCreateSchema,
  appointmentStatusSchema,
  counsellingSessionSchema,
  counsellingSessionStatusSchema,
  followUpVisitSchema,
  followUpReviewSchema,
  referralCreateSchema,
  referralStatusUpdateSchema,
} from '@santhana/validation';
import type { AuthPrincipal } from '../auth/auth.types';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { CareWorkflowService } from './care-workflow.service';

function principalFrom(request: Request): AuthPrincipal {
  return (request as unknown as { user: AuthPrincipal }).user;
}

function parseBody<T>(
  schema: {
    safeParse: (
      value: unknown,
    ) =>
      | { success: true; data: T }
      | { success: false; error: { flatten: () => unknown } };
  },
  body: unknown,
): T {
  const parsed = schema.safeParse(body);
  if (!parsed.success) throw new BadRequestException(parsed.error.flatten());
  return parsed.data;
}

@ApiTags('counselling-referral-follow-up')
@Controller('couples/:coupleId/care')
@UseGuards(JwtAuthGuard)
@ApiBearerAuth()
export class CareWorkflowController {
  constructor(private readonly care: CareWorkflowService) {}

  @Get()
  getWorkflow(@Req() request: Request, @Param('coupleId') coupleId: string) {
    return this.care.getWorkflow(principalFrom(request), coupleId);
  }

  @Post('sessions')
  createSession(
    @Req() request: Request,
    @Param('coupleId') coupleId: string,
    @Body() body: unknown,
  ) {
    const data = parseBody(counsellingSessionSchema, body);
    return this.care.createSession(principalFrom(request), coupleId, data);
  }

  @Put('sessions/:sessionId/status')
  updateSessionStatus(
    @Req() request: Request,
    @Param('coupleId') coupleId: string,
    @Param('sessionId') sessionId: string,
    @Body() body: unknown,
  ) {
    const data = parseBody(counsellingSessionStatusSchema, body);
    return this.care.updateSessionStatus(
      principalFrom(request),
      coupleId,
      sessionId,
      data,
    );
  }

  @Post('appointments')
  createAppointment(
    @Req() request: Request,
    @Param('coupleId') coupleId: string,
    @Body() body: unknown,
  ) {
    const data = parseBody(appointmentCreateSchema, body);
    return this.care.createAppointment(principalFrom(request), coupleId, data);
  }

  @Put('appointments/:appointmentId/status')
  updateAppointmentStatus(
    @Req() request: Request,
    @Param('coupleId') coupleId: string,
    @Param('appointmentId') appointmentId: string,
    @Body() body: unknown,
  ) {
    const data = parseBody(appointmentStatusSchema, body);
    return this.care.updateAppointmentStatus(
      principalFrom(request),
      coupleId,
      appointmentId,
      data,
    );
  }

  @Post('referrals')
  createReferral(
    @Req() request: Request,
    @Param('coupleId') coupleId: string,
    @Body() body: unknown,
  ) {
    const data = parseBody(referralCreateSchema, body);
    return this.care.createReferral(principalFrom(request), coupleId, data);
  }

  @Put('referrals/:referralId/status')
  updateReferralStatus(
    @Req() request: Request,
    @Param('coupleId') coupleId: string,
    @Param('referralId') referralId: string,
    @Body() body: unknown,
  ) {
    const data = parseBody(referralStatusUpdateSchema, body);
    return this.care.updateReferralStatus(
      principalFrom(request),
      coupleId,
      referralId,
      data,
    );
  }

  @Get('referrals/:referralId/slip')
  getReferralSlip(
    @Req() request: Request,
    @Param('coupleId') coupleId: string,
    @Param('referralId') referralId: string,
  ) {
    return this.care.getReferralSlip(
      principalFrom(request),
      coupleId,
      referralId,
    );
  }

  @Post('follow-up-visits')
  createFollowUpVisit(
    @Req() request: Request,
    @Param('coupleId') coupleId: string,
    @Body() body: unknown,
  ) {
    const data = parseBody(followUpVisitSchema, body);
    return this.care.createFollowUpVisit(
      principalFrom(request),
      coupleId,
      data,
    );
  }

  @Post('follow-ups')
  createFollowUp(
    @Req() request: Request,
    @Param('coupleId') coupleId: string,
    @Body() body: unknown,
  ) {
    return this.care.createFollowUp(principalFrom(request), coupleId, body);
  }

  @Put('follow-ups/:followUpId')
  updateFollowUp(
    @Req() request: Request,
    @Param('coupleId') coupleId: string,
    @Param('followUpId') followUpId: string,
    @Body() body: unknown,
  ) {
    return this.care.updateFollowUp(
      principalFrom(request),
      coupleId,
      followUpId,
      body,
    );
  }

  @Put('follow-ups/:followUpId/cancel')
  cancelFollowUp(
    @Req() request: Request,
    @Param('coupleId') coupleId: string,
    @Param('followUpId') followUpId: string,
  ) {
    return this.care.cancelFollowUp(
      principalFrom(request),
      coupleId,
      followUpId,
    );
  }

  @Put('follow-up-visits/:visitId/review')
  reviewFollowUpVisit(
    @Req() request: Request,
    @Param('coupleId') coupleId: string,
    @Param('visitId') visitId: string,
    @Body() body: unknown,
  ) {
    const data = parseBody(followUpReviewSchema, body);
    return this.care.reviewFollowUpVisit(
      principalFrom(request),
      coupleId,
      visitId,
      data,
    );
  }

  @Get('overdue-follow-ups')
  getOverdueFollowUps(
    @Req() request: Request,
    @Param('coupleId') coupleId: string,
  ) {
    return this.care.getOverdueFollowUps(principalFrom(request), coupleId);
  }
}

@ApiTags('care-notifications')
@Controller('care/notifications')
@UseGuards(JwtAuthGuard)
@ApiBearerAuth()
export class CareNotificationsController {
  constructor(private readonly care: CareWorkflowService) {}

  @Get()
  getNotifications(@Req() request: Request) {
    return this.care.getNotifications(principalFrom(request));
  }

  @Put(':notificationId/read')
  markRead(
    @Req() request: Request,
    @Param('notificationId') notificationId: string,
  ) {
    return this.care.markNotificationRead(
      principalFrom(request),
      notificationId,
    );
  }
}
