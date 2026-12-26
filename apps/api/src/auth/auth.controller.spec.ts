import { BadRequestException } from '@nestjs/common';
import { AuthController } from './auth.controller';
import type { AuthPrincipal } from './auth.types';

describe('AuthController mobile sessions', () => {
  const principal: AuthPrincipal = {
    sub: 'synthetic-user',
    role: 'COUPLE',
    username: 'synthetic.partner',
    personId: 'SLP-SYNTHETIC',
    forcePasswordChange: true,
  };
  const result = {
    accessToken: 'synthetic-access-token',
    refreshToken: 'synthetic-refresh-token-with-enough-entropy',
    principal,
  };
  const auth = {
    login: jest.fn().mockResolvedValue(result),
    refresh: jest.fn().mockResolvedValue(result),
    logout: jest.fn().mockResolvedValue(undefined),
  };
  const audit = { append: jest.fn().mockResolvedValue(undefined) };

  beforeEach(() => {
    jest.clearAllMocks();
  });

  function controller() {
    return new AuthController(auth as never, {} as never, audit as never);
  }

  it('returns a native refresh token and audits mobile login', async () => {
    await expect(
      controller().mobileLogin({
        username: principal.username,
        password: 'synthetic-password',
      }),
    ).resolves.toEqual({
      accessToken: result.accessToken,
      refreshToken: result.refreshToken,
      forcePasswordChange: true,
    });
    expect(auth.login).toHaveBeenCalledWith(
      principal.username,
      'synthetic-password',
    );
    expect(audit.append).toHaveBeenCalledWith({
      actorUserId: principal.sub,
      action: 'LOGIN',
      entityType: 'AUTH',
    });
  });

  it('rotates and revokes mobile refresh tokens from the request body', async () => {
    const currentToken = 'current-refresh-token-with-enough-entropy';
    const api = controller();
    await expect(
      api.mobileRefresh({ refreshToken: currentToken }),
    ).resolves.toEqual({
      accessToken: result.accessToken,
      refreshToken: result.refreshToken,
      forcePasswordChange: true,
    });
    await api.mobileLogout({ refreshToken: currentToken });
    expect(auth.refresh).toHaveBeenCalledWith(currentToken);
    expect(auth.logout).toHaveBeenCalledWith(currentToken);
  });

  it('requires valid credentials and a refresh token', async () => {
    const api = controller();
    await expect(
      api.mobileLogin({ username: '', password: '' }),
    ).rejects.toBeInstanceOf(BadRequestException);
    await expect(api.mobileRefresh({})).rejects.toBeInstanceOf(
      BadRequestException,
    );
    await expect(api.mobileLogout({})).rejects.toBeInstanceOf(
      BadRequestException,
    );
  });
});
