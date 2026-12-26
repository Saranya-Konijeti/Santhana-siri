import * as argon2 from 'argon2';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { Role } from '@prisma/client';
import { AuthService } from './auth.service';

describe('AuthService', () => {
  const hash = async () =>
    argon2.hash('ValidPassword123!', { type: argon2.argon2id });

  function createPrisma(user: Record<string, unknown>) {
    return {
      user: {
        findUnique: jest.fn().mockResolvedValue(user),
        update: jest.fn().mockResolvedValue(user),
      },
      refreshSession: {
        create: jest.fn().mockResolvedValue({}),
        findUnique: jest.fn(),
        update: jest.fn().mockResolvedValue({}),
        updateMany: jest.fn().mockResolvedValue({ count: 1 }),
      },
      activationToken: {
        create: jest.fn(),
        findUnique: jest.fn(),
        update: jest.fn(),
      },
      $transaction: jest.fn((values) => Promise.resolve(values)),
    };
  }

  it('accepts valid Argon2id credentials', async () => {
    const passwordHash = await hash();
    const prisma = createPrisma({
      id: 'user-1',
      username: 'synthetic.admin',
      role: Role.ADMIN,
      personId: null,
      passwordHash,
      active: true,
      lockedUntil: null,
      failedLoginCount: 0,
      forcePasswordChange: false,
    });
    const jwt = new JwtService();
    const config = new ConfigService({
      JWT_SECRET: 'a'.repeat(32),
      JWT_REFRESH_SECRET: 'b'.repeat(32),
      JWT_ACCESS_TTL: '15m',
      JWT_REFRESH_TTL_SECONDS: 604800,
    });
    const service = new AuthService(prisma as never, jwt, config);

    const result = await service.login('synthetic.admin', 'ValidPassword123!');
    expect(result.accessToken).toEqual(expect.any(String));
    expect(result.refreshToken).toEqual(expect.any(String));
  });

  it('rejects invalid credentials', async () => {
    const passwordHash = await hash();
    const prisma = createPrisma({
      id: 'user-1',
      username: 'synthetic.admin',
      role: Role.ADMIN,
      personId: null,
      passwordHash,
      active: true,
      lockedUntil: null,
      failedLoginCount: 0,
      forcePasswordChange: false,
    });
    const service = new AuthService(
      prisma as never,
      new JwtService(),
      new ConfigService({
        JWT_SECRET: 'a'.repeat(32),
        JWT_REFRESH_TTL_SECONDS: 604800,
      }),
    );

    await expect(
      service.login('synthetic.admin', 'WrongPassword123!'),
    ).rejects.toMatchObject({
      status: 401,
    });
  });

  it('rejects deactivated users', async () => {
    const prisma = createPrisma({
      id: 'user-1',
      username: 'synthetic.admin',
      role: Role.ADMIN,
      personId: null,
      passwordHash: await hash(),
      active: false,
      lockedUntil: null,
      failedLoginCount: 0,
      forcePasswordChange: false,
    });
    const service = new AuthService(
      prisma as never,
      new JwtService(),
      new ConfigService({
        JWT_SECRET: 'a'.repeat(32),
        JWT_REFRESH_TTL_SECONDS: 604800,
      }),
    );
    await expect(
      service.login('synthetic.admin', 'ValidPassword123!'),
    ).rejects.toMatchObject({
      status: 401,
    });
  });

  it('rejects reused refresh tokens and revokes the whole family', async () => {
    const prisma = createPrisma({
      id: 'user-1',
      username: 'synthetic.admin',
      role: Role.ADMIN,
      personId: null,
      active: true,
      forcePasswordChange: false,
    });
    prisma.refreshSession.findUnique.mockResolvedValue({
      id: 'session-1',
      userId: 'user-1',
      familyId: 'family-1',
      revokedAt: new Date(),
      expiresAt: new Date(Date.now() + 60000),
    });
    const service = new AuthService(
      prisma as never,
      new JwtService(),
      new ConfigService({
        JWT_SECRET: 'a'.repeat(32),
        JWT_REFRESH_TTL_SECONDS: 604800,
      }),
    );
    await expect(
      service.refresh('reused-refresh-token-which-is-long-enough'),
    ).rejects.toMatchObject({
      status: 401,
    });
    const calls = prisma.refreshSession.updateMany.mock
      .calls as unknown as Array<[{ where: { familyId: string } }]>;
    expect(calls[0][0].where.familyId).toBe('family-1');
  });

  it('rejects expired refresh tokens', async () => {
    const prisma = createPrisma({
      id: 'user-1',
      username: 'synthetic.admin',
      role: Role.ADMIN,
      personId: null,
      active: true,
      forcePasswordChange: false,
    });
    prisma.refreshSession.findUnique.mockResolvedValue({
      id: 'session-1',
      userId: 'user-1',
      familyId: 'family-1',
      revokedAt: null,
      expiresAt: new Date(Date.now() - 1000),
    });
    const service = new AuthService(
      prisma as never,
      new JwtService(),
      new ConfigService({
        JWT_SECRET: 'a'.repeat(32),
        JWT_REFRESH_TTL_SECONDS: 604800,
      }),
    );
    await expect(
      service.refresh('expired-refresh-token-which-is-long-enough'),
    ).rejects.toMatchObject({
      status: 401,
    });
  });

  it('rejects an expired access token', () => {
    const jwt = new JwtService({ secret: 'a'.repeat(32) });
    const accessToken = jwt.sign({ sub: 'user-1' }, { expiresIn: -1 });
    let verificationFailed = false;
    try {
      jwt.verify(accessToken);
    } catch {
      verificationFailed = true;
    }
    expect(verificationFailed).toBe(true);
  });
});
