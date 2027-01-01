import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createInviteToken, readInviteToken } from '../utils/accountInvite.js';

const NOW = Date.UTC(2027, 0, 1);
const SECRET = Buffer.alloc(32, 1).toString('base64');
const OTHER_SECRET = Buffer.alloc(32, 2).toString('base64');

describe('account invite tokens', () => {
  beforeEach(() => {
    vi.stubEnv('BETTER_AUTH_SECRET', SECRET);
  });
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it('returns the normalized email for a fresh token', () => {
    const { token, expiresAt } = createInviteToken('  New@Example.test ', NOW);
    expect(readInviteToken(token, NOW)).toEqual({ email: 'new@example.test' });
    expect(expiresAt.getTime()).toBe(NOW + 7 * 24 * 60 * 60 * 1000);
  });

  it('refuses a token at its expiry time', () => {
    const { token, expiresAt } = createInviteToken('a@example.test', NOW);
    expect(readInviteToken(token, expiresAt.getTime() - 1)).not.toBeNull();
    expect(readInviteToken(token, expiresAt.getTime())).toBeNull();
  });

  it('refuses a changed email with the old signature', () => {
    const signature = createInviteToken('a@example.test', NOW).token.split(
      '.'
    )[1];
    const payload = createInviteToken('b@example.test', NOW).token.split(
      '.'
    )[0];
    expect(readInviteToken(`${payload}.${signature}`, NOW)).toBeNull();
  });

  it('refuses a token signed with another secret', () => {
    const { token } = createInviteToken('a@example.test', NOW);
    vi.stubEnv('BETTER_AUTH_SECRET', OTHER_SECRET);
    expect(readInviteToken(token, NOW)).toBeNull();
  });

  it.each([undefined, null, '', 'x', 'a.b', 'a.b.c', ['a'], 'x'.repeat(5000)])(
    'refuses malformed input %#',
    (bad) => {
      expect(readInviteToken(bad, NOW)).toBeNull();
    }
  );
});
