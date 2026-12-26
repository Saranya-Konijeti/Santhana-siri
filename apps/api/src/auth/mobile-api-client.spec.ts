import { ApiClient } from '../../../../packages/api-client/src';
import type { RefreshTokenStore } from '../../../../packages/api-client/src';

const oldRefreshToken = 'old-refresh-token-with-enough-random-content';
const newRefreshToken = 'new-refresh-token-with-enough-random-content';
const principal = {
  sub: 'synthetic-user',
  role: 'COUPLE',
  username: 'synthetic.partner',
  personId: 'SLP-SYNTHETIC',
  forcePasswordChange: false,
};

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json' },
  });
}

function tokenStore(initialToken: string | null = null) {
  let token = initialToken;
  const get = jest.fn().mockImplementation(() => Promise.resolve(token));
  const set = jest.fn((value: string) => {
    token = value;
    return Promise.resolve();
  });
  const clear = jest.fn(() => {
    token = null;
    return Promise.resolve();
  });
  const store: RefreshTokenStore = {
    get,
    set,
    clear,
  };
  return { store, get, set, clear, current: () => token };
}

function requestPath(input: RequestInfo | URL): string {
  const url =
    typeof input === 'string'
      ? input
      : input instanceof URL
        ? input.href
        : input.url;
  return new URL(url).pathname;
}

describe('shared mobile API client', () => {
  it('stores refresh tokens after native login and attaches only the access token to API requests', async () => {
    const tokens = tokenStore();
    const fetcher: typeof fetch = (input, init) => {
      const path = requestPath(input);
      if (path === '/auth/mobile/login') {
        return Promise.resolve(
          jsonResponse({
            accessToken: 'synthetic-access-token',
            refreshToken: oldRefreshToken,
            forcePasswordChange: false,
          }),
        );
      }
      if (path === '/auth/me') {
        expect(new Headers(init?.headers).get('authorization')).toBe(
          'Bearer synthetic-access-token',
        );
        return Promise.resolve(jsonResponse(principal));
      }
      throw new Error(`Unexpected test request: ${path}`);
    };
    const client = new ApiClient({
      baseUrl: 'http://api.test',
      refreshTokenStore: tokens.store,
      fetcher,
    });

    await client.login('synthetic.partner', 'synthetic-password');
    await expect(client.me()).resolves.toEqual(principal);
    expect(tokens.current()).toBe(oldRefreshToken);
    expect(tokens.set).toHaveBeenCalledWith(oldRefreshToken);
  });

  it('rotates the refresh token once after an expired access token and retries the request', async () => {
    const tokens = tokenStore(oldRefreshToken);
    const protectedCalls: Array<string | null> = [];
    const fetcher: typeof fetch = (input, init) => {
      const path = requestPath(input);
      if (path === '/auth/mobile/login') {
        return Promise.resolve(
          jsonResponse({
            accessToken: 'old-access-token',
            refreshToken: oldRefreshToken,
            forcePasswordChange: false,
          }),
        );
      }
      if (path === '/private') {
        const authorization = new Headers(init?.headers).get('authorization');
        protectedCalls.push(authorization);
        return Promise.resolve(
          authorization === 'Bearer new-access-token'
            ? jsonResponse({ allowed: true })
            : jsonResponse({ message: 'Unauthorized' }, 401),
        );
      }
      if (path === '/auth/mobile/refresh') {
        return Promise.resolve(
          jsonResponse({
            accessToken: 'new-access-token',
            refreshToken: newRefreshToken,
            forcePasswordChange: false,
          }),
        );
      }
      throw new Error(`Unexpected test request: ${path}`);
    };
    const client = new ApiClient({
      baseUrl: 'http://api.test',
      refreshTokenStore: tokens.store,
      fetcher,
    });

    await client.login('synthetic.partner', 'synthetic-password');
    await expect(client.request('/private')).resolves.toEqual({
      allowed: true,
    });
    expect(protectedCalls).toEqual([
      'Bearer old-access-token',
      'Bearer new-access-token',
    ]);
    expect(tokens.current()).toBe(newRefreshToken);
    expect(tokens.set).toHaveBeenNthCalledWith(2, newRefreshToken);
  });

  it('revokes and removes the stored refresh token on logout', async () => {
    const tokens = tokenStore(oldRefreshToken);
    let logoutBody: unknown;
    const fetcher: typeof fetch = (input, init) => {
      const path = requestPath(input);
      if (path !== '/auth/mobile/logout') {
        throw new Error(`Unexpected test request: ${path}`);
      }
      if (typeof init?.body !== 'string') {
        throw new Error('Expected a serialized logout request body.');
      }
      logoutBody = JSON.parse(init.body);
      return Promise.resolve(jsonResponse({ loggedOut: true }));
    };
    const client = new ApiClient({
      baseUrl: 'http://api.test',
      refreshTokenStore: tokens.store,
      fetcher,
    });

    await client.logout();
    expect(logoutBody).toEqual({ refreshToken: oldRefreshToken });
    expect(tokens.current()).toBeNull();
    expect(tokens.clear).toHaveBeenCalledTimes(1);
  });
});
