import {
  createHmac, createHash, randomBytes, timingSafeEqual,
  generateKeyPairSync, createPrivateKey, createPublicKey, sign, verify,
} from 'node:crypto';

export function newId(prefix) {
  return `${prefix}_${randomBytes(12).toString('base64url')}`;
}

export function sha256Hex(text) {
  return createHash('sha256').update(text).digest('hex');
}

function safeEqual(a, b) {
  const ba = Buffer.from(String(a));
  const bb = Buffer.from(String(b));
  if (ba.length !== bb.length) return false;
  return timingSafeEqual(ba, bb);
}

// --- Anonymous human sessions: signed cookie, no account ---

export function signSession(sessionId, secret) {
  const sig = createHmac('sha256', secret).update(sessionId).digest('base64url');
  return `${sessionId}.${sig}`;
}

export function verifySessionCookie(value, secret) {
  if (typeof value !== 'string') return null;
  const dot = value.lastIndexOf('.');
  if (dot <= 0) return null;
  const sessionId = value.slice(0, dot);
  const expected = createHmac('sha256', secret).update(sessionId).digest('base64url');
  return safeEqual(value.slice(dot + 1), expected) ? sessionId : null;
}

export function parseCookies(header) {
  const out = {};
  if (!header) return out;
  for (const part of String(header).split(';')) {
    const eq = part.indexOf('=');
    if (eq > 0) {
      const raw = part.slice(eq + 1).trim();
      try { out[part.slice(0, eq).trim()] = decodeURIComponent(raw); }
      catch { out[part.slice(0, eq).trim()] = raw; } // malformed % must not 500
    }
  }
  return out;
}

// --- Agent identity: Ed25519 keypair ---
// The server generates the keypair at registration, returns the private key
// exactly once, and stores only the public key. Nothing secret is stored
// server-side, so a state leak cannot impersonate an agent. (This replaces
// a shared-secret HMAC scheme, which would force the server to keep a
// usable secret or a hash that itself works as the signing key.)

export function generateAgentKeypair() {
  const { publicKey, privateKey } = generateKeyPairSync('ed25519');
  return {
    publicKeyPem: publicKey.export({ type: 'spki', format: 'pem' }),
    privateKeyPem: privateKey.export({ type: 'pkcs8', format: 'pem' }),
  };
}

export function canonicalAgentPayload({ timestamp, nonce, method, path, bodyText }) {
  return `${timestamp}.${nonce}.${method.toUpperCase()}.${path}.${sha256Hex(bodyText || '')}`;
}

export function signAgentRequest(privateKeyPem, payload) {
  return sign(null, Buffer.from(payload), createPrivateKey(privateKeyPem)).toString('base64');
}

export function verifyAgentSignature(publicKeyPem, payload, signatureB64) {
  try {
    return verify(
      null,
      Buffer.from(payload),
      createPublicKey(publicKeyPem),
      Buffer.from(String(signatureB64 || ''), 'base64'),
    );
  } catch {
    return false;
  }
}

// Replay protection: timestamp window + per-agent nonce cache.
export class NonceCache {
  constructor(windowMs = 5 * 60 * 1000) {
    this.windowMs = windowMs;
    this.seen = new Map(); // `${agentId}:${nonce}` -> expiresAt
  }

  // Returns true if fresh (and records it), false if replayed/stale.
  check(agentId, nonce, timestamp, now) {
    if (!nonce || typeof nonce !== 'string' || nonce.length > 128) return false;
    const ts = Number(timestamp);
    if (!Number.isFinite(ts) || Math.abs(now - ts) > this.windowMs) return false;
    const key = `${agentId}:${nonce}`;
    if (this.seen.has(key)) return false;
    if (this.seen.size >= 50_000) { this.sweep(now); if (this.seen.size >= 50_000) return false; }
    this.seen.set(key, now + this.windowMs * 2);
    return true;
  }

  sweep(now) {
    for (const [k, exp] of this.seen) if (exp <= now) this.seen.delete(k);
  }
}

// --- Rate limiting: fixed window per key ---
export class RateLimiter {
  constructor(maxBuckets = 50_000) {
    this.buckets = new Map(); // key -> { count, windowStart, expiresAt }
    this.maxBuckets = maxBuckets;
  }

  // Returns true if allowed. When the bucket table is full, only expired
  // buckets are evicted; if none are expired the new key is refused (429)
  // rather than resetting an active bucket, which would hand an attacker
  // a fresh allowance by churning keys.
  allow(key, limit, windowMs, now) {
    let b = this.buckets.get(key);
    if (!b || now >= b.expiresAt) {
      if (!b && this.buckets.size >= this.maxBuckets) {
        this.sweep(now);
        if (this.buckets.size >= this.maxBuckets) return false;
      }
      b = { count: 0, windowStart: now, expiresAt: now + windowMs };
      this.buckets.set(key, b);
    }
    b.count += 1;
    return b.count <= limit;
  }

  sweep(now) {
    for (const [k, b] of this.buckets) {
      if (now >= b.expiresAt) this.buckets.delete(k);
    }
  }
}

export function timingSafeStringEqual(a, b) {
  // Hash both sides so length does not leak through early exit.
  return safeEqual(sha256Hex(String(a)), sha256Hex(String(b)));
}
