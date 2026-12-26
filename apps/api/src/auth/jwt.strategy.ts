import { Injectable, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';
import type { AuthPrincipal } from './auth.types';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
  constructor(
    config: ConfigService,
    private readonly prisma: PrismaService,
  ) {
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      ignoreExpiration: false,
      secretOrKey:
        config.get<string>('JWT_SECRET') ?? 'development-only-secret-change-me',
    });
  }

  async validate(payload: AuthPrincipal): Promise<AuthPrincipal> {
    if (!payload.sub || !payload.role) {
      throw new UnauthorizedException('Invalid access token');
    }
    const user = await this.prisma.user.findUnique({
      where: { id: payload.sub },
      select: { active: true, lockedUntil: true, forcePasswordChange: true },
    });
    if (!user?.active || (user.lockedUntil && user.lockedUntil > new Date())) {
      throw new UnauthorizedException('Account unavailable');
    }
    return { ...payload, forcePasswordChange: user.forcePasswordChange };
  }
}
