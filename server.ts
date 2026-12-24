import 'dotenv/config';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import type { NextFunction, Request, Response } from 'express';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const IS_PRODUCTION = process.env.NODE_ENV === 'production';

const DATA_DIR = path.resolve(__dirname, '.data');
const PORTFOLIO_FILE = path.join(DATA_DIR, 'portfolio.json');
const MESSAGES_FILE = path.join(DATA_DIR, 'messages.json');
const ADMIN_AUTH_FILE = path.join(DATA_DIR, 'admin-auth.json');

const SESSION_TTL_MS = 8 * 60 * 60 * 1000; // 8 hours
const MAX_MESSAGES = 500;
const AUTH_WINDOW_MS = 15 * 60 * 1000; // 15 minutes
const AUTH_MAX_ATTEMPTS = 10;
const CONTACT_WINDOW_MS = 10 * 60 * 1000;
const CONTACT_MAX_ATTEMPTS = 12;

interface AdminAuthRecord {
  salt: string;
  hash: string;
  updatedAt: string;
}

interface StoredMessage {
  id: string;
  name: string;
  email: string;
  subject: string;
  message: string;
  createdAt: string;
  read: boolean;
}

interface SessionEntry {
  expiresAt: number;
}

interface RateLimitEntry {
  count: number;
  resetAt: number;
}

// In-memory opaque Bearer token store and rate limit buckets
const sessions = new Map<string, SessionEntry>();
const authAttempts = new Map<string, RateLimitEntry>();
const contactAttempts = new Map<string, RateLimitEntry>();

function ensureDataDir(): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true, mode: 0o700 });
  }
}

function readJsonFile<T>(filePath: string): T | null {
  try {
    if (!fs.existsSync(filePath)) return null;
    const raw = fs.readFileSync(filePath, 'utf8');
    return JSON.parse(raw) as T;
  } catch {
    return null;
  }
}

function writeJsonAtomic(filePath: string, value: unknown): void {
  ensureDataDir();
  const tmpPath = `${filePath}.${crypto.randomBytes(6).toString('hex')}.tmp`;
  fs.writeFileSync(tmpPath, JSON.stringify(value, null, 2), { encoding: 'utf8', mode: 0o600 });
  fs.renameSync(tmpPath, filePath);
}

function getEnvPasscode(): string {
  return (process.env.ADMIN_PASSCODE || '').trim();
}

function hashPassword(password: string, existingSalt?: string): { salt: string; hash: string } {
  const salt = existingSalt || crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return { salt, hash: derived };
}

function timingSafeStringEqual(a: string, b: string): boolean {
  const bufA = crypto.createHash('sha256').update(a, 'utf8').digest();
  const bufB = crypto.createHash('sha256').update(b, 'utf8').digest();
  return crypto.timingSafeEqual(bufA, bufB);
}

function verifyPasswordAgainstRecord(password: string, record: AdminAuthRecord): boolean {
  if (!record.salt || !record.hash) return false;
  try {
    const derived = crypto.scryptSync(password, record.salt, 64);
    const stored = Buffer.from(record.hash, 'hex');
    if (derived.length !== stored.length) return false;
    return crypto.timingSafeEqual(derived, stored);
  } catch {
    return false;
  }
}

function getAdminAuthState(): { configured: boolean; envManaged: boolean; record: AdminAuthRecord | null } {
  const envPass = getEnvPasscode();
  if (envPass.length > 0) {
    return { configured: true, envManaged: true, record: null };
  }
  const record = readJsonFile<AdminAuthRecord>(ADMIN_AUTH_FILE);
  if (record && typeof record.salt === 'string' && typeof record.hash === 'string') {
    return { configured: true, envManaged: false, record };
  }
  return { configured: false, envManaged: false, record: null };
}

