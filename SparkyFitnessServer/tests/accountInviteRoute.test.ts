import express, {
  type NextFunction,
  type Request,
  type Response,
} from 'express';
// @ts-expect-error TS(7016): supertest does not publish declarations in this workspace
import request from 'supertest';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import adminRoutes from '../routes/adminRoutes.js';
import { log } from '../config/logging.js';
import errorHandler from '../middleware/errorHandler.js';
import globalSettingsRepository from '../models/globalSettingsRepository.js';
import userRepository from '../models/userRepository.js';
import { logAdminAction } from '../services/authService.js';
import { readInviteToken } from '../utils/accountInvite.js';

const admin = vi.hoisted(() => ({ allowed: true }));

vi.mock('../middleware/authMiddleware.js', () => ({
  authenticate: (req: Request, _res: Response, next: NextFunction) => {
    req.authenticatedUserId = 'admin-1';
    next();
  },
  isAdmin: (_req: Request, res: Response, next: NextFunction) => {
    if (admin.allowed) next();
    else res.status(403).json({ error: 'Forbidden' });
  },
}));
vi.mock('../services/authService.js', () => {
  const logAdminAction = vi.fn();
  return { default: { logAdminAction }, logAdminAction };
});
vi.mock('../models/userRepository.js', () => ({
  default: { findUserByEmail: vi.fn() },
}));
vi.mock('../models/globalSettingsRepository.js', () => ({
  default: { getGlobalSettings: vi.fn() },
}));
vi.mock('../models/chatRepository.js', () => ({ default: {} }));
vi.mock('../models/externalProviderRepository.js', () => ({ default: {} }));
vi.mock('../auth.js', () => ({ auth: { api: {} } }));
vi.mock('../config/logging.js', () => ({ log: vi.fn() }));

const app = express();
app.use(express.json());
app.use('/admin', adminRoutes);
app.use(errorHandler);

const invite = (email: unknown) =>
  request(app).post('/admin/invites').send({ email });

describe('POST /admin/invites', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    admin.allowed = true;
    vi.stubEnv('SPARKY_FITNESS_FRONTEND_URL', 'https://fitness.example.test');
    vi.stubEnv('SPARKY_FITNESS_DISABLE_EMAIL_LOGIN', 'false');
    vi.mocked(userRepository.findUserByEmail).mockResolvedValue(undefined);
    vi.mocked(globalSettingsRepository.getGlobalSettings).mockResolvedValue({
      enable_email_password_login: true,
    } as never);
  });
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it('returns a link for the normalized address and records who made it', async () => {
    const res = await invite(' New@Example.test ');
    expect(res.status).toBe(201);
    const [page, token] = res.body.link.split('#');
    expect(page).toBe('https://fitness.example.test/invite');
    expect(readInviteToken(token)).toEqual({ email: 'new@example.test' });
    expect(Date.parse(res.body.expiresAt)).toBeGreaterThan(Date.now());
    expect(userRepository.findUserByEmail).toHaveBeenCalledWith(
      'new@example.test'
    );
    expect(logAdminAction).toHaveBeenCalledWith(
      'admin-1',
      null,
      'USER_INVITE_CREATED',
      { email: 'new@example.test' }
    );
    const recorded = JSON.stringify([
      vi.mocked(logAdminAction).mock.calls,
      vi.mocked(log).mock.calls,
    ]);
    expect(recorded).not.toContain(token);
  });

  it.each(['not-an-email', '', undefined, 5])(
    'refuses the address %s',
    async (email) => {
      const res = await invite(email);
      expect(res.status).toBe(400);
      expect(res.body.link).toBeUndefined();
    }
  );

  it('refuses an address that already has an account', async () => {
    vi.mocked(userRepository.findUserByEmail).mockResolvedValue({
      id: 'user-1',
    } as never);
    const res = await invite('new@example.test');
    expect(res.status).toBe(409);
    expect(res.body.link).toBeUndefined();
  });

  it('refuses when the server turns password sign-in off', async () => {
    vi.stubEnv('SPARKY_FITNESS_DISABLE_EMAIL_LOGIN', 'true');
    vi.stubEnv('SPARKY_FITNESS_FORCE_EMAIL_LOGIN', 'false');
    expect((await invite('new@example.test')).status).toBe(403);
  });

  it('refuses when an admin turned password sign-in off', async () => {
    vi.mocked(globalSettingsRepository.getGlobalSettings).mockResolvedValue({
      enable_email_password_login: false,
    } as never);
    expect((await invite('new@example.test')).status).toBe(403);
  });

  it('refuses people who are not admins', async () => {
    admin.allowed = false;
    const res = await invite('new@example.test');
    expect(res.status).toBe(403);
    expect(res.body.link).toBeUndefined();
  });
});
