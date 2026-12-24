import crypto from 'node:crypto';
import type { IncomingMessage, ServerResponse } from 'node:http';
import fs from 'node:fs';
import path from 'node:path';

export interface ApiRequest {
  method?: string;
  headers: IncomingMessage['headers'];
  body?: unknown;
  socket?: IncomingMessage['socket'];
}

export interface ApiResponse {
  statusCode: number;
  setHeader(name: string, value: string | string[]): unknown;
  end(chunk?: string): unknown;
}

export interface VerifiedAuthUser {
  uid: string;
  email?: string;
  emailVerified: boolean;
}

// ---------- Firebase Project ID Resolution ----------
let cachedProjectId: string | null | undefined;

export function getConfiguredFirebaseProjectId(): string | null {
  if (cachedProjectId !== undefined) return cachedProjectId;
  const fromEnv =
    process.env.FIREBASE_PROJECT_ID ||
    process.env.VITE_FIREBASE_PROJECT_ID ||
    '';
  if (fromEnv.trim()) {
    cachedProjectId = fromEnv.trim();
    return cachedProjectId;
  }
  try {
    const cfgPath = path.resolve(process.cwd(), 'firebase-applet-config.json');
    if (fs.existsSync(cfgPath)) {
      const parsed = JSON.parse(fs.readFileSync(cfgPath, 'utf8')) as { projectId?: string };
      if (parsed.projectId?.trim()) {
        cachedProjectId = parsed.projectId.trim();
        return cachedProjectId;
      }
    }
  } catch {
    // ignore malformed config
  }
  cachedProjectId = null;
  return null;
}

// ---------- JSON Response Helpers ----------
export function sendJson(res: ApiResponse, status: number, payload: unknown): void {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store, max-age=0');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.end(JSON.stringify(payload));
}

export function enforceMethod(req: ApiRequest, res: ApiResponse, allowed: string): boolean {
  const method = (req.method || 'GET').toUpperCase();
  if (method === 'OPTIONS') {
    res.setHeader('Allow', `${allowed}, OPTIONS`);
    res.statusCode = 204;
    res.end();
    return false;
  }
  if (method !== allowed) {
    res.setHeader('Allow', allowed);
    sendJson(res, 405, { error: `Method ${method} not allowed. Use ${allowed}.` });
    return false;
  }
  return true;
}

export async function readJsonBody(req: ApiRequest, maxBytes = 1_048_576): Promise<Record<string, unknown>> {
  if (req.body && typeof req.body === 'object' && !Array.isArray(req.body)) {
    return req.body as Record<string, unknown>;
  }
  if (typeof req.body === 'string') {
    if (Buffer.byteLength(req.body, 'utf8') > maxBytes) {
      throw new HttpError(413, 'Request payload is too large.');
    }
    try {
      const parsed = JSON.parse(req.body);
      if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
        throw new HttpError(400, 'Request body must be a JSON object.');
      }
      return parsed as Record<string, unknown>;
    } catch (err) {
      if (err instanceof HttpError) throw err;
      throw new HttpError(400, 'Invalid JSON request body.');
    }
  }
  const readable = req as unknown as IncomingMessage;
  if (typeof readable.on !== 'function') {
    return {};
  }
  return new Promise<Record<string, unknown>>((resolve, reject) => {
    let total = 0;
    const chunks: Buffer[] = [];
    readable.on('data', (chunk: Buffer) => {
      total += chunk.length;
      if (total > maxBytes) {
        reject(new HttpError(413, 'Request payload is too large.'));
        readable.destroy?.();
        return;
      }
      chunks.push(chunk);
    });
    readable.on('end', () => {
      const raw = Buffer.concat(chunks).toString('utf8').trim();
      if (!raw) {
        resolve({});
        return;
      }
      try {
        const parsed = JSON.parse(raw);
        if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
          reject(new HttpError(400, 'Request body must be a JSON object.'));
          return;
        }
        resolve(parsed as Record<string, unknown>);
      } catch {
        reject(new HttpError(400, 'Invalid JSON request body.'));
      }
    });
    readable.on('error', () => {
      reject(new HttpError(400, 'Unable to read request body.'));
    });
  });
}

export class HttpError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

// ---------- In-Memory Sliding-Window Rate Limiter ----------
const RATE_BUCKETS = new Map<string, number[]>();
const MAX_BUCKETS = 2000;

export function getClientIp(req: ApiRequest): string {
  const fwd = req.headers['x-forwarded-for'];
  if (typeof fwd === 'string' && fwd.trim()) {
    return fwd.split(',')[0].trim();
  }
  if (Array.isArray(fwd) && fwd[0]) {
    return fwd[0].split(',')[0].trim();
  }
  return req.socket?.remoteAddress || 'unknown';
}

export function checkRateLimit(
  key: string,
  res: ApiResponse,
  maxRequests: number,
  windowMs: number
): boolean {
  const now = Date.now();
  const cutoff = now - windowMs;
  if (RATE_BUCKETS.size > MAX_BUCKETS) {
    for (const [k, list] of RATE_BUCKETS.entries()) {
      const pruned = list.filter((t) => t > cutoff);
      if (pruned.length === 0) RATE_BUCKETS.delete(k);
      else RATE_BUCKETS.set(k, pruned);
    }
  }
  const existing = (RATE_BUCKETS.get(key) || []).filter((t) => t > cutoff);
  if (existing.length >= maxRequests) {
    const retryAfterSec = Math.max(1, Math.ceil((existing[0] + windowMs - now) / 1000));
    res.setHeader('Retry-After', String(retryAfterSec));
    sendJson(res, 429, {
      error: `Too many requests. Please wait ${retryAfterSec}s before trying again.`,
      retryAfterSec,
    });
    return false;
  }
  existing.push(now);
  RATE_BUCKETS.set(key, existing);
  res.setHeader('X-RateLimit-Remaining', String(Math.max(0, maxRequests - existing.length)));
  return true;
}

