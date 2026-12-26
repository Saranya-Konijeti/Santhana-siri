import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import * as argon2 from 'argon2';
import { createHash, randomBytes } from 'node:crypto';
import { PrismaService } from '../prisma/prisma.service';
import type { AuthPrincipal } from './auth.types';

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly jwt: JwtService,
    private readonly config: ConfigService,
  ) {}

  /** Hashes refresh tokens so database reuse remains detectable without storing bearer secrets. */
  private hashToken(token: string): string {
    return createHash('sha256').update(token).digest('hex');
  }

  private async issueRefreshSession(
    principal: AuthPrincipal,
    familyId?: string,
  ): Promise<{ refreshToken: string; familyId: string }> {
    const refreshFamilyId = familyId ?? randomBytes(16).toString('hex');
    const refreshToken = randomBytes(48).toString('base64url');
    await this.prisma.refreshSession.create({
      data: {
        userId: principal.sub,
        tokenHash: this.hashToken(refreshToken),
        familyId: refreshFamilyId,
        expiresAt: new Date(
          Date.now() +
            (this.config.get<number>('JWT_REFRESH_TTL_SECONDS') ?? 604800) *
              1000,
        ),
      },
    });
    return { refreshToken, familyId: refreshFamilyId };
  }

  private issueAccessToken(principal: AuthPrincipal): string {
    return this.jwt.sign(principal, {
      secret:
        this.config.get<string>('JWT_SECRET') ??
        'development-only-secret-change-me',
      expiresIn: 900,
    });
  }

  /** Verifies Argon2id credentials and creates a new refresh-token family. */
  async login(
    username: string,
    password: string,
  ): Promise<{
    accessToken: string;
    refreshToken: string;
    principal: AuthPrincipal;
  }> {
    const user = await this.prisma.user.findUnique({ where: { username } });
    if (!user) throw new UnauthorizedException('Invalid credentials');
    if (!user.active) throw new UnauthorizedException('Account deactivated');
    if (user.lockedUntil && user.lockedUntil > new Date())
      throw new ForbiddenException('Account temporarily locked');

    const valid = await argon2.verify(user.passwordHash, password);
    if (!valid) {
      const failedLoginCount = user.failedLoginCount + 1;
      await this.prisma.user.update({
        where: { id: user.id },
        data: {
          failedLoginCount,
          lockedUntil:
            failedLoginCount >= 5
              ? new Date(Date.now() + 15 * 60 * 1000)
              : null,
        },
      });
      throw new UnauthorizedException('Invalid credentials');
    }

    await this.prisma.user.update({
      where: { id: user.id },
      data: { failedLoginCount: 0, lockedUntil: null, lastLoginAt: new Date() },
    });
    const principal: AuthPrincipal = {
      sub: user.id,
      role: user.role,
      username: user.username,
      personId: user.personId,
      forcePasswordChange: user.forcePasswordChange,
    };
    const refresh = await this.issueRefreshSession(principal);
    return {
      accessToken: this.issueAccessToken(principal),
      refreshToken: refresh.refreshToken,
      principal,
    };
  }

  /** Rotates a refresh token; reuse revokes every session in the same family. */
  async refresh(refreshToken: string): Promise<{
    accessToken: string;
    refreshToken: string;
    principal: AuthPrincipal;
  }> {
    const tokenHash = this.hashToken(refreshToken);
    const session = await this.prisma.refreshSession.findUnique({
      where: { tokenHash },
    });
    if (!session) throw new UnauthorizedException('Invalid refresh token');
    if (session.revokedAt) {
      await this.prisma.refreshSession.updateMany({
        where: { familyId: session.familyId, revokedAt: null },
        data: { revokedAt: new Date() },
      });
      throw new UnauthorizedException('Refresh token reuse detected');
    }
    if (session.expiresAt <= new Date())
      throw new UnauthorizedException('Refresh token expired');

    const user = await this.prisma.user.findUnique({
      where: { id: session.userId },
    });
    if (!user?.active) throw new UnauthorizedException('Account unavailable');

    await this.prisma.refreshSession.update({
      where: { id: session.id },
      data: { revokedAt: new Date() },
    });
    const principal: AuthPrincipal = {
      sub: user.id,
      role: user.role,
      username: user.username,
      personId: user.personId,
      forcePasswordChange: user.forcePasswordChange,
    };
    const refresh = await this.issueRefreshSession(principal, session.familyId);
    return {
      accessToken: this.issueAccessToken(principal),
      refreshToken: refresh.refreshToken,
      principal,
    };
  }

  async logout(refreshToken?: string): Promise<void> {
    if (!refreshToken) return;
    const session = await this.prisma.refreshSession.findUnique({
      where: { tokenHash: this.hashToken(refreshToken) },
    });
    if (!session) return;
    await this.prisma.refreshSession.updateMany({
      where: { familyId: session.familyId, revokedAt: null },
      data: { revokedAt: new Date() },
    });
  }

  async changePassword(
    userId: string,
    currentPassword: string,
    newPassword: string,
  ): Promise<void> {
    const user = await this.prisma.user.findUnique({ where: { id: userId } });
    if (!user?.active) throw new UnauthorizedException('Account unavailable');
    if (!(await argon2.verify(user.passwordHash, currentPassword))) {
      throw new BadRequestException('Current password is incorrect');
    }
    await this.prisma.user.update({
      where: { id: userId },
      data: {
        passwordHash: await argon2.hash(newPassword),
        forcePasswordChange: false,
      },
    });
  }

  async deactivate(userId: string): Promise<void> {
    await this.prisma.$transaction([
      this.prisma.user.update({
        where: { id: userId },
        data: { active: false },
      }),
      this.prisma.refreshSession.updateMany({
        where: { userId, revokedAt: null },
        data: { revokedAt: new Date() },
      }),
    ]);
  }

  async activate(userId: string): Promise<void> {
    await this.prisma.user.update({
      where: { id: userId },
      data: { active: true, failedLoginCount: 0, lockedUntil: null },
    });
  }

  async createAssistedReset(username: string): Promise<{ resetToken: string }> {
    const user = await this.prisma.user.findUnique({ where: { username } });
    if (!user) return { resetToken: randomBytes(32).toString('base64url') };
    const resetToken = randomBytes(32).toString('base64url');
    await this.prisma.activationToken.create({
      data: {
        userId: user.id,
        tokenHash: this.hashToken(resetToken),
        expiresAt: new Date(Date.now() + 60 * 60 * 1000),
      },
    });
    await this.prisma.user.update({
      where: { id: user.id },
      data: { forcePasswordChange: true },
    });
    return { resetToken };
  }

  async completeReset(resetToken: string, newPassword: string): Promise<void> {
    const token = await this.prisma.activationToken.findUnique({
      where: { tokenHash: this.hashToken(resetToken) },
    });
    if (!token || token.usedAt || token.expiresAt <= new Date())
      throw new BadRequestException('Reset token is invalid or expired');
    await this.prisma.$transaction([
      this.prisma.user.update({
        where: { id: token.userId },
        data: {
          passwordHash: await argon2.hash(newPassword),
          forcePasswordChange: false,
          failedLoginCount: 0,
          lockedUntil: null,
        },
      }),
      this.prisma.activationToken.update({
        where: { id: token.id },
        data: { usedAt: new Date() },
      }),
      this.prisma.refreshSession.updateMany({
        where: { userId: token.userId, revokedAt: null },
        data: { revokedAt: new Date() },
      }),
    ]);
  }
}
