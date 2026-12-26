import { Injectable, ServiceUnavailableException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PrismaService } from '../prisma/prisma.service';
import { createHmac, randomBytes, timingSafeEqual } from 'node:crypto';
import type { Request, Response } from 'express';
import { VISITOR_PAGE_HASH } from './analytics.constants';

const COOKIE_NAME = 'sl_analytics';
const COOKIE_MAX_AGE = 730 * 24 * 60 * 60 * 1000;

@Injectable()
export class VisitorAnalyticsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly config: ConfigService,
  ) {}

  async recordHomePageView(
    request: Request,
    response: Response,
  ): Promise<void> {
    const secret = this.config.get<string>('JWT_REFRESH_SECRET');
    if (!secret || secret.length < 32) {
      throw new ServiceUnavailableException(
        'Visitor analytics signing key is not configured',
      );
    }
    const today = new Date();
    today.setUTCHours(0, 0, 0, 0);
    const day = today.toISOString().slice(0, 10);
    const existing = this.readCookie(request, secret);
    const visitorId =
      existing?.visitorId ?? randomBytes(18).toString('base64url');
    const uniqueVisitor = existing?.countedDay === day ? 0 : 1;
    const signature = createHmac('sha256', secret)
      .update(`${visitorId}.${day}`)
      .digest('base64url');

    await this.prisma.visitorAnalytics.upsert({
      where: {
        day_pagePathHash: { day: today, pagePathHash: VISITOR_PAGE_HASH },
      },
      create: {
        day: today,
        pagePathHash: VISITOR_PAGE_HASH,
        visitCount: 1,
        uniqueVisitorCount: uniqueVisitor,
      },
      update: {
        visitCount: { increment: 1 },
        uniqueVisitorCount: { increment: uniqueVisitor },
      },
    });
    response.cookie(COOKIE_NAME, `${visitorId}.${day}.${signature}`, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      path: '/analytics/visitor',
      maxAge: COOKIE_MAX_AGE,
    });
  }

  private readCookie(request: Request, secret: string) {
    const cookies: unknown = request.cookies;
    if (typeof cookies !== 'object' || cookies === null) return null;
    const cookie: unknown = Object.getOwnPropertyDescriptor(
      cookies,
      COOKIE_NAME,
    )?.value;
    if (typeof cookie !== 'string') return null;
    const [visitorId, countedDay, signature, ...extra] = cookie.split('.');
    if (
      extra.length ||
      !/^[A-Za-z0-9_-]{20,32}$/.test(visitorId ?? '') ||
      !/^\d{4}-\d{2}-\d{2}$/.test(countedDay ?? '') ||
      !signature
    ) {
      return null;
    }
    const expected = createHmac('sha256', secret)
      .update(`${visitorId}.${countedDay}`)
      .digest();
    const received = Buffer.from(signature, 'base64url');
    if (
      received.length !== expected.length ||
      !timingSafeEqual(received, expected)
    ) {
      return null;
    }
    return { visitorId, countedDay };
  }
}