// ---------- Firebase ID Token Verification (no IAM / no service account needed) ----------
interface JwkCache {
  keys: Record<string, crypto.JsonWebKey>;
  expiresAt: number;
}

let jwkCache: JwkCache | null = null;
const JWKS_URL = 'https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com';

function decodeBase64Url(input: string): Buffer {
  const normalized = input.replace(/-/g, '+').replace(/_/g, '/');
  const padded = normalized + '='.repeat((4 - (normalized.length % 4)) % 4);
  return Buffer.from(padded, 'base64');
}

async function fetchGoogleJwks(): Promise<Record<string, crypto.JsonWebKey>> {
  const now = Date.now();
  if (jwkCache && jwkCache.expiresAt > now) {
    return jwkCache.keys;
  }
  const response = await fetch(JWKS_URL);
  if (!response.ok) {
    throw new HttpError(503, 'Unable to verify authentication keys right now.');
  }
  const cacheControl = response.headers.get('cache-control') || '';
  const maxAgeMatch = cacheControl.match(/max-age=(\d+)/i);
  const ttlMs = maxAgeMatch ? Math.min(3600, Math.max(60, Number(maxAgeMatch[1]))) * 1000 : 1800_000;
  const body = (await response.json()) as { keys?: Array<crypto.JsonWebKey & { kid?: string }> };
  const map: Record<string, crypto.JsonWebKey> = {};
  for (const k of body.keys || []) {
    if (k.kid) map[k.kid] = k;
  }
  jwkCache = { keys: map, expiresAt: now + ttlMs };
  return map;
}

export async function verifyFirebaseIdToken(token: string): Promise<VerifiedAuthUser> {
  const projectId = getConfiguredFirebaseProjectId();
  if (!projectId) {
    throw new HttpError(503, 'Firebase project ID is not configured on the server.');
  }
  const parts = token.split('.');
  if (parts.length !== 3) {
    throw new HttpError(401, 'Invalid authentication token format.');
  }
  let header: { alg?: string; kid?: string };
  let payload: {
    iss?: string;
    aud?: string;
    sub?: string;
    exp?: number;
    iat?: number;
    email?: string;
    email_verified?: boolean;
  };
  try {
    header = JSON.parse(decodeBase64Url(parts[0]).toString('utf8'));
    payload = JSON.parse(decodeBase64Url(parts[1]).toString('utf8'));
  } catch {
    throw new HttpError(401, 'Malformed authentication token.');
  }

  if (header.alg !== 'RS256' || !header.kid) {
    throw new HttpError(401, 'Unsupported authentication token algorithm.');
  }
  const nowSec = Math.floor(Date.now() / 1000);
  if (typeof payload.exp !== 'number' || payload.exp <= nowSec) {
    throw new HttpError(401, 'Authentication session expired. Please sign in again.');
  }
  if (typeof payload.iat !== 'number' || payload.iat > nowSec + 300) {
    throw new HttpError(401, 'Authentication token timestamp is invalid.');
  }
  if (payload.aud !== projectId) {
    throw new HttpError(401, 'Authentication token belongs to a different Firebase project.');
  }
  if (payload.iss !== `https://securetoken.google.com/${projectId}`) {
    throw new HttpError(401, 'Authentication token issuer mismatch.');
  }
  if (typeof payload.sub !== 'string' || !payload.sub) {
    throw new HttpError(401, 'Authentication token is missing user ID.');
  }

  const keys = await fetchGoogleJwks();
  const jwk = keys[header.kid];
  if (!jwk) {
    throw new HttpError(401, 'Authentication signing key not recognized.');
  }

  const publicKey = crypto.createPublicKey({ key: jwk, format: 'jwk' });
  const verifier = crypto.createVerify('RSA-SHA256');
  verifier.update(`${parts[0]}.${parts[1]}`);
  verifier.end();
  const signature = decodeBase64Url(parts[2]);
  if (!verifier.verify(publicKey, signature)) {
    throw new HttpError(401, 'Authentication token signature verification failed.');
  }

  return {
    uid: payload.sub,
    email: typeof payload.email === 'string' ? payload.email : undefined,
    emailVerified: Boolean(payload.email_verified),
  };
}

/**
 * Verifies Authorization Bearer tokens whenever supplied (rejecting invalid tokens with 401).
 * Set REQUIRE_AI_AUTH=true in production to mandate verified Firebase sign-in on every AI request.
 */
export async function resolveOptionalOrRequiredAuth(req: ApiRequest): Promise<VerifiedAuthUser | null> {
  const authHeader = req.headers.authorization;
  const raw = Array.isArray(authHeader) ? authHeader[0] : authHeader;
  const requireAuth = process.env.REQUIRE_AI_AUTH === 'true';

  if (!raw || !raw.trim()) {
    if (requireAuth) {
      throw new HttpError(401, 'Please sign in to use B GYM AI features.');
    }
    return null;
  }

  const match = raw.match(/^Bearer\s+(.+)$/i);
  if (!match || !match[1].trim()) {
    throw new HttpError(401, 'Invalid Authorization header. Expected Bearer token.');
  }
  return verifyFirebaseIdToken(match[1].trim());
}