function checkRateLimit(bucket: Map<string, RateLimitEntry>, key: string, max: number, windowMs: number): boolean {
  const now = Date.now();
  const current = bucket.get(key);
  if (!current || now > current.resetAt) {
    bucket.set(key, { count: 1, resetAt: now + windowMs });
    return true;
  }
  if (current.count >= max) {
    return false;
  }
  current.count += 1;
  return true;
}

function clearRateLimit(bucket: Map<string, RateLimitEntry>, key: string): void {
  bucket.delete(key);
}

function getClientIp(req: Request): string {
  return req.ip || req.socket.remoteAddress || 'unknown';
}

function extractBearerToken(req: Request): string | null {
  const header = req.headers.authorization;
  if (!header || typeof header !== 'string') return null;
  if (!header.startsWith('Bearer ')) return null;
  const token = header.slice(7).trim();
  return token.length > 0 ? token : null;
}

function isTokenValid(token: string | null): boolean {
  if (!token) return false;
  const entry = sessions.get(token);
  if (!entry) return false;
  if (Date.now() > entry.expiresAt) {
    sessions.delete(token);
    return false;
  }
  return true;
}

function issueSession(): { token: string; expiresAt: number } {
  const now = Date.now();
  // Prune expired sessions lazily
  for (const [k, v] of sessions.entries()) {
    if (now > v.expiresAt) sessions.delete(k);
  }
  const token = crypto.randomBytes(32).toString('hex');
  const expiresAt = now + SESSION_TTL_MS;
  sessions.set(token, { expiresAt });
  return { token, expiresAt };
}

function requireAdmin(req: Request, res: Response, next: NextFunction): void {
  const token = extractBearerToken(req);
  if (!isTokenValid(token)) {
    res.status(401).json({ error: 'Admin sign-in required.' });
    return;
  }
  next();
}

function isSafeUrl(raw: unknown): boolean {
  if (typeof raw !== 'string') return false;
  const trimmed = raw.trim();
  if (!trimmed) return true;
  const lower = trimmed.toLowerCase();
  if (
    lower.startsWith('javascript:') ||
    lower.startsWith('vbscript:') ||
    lower.startsWith('data:image/svg')
  ) {
    return false;
  }
  if (
    lower.startsWith('https://') ||
    lower.startsWith('http://') ||
    lower.startsWith('mailto:') ||
    lower.startsWith('tel:') ||
    lower.startsWith('/') ||
    lower.startsWith('data:image/jpeg') ||
    lower.startsWith('data:image/png') ||
    lower.startsWith('data:image/webp') ||
    lower.startsWith('data:image/gif') ||
    lower.startsWith('data:application/pdf')
  ) {
    return true;
  }
  // Bare domains/handles allowed on client via https:// prefix
  return !lower.includes(':');
}

