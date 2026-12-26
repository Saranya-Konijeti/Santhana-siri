import {
  BadRequestException,
  Body,
  Controller,
  Get,
  Param,
  Post,
  Req,
  Res,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import type { Request, Response } from 'express';
import { randomBytes } from 'node:crypto';
import { Role } from '@prisma/client';
import {
  loginSchema,
  passwordChangeSchema,
  refreshSchema,
} from '@santhana/validation';
import { AuthService } from './auth.service';
import type { AuthPrincipal } from './auth.types';
import { JwtAuthGuard } from './jwt-auth.guard';
import { Roles } from './roles.decorator';
import { RolesGuard } from './roles.guard';
import { RecordAccessService } from './record-access.service';
import { AuditService } from '../audit/audit.service';

@ApiTags('auth')
@Controller('auth')
export class AuthController {
  constructor(
    private readonly auth: AuthService,
    private readonly recordAccess: RecordAccessService,
    private readonly audit: AuditService,
  ) {}

  @Post('login')
  @ApiOperation({ summary: 'Authenticate and start a refresh-token session' })
  async login(
    @Body() body: unknown,
    @Res({ passthrough: true }) response: Response,
  ) {
    const parsed = loginSchema.safeParse(body);
    if (!parsed.success) throw new BadRequestException(parsed.error.flatten());
    const result = await this.auth.login(
      parsed.data.username,
      parsed.data.password,
    );
    const csrfToken = randomBytes(24).toString('base64url');
    response.cookie('refreshToken', result.refreshToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      path: '/auth',
      maxAge: 7 * 24 * 60 * 60 * 1000,
    });
    response.cookie('csrfToken', csrfToken, {
      httpOnly: false,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      path: '/',
    });
    await this.audit.append({
      actorUserId: result.principal.sub,
      action: 'LOGIN',
      entityType: 'AUTH',
    });
    return {
      accessToken: result.accessToken,
      csrfToken,
      forcePasswordChange: result.principal.forcePasswordChange,
    };
  }

  @Post('mobile/login')
  @ApiOperation({ summary: 'Authenticate a native mobile session' })
  async mobileLogin(@Body() body: unknown) {
    const parsed = loginSchema.safeParse(body);
    if (!parsed.success) throw new BadRequestException(parsed.error.flatten());
    const result = await this.auth.login(
      parsed.data.username,
      parsed.data.password,
    );
    await this.audit.append({
      actorUserId: result.principal.sub,
      action: 'LOGIN',
      entityType: 'AUTH',
    });
    return {
      accessToken: result.accessToken,
      refreshToken: result.refreshToken,
      forcePasswordChange: result.principal.forcePasswordChange,
    };
  }

  @ApiOperation({ summary: 'Rotate a native mobile refresh session' })
  @Post('mobile/refresh')
  async mobileRefresh(@Body() body: unknown) {
    const parsed = refreshSchema.safeParse(body);
    if (!parsed.success || !parsed.data.refreshToken) {
      throw new BadRequestException('A mobile refresh token is required.');
    }
    const result = await this.auth.refresh(parsed.data.refreshToken);
    return {
      accessToken: result.accessToken,
      refreshToken: result.refreshToken,
      forcePasswordChange: result.principal.forcePasswordChange,
    };
  }

  @ApiOperation({ summary: 'Revoke a native mobile refresh session' })
  @Post('mobile/logout')
  async mobileLogout(@Body() body: unknown) {
    const parsed = refreshSchema.safeParse(body);
    if (!parsed.success || !parsed.data.refreshToken) {
      throw new BadRequestException('A mobile refresh token is required.');
    }
    await this.auth.logout(parsed.data.refreshToken);
    return { loggedOut: true };
  }

  @Post('refresh')
  async refresh(
    @Body() body: unknown,
    @Req() request: Request,
    @Res({ passthrough: true }) response: Response,
  ) {
    const parsed = refreshSchema.safeParse(body);
    if (!parsed.success) throw new BadRequestException(parsed.error.flatten());
    const cookies = (request as unknown as { cookies?: Record<string, string> })
      .cookies;
    const refreshToken = parsed.data.refreshToken ?? cookies?.refreshToken;
    if (!refreshToken)
      throw new BadRequestException('Refresh token is required');
    const result = await this.auth.refresh(refreshToken);
    const csrfToken = randomBytes(24).toString('base64url');
    response.cookie('refreshToken', result.refreshToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      path: '/auth',
      maxAge: 7 * 24 * 60 * 60 * 1000,
    });
    response.cookie('csrfToken', csrfToken, {
      httpOnly: false,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      path: '/',
    });
    return {
      accessToken: result.accessToken,
      csrfToken,
      forcePasswordChange: result.principal.forcePasswordChange,
    };
  }

  @Post('logout')
  async logout(
    @Req() request: Request,
    @Res({ passthrough: true }) response: Response,
  ) {
    const cookies = (request as unknown as { cookies?: Record<string, string> })
      .cookies;
    await this.auth.logout(cookies?.refreshToken);
    response.clearCookie('refreshToken', { path: '/auth' });
    response.clearCookie('csrfToken', { path: '/' });
    return { loggedOut: true };
  }

  @Get('me')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  me(@Req() request: Request) {
    const principal = (request as Request & { user: AuthPrincipal }).user;
    return principal;
  }

  @Post('password/change')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  async changePassword(@Req() request: Request, @Body() body: unknown) {
    const parsed = passwordChangeSchema.safeParse(body);
    if (!parsed.success) throw new BadRequestException(parsed.error.flatten());
    const principal = (request as Request & { user: AuthPrincipal }).user;
    await this.auth.changePassword(
      principal.sub,
      parsed.data.currentPassword,
      parsed.data.newPassword,
    );
    await this.audit.append({
      actorUserId: principal.sub,
      action: 'PASSWORD_CHANGED',
      entityType: 'AUTH',
    });
    return { changed: true };
  }

  @Post('admin/reset/request')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.ADMIN)
  @ApiBearerAuth()
  async requestReset(@Body('username') username: string) {
    return this.auth.createAssistedReset(username);
  }

  @Post('reset/complete')
  async completeReset(
    @Body() body: { resetToken?: string; newPassword?: string },
  ) {
    if (!body.resetToken || !body.newPassword || body.newPassword.length < 12) {
      throw new BadRequestException(
        'Reset token and a password of at least 12 characters are required',
      );
    }
    await this.auth.completeReset(body.resetToken, body.newPassword);
    return { reset: true };
  }

  @Post('admin/users/:userId/activate')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.ADMIN)
  @ApiBearerAuth()
  async activate(@Param('userId') userId: string, @Req() request: Request) {
    await this.auth.activate(userId);
    const principal = (request as Request & { user: AuthPrincipal }).user;
    await this.audit.append({
      actorUserId: principal.sub,
      action: 'ACTIVATE_USER',
      entityType: 'USER',
      entityId: userId,
    });
    return { active: true };
  }

  @Post('admin/users/:userId/deactivate')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.ADMIN)
  @ApiBearerAuth()
  async deactivate(@Param('userId') userId: string, @Req() request: Request) {
    await this.auth.deactivate(userId);
    const principal = (request as Request & { user: AuthPrincipal }).user;
    await this.audit.append({
      actorUserId: principal.sub,
      action: 'DEACTIVATE_USER',
      entityType: 'USER',
      entityId: userId,
    });
    return { active: false };
  }

  @Get('couples/:coupleId/access')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  async checkCoupleAccess(
    @Param('coupleId') coupleId: string,
    @Req() request: Request,
  ) {
    const principal = (request as Request & { user: AuthPrincipal }).user;
    await this.recordAccess.requireCoupleAccess(principal, coupleId);
    await this.audit.append({
      actorUserId: principal.sub,
      coupleId,
      action: 'COUPLE_ACCESS_CHECK',
      entityType: 'COUPLE',
      entityId: coupleId,
    });
    return { allowed: true };
  }
}
