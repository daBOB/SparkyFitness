import { createHmac, timingSafeEqual } from 'node:crypto';

const LIFETIME_MS = 7 * 24 * 60 * 60 * 1000;
const MAX_TOKEN_LENGTH = 2048;

function sign(payload: string): Buffer {
  // A key of its own, so an invite signature can never stand in for a session
  // signature made with the same secret.
  const key = createHmac(
    'sha256',
    Buffer.from(process.env.BETTER_AUTH_SECRET ?? '', 'base64')
  )
    .update('account-invite-v1')
    .digest();
  return createHmac('sha256', key).update(payload).digest();
}

/** Signs an invite for one address. Nothing is stored: an address registers only once. */
export function createInviteToken(
  email: string,
  now = Date.now()
): { token: string; expiresAt: Date } {
  const exp = now + LIFETIME_MS;
  const payload = Buffer.from(
    JSON.stringify({ email: email.trim().toLowerCase(), exp })
  ).toString('base64url');
  return {
    token: `${payload}.${sign(payload).toString('base64url')}`,
    expiresAt: new Date(exp),
  };
}

/** The invited address, or null when the token is malformed, altered or expired. */
export function readInviteToken(
  token: unknown,
  now = Date.now()
): { email: string } | null {
  if (typeof token !== 'string' || token.length > MAX_TOKEN_LENGTH) return null;
  const [payload, signature, ...rest] = token.split('.');
  if (!payload || !signature || rest.length > 0) return null;

  const given = Buffer.from(signature, 'base64url');
  const expected = sign(payload);
  if (given.length !== expected.length || !timingSafeEqual(given, expected)) {
    return null;
  }
  const { email, exp } = JSON.parse(
    Buffer.from(payload, 'base64url').toString()
  ) as { email: string; exp: number };
  return now < exp ? { email } : null;
}