function validatePortfolioPayload(body: unknown): { ok: true; data: Record<string, unknown> } | { ok: false; error: string } {
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return { ok: false, error: 'Invalid portfolio payload.' };
  }
  const obj = body as Record<string, unknown>;
  if (!obj.profile || typeof obj.profile !== 'object' || Array.isArray(obj.profile)) {
    return { ok: false, error: 'Portfolio profile is required.' };
  }
  if (!Array.isArray(obj.projects)) {
    return { ok: false, error: 'Projects list is required.' };
  }

  const profile = obj.profile as Record<string, unknown>;
  if (profile.portraitUrl !== undefined && !isSafeUrl(profile.portraitUrl)) {
    return { ok: false, error: 'Invalid portrait URL scheme.' };
  }
  if (profile.aboutImageUrl !== undefined && !isSafeUrl(profile.aboutImageUrl)) {
    return { ok: false, error: 'Invalid about image URL scheme.' };
  }

  for (const proj of obj.projects) {
    if (proj && typeof proj === 'object') {
      const p = proj as Record<string, unknown>;
      if (p.imageUrl !== undefined && !isSafeUrl(p.imageUrl)) {
        return { ok: false, error: 'Invalid project image URL.' };
      }
      if (p.liveUrl !== undefined && !isSafeUrl(p.liveUrl)) {
        return { ok: false, error: 'Invalid project live URL.' };
      }
      if (p.repoUrl !== undefined && !isSafeUrl(p.repoUrl)) {
        return { ok: false, error: 'Invalid project repo URL.' };
      }
    }
  }

  if (Array.isArray(obj.gallery)) {
    for (const item of obj.gallery) {
      if (item && typeof item === 'object') {
        const g = item as Record<string, unknown>;
        if (g.imageUrl !== undefined && !isSafeUrl(g.imageUrl)) {
          return { ok: false, error: 'Invalid gallery image URL.' };
        }
      }
    }
  }

  if (Array.isArray(obj.socials)) {
    for (const item of obj.socials) {
      if (item && typeof item === 'object') {
        const s = item as Record<string, unknown>;
        if (s.url !== undefined && !isSafeUrl(s.url)) {
          return { ok: false, error: 'Invalid social link URL.' };
        }
      }
    }
  }

  if (obj.resume && typeof obj.resume === 'object' && !Array.isArray(obj.resume)) {
    const r = obj.resume as Record<string, unknown>;
    if (r.customPdf && typeof r.customPdf === 'object' && !Array.isArray(r.customPdf)) {
      const pdf = r.customPdf as Record<string, unknown>;
      if (typeof pdf.dataUrl === 'string' && !pdf.dataUrl.startsWith('data:application/pdf')) {
        return { ok: false, error: 'Custom resume file must be a valid PDF.' };
      }
    }
  }

  return { ok: true, data: obj };
}

function readMessages(): StoredMessage[] {
  const stored = readJsonFile<StoredMessage[]>(MESSAGES_FILE);
  return Array.isArray(stored) ? stored : [];
}

