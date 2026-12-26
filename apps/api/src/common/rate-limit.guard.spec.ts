import { ExecutionContext, HttpException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { RateLimitGuard } from './rate-limit.guard';

describe('RateLimitGuard', () => {
  it('uses the configured request limit for the same client IP', () => {
    const guard = new RateLimitGuard({
      get: jest.fn().mockReturnValue(2),
    } as unknown as ConfigService);
    const context = {
      switchToHttp: () => ({
        getRequest: () => ({ ip: 'test-client' }),
      }),
    } as unknown as ExecutionContext;

    expect(guard.canActivate(context)).toBe(true);
    expect(guard.canActivate(context)).toBe(true);
    let exception: unknown;
    try {
      guard.canActivate(context);
    } catch (error) {
      exception = error;
    }
    expect(exception).toBeInstanceOf(HttpException);
    expect(exception).toMatchObject({ status: 429 });
  });
});
