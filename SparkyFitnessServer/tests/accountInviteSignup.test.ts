import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createInviteToken } from '../utils/accountInvite.js';

vi.mock('../config/logging.js', () => ({ log: vi.fn() }));
vi.mock('../services/nutrientDisplayPreferenceService.js', () => ({
  createDefaultNutrientPreferencesForUser: vi.fn(),
}));
vi.mock('../models/userRepository.js', () => ({
  default: { ensureUserInitialization: vi.fn() },
}));
vi.mock('better-auth', async (importOriginal) => {
  const actual = await importOriginal<typeof import('better-auth')>();
  const { memoryAdapter } = await import('better-auth/adapters/memory');
  return {
    ...actual,
    betterAuth: (options: Parameters<typeof actual.betterAuth>[0]) =>
      actual.betterAuth({
        baseURL: 'http://localhost:3000',
        secret: process.env.BETTER_AUTH_SECRET,
        database: memoryAdapter({
          user: [],
          session: [],
          account: [],
          verification: [],
        }),
        emailAndPassword: options.emailAndPassword,
        databaseHooks: {
          user: {
            create: { before: options.databaseHooks?.user?.create?.before },
          },
        },
        logger: { disabled: true },
      }),
  };
});

const CLOSED = {
  body: { message: 'Signups are currently disabled by the administrator.' },
};
const EMAIL = 'new@example.test';
const DAY_MS = 24 * 60 * 60 * 1000;

async function loadAuth() {
  vi.resetModules();
  return (await import('../auth.js')).auth;
}
type Auth = Awaited<ReturnType<typeof loadAuth>>;

function signUp(auth: Auth, email: string, token?: string) {
  return auth.api.signUpEmail({
    body: { email, password: 'test-password-123', name: 'New Person' },
    headers: new Headers(token ? { 'x-account-invite': token } : {}),
  });
}

describe('signup with an invite while signup is closed', () => {
  let auth: Auth;
  beforeEach(async () => {
    vi.stubEnv('SPARKY_FITNESS_DISABLE_SIGNUP', 'true');
    vi.stubEnv('SPARKY_FITNESS_DISABLE_EMAIL_LOGIN', 'false');
    vi.stubEnv('SPARKY_FITNESS_FRONTEND_URL', 'http://localhost:3000');
    auth = await loadAuth();
  });
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it('creates the account for a matching invite', async () => {
    const result = await signUp(
      auth,
      'New@Example.test',
      createInviteToken(EMAIL).token
    );
    expect(result.user.email).toBe(EMAIL);
  });

  it.each([
    ['no invite', () => undefined],
    [
      'an invite for another address',
      () => createInviteToken('other@example.test').token,
    ],
    [
      'an expired invite',
      () => createInviteToken(EMAIL, Date.now() - 8 * DAY_MS).token,
    ],
    ['an altered invite', () => `${createInviteToken(EMAIL).token}x`],
  ])('stays closed with %s', async (_name, token) => {
    await expect(signUp(auth, EMAIL, token())).rejects.toMatchObject(CLOSED);
  });

  it('does not create a second account when an invite is used again', async () => {
    const { token } = createInviteToken(EMAIL);
    await signUp(auth, EMAIL, token);
    await expect(signUp(auth, EMAIL, token)).rejects.toBeDefined();
  });

  it.each(['/magic-link/verify', '/sso/callback/:providerId'])(
    'stays closed for %s even with a valid invite',
    async (path) => {
      const before = auth.options.databaseHooks?.user?.create?.before as (
        user: unknown,
        ctx: unknown
      ) => Promise<unknown>;
      const headers = new Headers({
        'x-account-invite': createInviteToken(EMAIL).token,
      });
      await expect(
        before({ email: EMAIL }, { path, headers })
      ).rejects.toMatchObject(CLOSED);
    }
  );
});