function generateId(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${crypto.randomBytes(4).toString('hex')}`;
}

async function startServer(): Promise<void> {
  const app = express();
  app.set('trust proxy', 1);
  app.disable('x-powered-by');

  // Baseline security headers (omit X-Frame-Options for preview iframe compatibility)
  app.use((_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    next();
  });

  const smallJson = express.json({ limit: '64kb' });
  const portfolioJson = express.json({ limit: '10mb' });

  // -------------------- PUBLIC PORTFOLIO READ --------------------
  app.get('/api/portfolio', (_req, res) => {
    const saved = readJsonFile<{ data: unknown; updatedAt: string }>(PORTFOLIO_FILE);
    if (!saved || !saved.data) {
      res.json({ data: null, updatedAt: null });
      return;
    }
    res.json({ data: saved.data, updatedAt: saved.updatedAt || null });
  });

  // -------------------- PUBLIC CONTACT SUBMISSION --------------------
  app.post('/api/messages', smallJson, (req, res) => {
    const ip = getClientIp(req);
    if (!checkRateLimit(contactAttempts, ip, CONTACT_MAX_ATTEMPTS, CONTACT_WINDOW_MS)) {
      res.status(429).json({ error: 'Too many messages sent recently. Please try again later.' });
      return;
    }

    const body = req.body as Record<string, unknown> | undefined;
    const name = typeof body?.name === 'string' ? body.name.trim() : '';
    const email = typeof body?.email === 'string' ? body.email.trim() : '';
    const subject = typeof body?.subject === 'string' ? body.subject.trim() : '';
    const message = typeof body?.message === 'string' ? body.message.trim() : '';

    if (!name || !email || !message) {
      res.status(400).json({ error: 'Please enter your name, email address, and message.' });
      return;
    }
    if (name.length > 120 || email.length > 180 || subject.length > 180 || message.length > 4000) {
      res.status(400).json({ error: 'One or more fields exceed the allowed length.' });
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      res.status(400).json({ error: 'Please enter a valid email address.' });
      return;
    }

    const entry: StoredMessage = {
      id: generateId('msg'),
      name,
      email,
      subject: subject || 'Portfolio inquiry',
      message,
      createdAt: new Date().toISOString(),
      read: false,
    };

    const existing = readMessages();
    const next = [entry, ...existing].slice(0, MAX_MESSAGES);
    writeJsonAtomic(MESSAGES_FILE, next);
    res.status(201).json({ ok: true, id: entry.id });
  });

  // -------------------- ADMIN AUTH --------------------
  app.get('/api/admin/status', (req, res) => {
    const state = getAdminAuthState();
    const authenticated = isTokenValid(extractBearerToken(req));
    res.json({
      configured: state.configured,
      envManaged: state.envManaged,
      authenticated,
    });
  });

  // One-time first-run admin setup (locks permanently once claimed or when ADMIN_PASSCODE is set)
  app.post('/api/admin/setup', smallJson, (req, res) => {
    const ip = getClientIp(req);
    if (!checkRateLimit(authAttempts, `setup:${ip}`, AUTH_MAX_ATTEMPTS, AUTH_WINDOW_MS)) {
      res.status(429).json({ error: 'Too many attempts. Please wait a few minutes.' });
      return;
    }

    const state = getAdminAuthState();
    if (state.envManaged || state.configured) {
      res.status(409).json({ error: 'Admin access is already configured. Please sign in.' });
      return;
    }

    const body = req.body as Record<string, unknown> | undefined;
    const password = typeof body?.password === 'string' ? body.password : '';
    if (password.length < 8 || password.length > 128) {
      res.status(400).json({ error: 'Choose an admin password between 8 and 128 characters.' });
      return;
    }

    const { salt, hash } = hashPassword(password);
    const record: AdminAuthRecord = {
      salt,
      hash,
      updatedAt: new Date().toISOString(),
    };
    writeJsonAtomic(ADMIN_AUTH_FILE, record);
    clearRateLimit(authAttempts, `setup:${ip}`);

    const session = issueSession();
    res.status(201).json({
      token: session.token,
      expiresAt: session.expiresAt,
      envManaged: false,
    });
  });

  app.post('/api/admin/login', smallJson, (req, res) => {
    const ip = getClientIp(req);
    if (!checkRateLimit(authAttempts, `login:${ip}`, AUTH_MAX_ATTEMPTS, AUTH_WINDOW_MS)) {
      res.status(429).json({ error: 'Too many failed sign-in attempts. Please wait 15 minutes.' });
      return;
    }

    const state = getAdminAuthState();
    if (!state.configured) {
      res.status(409).json({ error: 'Admin password has not been set up yet.' });
      return;
    }

    const body = req.body as Record<string, unknown> | undefined;
    const password = typeof body?.password === 'string' ? body.password : '';
    if (!password) {
      res.status(400).json({ error: 'Please enter the admin password.' });
      return;
    }

    let valid = false;
    if (state.envManaged) {
      valid = timingSafeStringEqual(password, getEnvPasscode());
    } else if (state.record) {
      valid = verifyPasswordAgainstRecord(password, state.record);
    }

    if (!valid) {
      res.status(401).json({ error: 'Incorrect admin password.' });
      return;
    }

    clearRateLimit(authAttempts, `login:${ip}`);
    const session = issueSession();
    res.json({
      token: session.token,
      expiresAt: session.expiresAt,
      envManaged: state.envManaged,
    });
  });

  app.post('/api/admin/logout', (req, res) => {
    const token = extractBearerToken(req);
    if (token) sessions.delete(token);
    res.json({ ok: true });
  });

  app.post('/api/admin/change-password', requireAdmin, smallJson, (req, res) => {
    const state = getAdminAuthState();
    if (state.envManaged) {
      res.status(409).json({
        error: 'Password is managed by the ADMIN_PASSCODE server secret. Update it in Settings -> Secrets.',
      });
      return;
    }
    const body = req.body as Record<string, unknown> | undefined;
    const currentPassword = typeof body?.currentPassword === 'string' ? body.currentPassword : '';
    const newPassword = typeof body?.newPassword === 'string' ? body.newPassword : '';

    if (!state.record || !verifyPasswordAgainstRecord(currentPassword, state.record)) {
      res.status(401).json({ error: 'Current password is incorrect.' });
      return;
    }
    if (newPassword.length < 8 || newPassword.length > 128) {
      res.status(400).json({ error: 'New password must be between 8 and 128 characters.' });
      return;
    }

    const { salt, hash } = hashPassword(newPassword);
    writeJsonAtomic(ADMIN_AUTH_FILE, {
      salt,
      hash,
      updatedAt: new Date().toISOString(),
    });

    // Revoke all other active sessions except the current caller
    const activeToken = extractBearerToken(req);
    for (const key of sessions.keys()) {
      if (key !== activeToken) sessions.delete(key);
    }

    res.json({ ok: true });
  });

  // -------------------- PROTECTED ADMIN PORTFOLIO MUTATIONS --------------------
  app.put('/api/portfolio', requireAdmin, portfolioJson, (req, res) => {
    const body = req.body as Record<string, unknown> | undefined;
    const validation = validatePortfolioPayload(body?.data);
    if (!validation.ok) {
      res.status(400).json({ error: validation.error });
      return;
    }

    const updatedAt = new Date().toISOString();
    writeJsonAtomic(PORTFOLIO_FILE, {
      data: validation.data,
      updatedAt,
    });
    res.json({ ok: true, updatedAt });
  });

  app.delete('/api/portfolio', requireAdmin, (_req, res) => {
    try {
      if (fs.existsSync(PORTFOLIO_FILE)) {
        fs.unlinkSync(PORTFOLIO_FILE);
      }
      res.json({ ok: true });
    } catch {
      res.status(500).json({ error: 'Failed to reset portfolio data.' });
    }
  });

  // -------------------- PROTECTED ADMIN INBOX --------------------
  app.get('/api/messages', requireAdmin, (_req, res) => {
    res.json({ messages: readMessages() });
  });

  app.patch('/api/messages/:id', requireAdmin, smallJson, (req, res) => {
    const { id } = req.params;
    const body = req.body as Record<string, unknown> | undefined;
    const messages = readMessages();
    const index = messages.findIndex((m) => m.id === id);
    if (index === -1) {
      res.status(404).json({ error: 'Message not found.' });
      return;
    }
    const readValue = typeof body?.read === 'boolean' ? body.read : !messages[index].read;
    messages[index] = { ...messages[index], read: readValue };
    writeJsonAtomic(MESSAGES_FILE, messages);
    res.json({ ok: true, message: messages[index] });
  });

  app.delete('/api/messages/:id', requireAdmin, (req, res) => {
    const { id } = req.params;
    const messages = readMessages();
    const next = messages.filter((m) => m.id !== id);
    if (next.length === messages.length) {
      res.status(404).json({ error: 'Message not found.' });
      return;
    }
    writeJsonAtomic(MESSAGES_FILE, next);
    res.json({ ok: true });
  });

  app.delete('/api/messages', requireAdmin, (_req, res) => {
    writeJsonAtomic(MESSAGES_FILE, []);
    res.json({ ok: true });
  });

  // Reject unknown API routes with JSON 404
  app.all('/api/*', (_req, res) => {
    res.status(404).json({ error: 'API endpoint not found.' });
  });

  // -------------------- FRONTEND SERVING (DEV & PROD) --------------------
  if (!IS_PRODUCTION) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
    app.get('*', async (req, res, next) => {
      try {
        const templatePath = path.resolve(__dirname, 'index.html');
        let html = fs.readFileSync(templatePath, 'utf8');
        html = await vite.transformIndexHtml(req.originalUrl, html);
        res.status(200).set({ 'Content-Type': 'text/html' }).end(html);
      } catch (err) {
        next(err);
      }
    });
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
