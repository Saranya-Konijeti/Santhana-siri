import type { ConfigService } from '@nestjs/config';
import type { Prisma } from '@prisma/client';
import type { Request, Response } from 'express';
import { VisitorAnalyticsService } from './visitor-analytics.service';

describe('VisitorAnalyticsService', () => {
  it('stores only daily aggregates and counts a browser once per day', async () => {
    const upsertArguments: Prisma.VisitorAnalyticsUpsertArgs[] = [];
    const upsert = jest.fn((args: Prisma.VisitorAnalyticsUpsertArgs) => {
      upsertArguments.push(args);
      return Promise.resolve();
    });
    const cookieCalls: {
      name: string;
      value: string;
      options: { httpOnly: boolean; sameSite: string };
    }[] = [];
    const cookie = jest.fn(
      (
        name: string,
        value: string,
        options: { httpOnly: boolean; sameSite: string },
      ) => {
        cookieCalls.push({ name, value, options });
      },
    );
    const service = new VisitorAnalyticsService(
      { visitorAnalytics: { upsert } } as never,
      {
        get: jest.fn().mockReturnValue('a'.repeat(40)),
      } as unknown as ConfigService,
    );
    const request = {
      cookies: {},
      ip: '203.0.113.9',
      headers: { 'user-agent': 'private browser detail' },
    } as Request;
    const response = { cookie } as unknown as Response;

    await service.recordHomePageView(request, response);
    const issuedCookie = cookieCalls[0].value;
    await service.recordHomePageView(
      {
        ...request,
        cookies: { sl_analytics: issuedCookie },
      } as unknown as Request,
      response,
    );

    expect(upsertArguments[0].create).toMatchObject({
      visitCount: 1,
      uniqueVisitorCount: 1,
    });
    expect(upsertArguments[1].update).toEqual({
      visitCount: { increment: 1 },
      uniqueVisitorCount: { increment: 0 },
    });
    expect(JSON.stringify(upsertArguments)).not.toContain('203.0.113.9');
    expect(JSON.stringify(upsertArguments)).not.toContain(
      'private browser detail',
    );
    expect(JSON.stringify(upsertArguments)).not.toContain(issuedCookie);
    expect(cookieCalls[0].options).toMatchObject({
      httpOnly: true,
      sameSite: 'lax',
    });
  });

  it('does not issue a visitor cookie when aggregate persistence fails', async () => {
    const cookie = jest.fn();
    const service = new VisitorAnalyticsService(
      {
        visitorAnalytics: {
          upsert: jest
            .fn()
            .mockRejectedValue(new Error('Database unavailable')),
        },
      } as never,
      {
        get: jest.fn().mockReturnValue('a'.repeat(40)),
      } as unknown as ConfigService,
    );

    await expect(
      service.recordHomePageView(
        { cookies: {} } as Request,
        { cookie } as unknown as Response,
      ),
    ).rejects.toThrow('Database unavailable');
    expect(cookie).not.toHaveBeenCalled();
  });
});
