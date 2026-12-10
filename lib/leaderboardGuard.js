'use strict';

/**
 * Anti-tamper helpers for the public leaderboard API.
 *
 * 1. Player keys: every device keeps a private random key. The first write for a playerId
 *    binds the SHA-256 of that key to the record; later writes, renames and deletes for the
 *    same playerId must present the same key. (playerIds are public in the leaderboard list,
 *    so they can no longer be used alone to overwrite or delete someone's record.)
 * 2. Run tokens: the game asks for an HMAC-signed token when a run starts. A submitted score
 *    must carry that token, and cannot exceed what is physically reachable in the time since
 *    the token was issued.
 * 3. Admin key (optional): requests carrying LB_ADMIN_KEY skip the run checks, for manual fixes.
 */

const crypto = require('crypto');

// Fastest possible climb: max launch 1280 px/s * 1.16 tempo bonus ≈ 19 m per jump at 42 px/m,
// about 18 m/s even when relaunching at every apex. 30 m/s leaves generous headroom.
const MAX_METERS_PER_SEC = 30;
const METERS_SLACK = 150;
const RUN_TOKEN_MAX_AGE_MS = 4 * 60 * 60 * 1000;
// Web / Android (TWA) always run the latest code and send run tokens, so a token-less submit
// from them is capped. The current iOS app bundles older game code without run tokens; it is
// left uncapped until an iOS build with tokens ships (then drop the iOS exemption below).
const DEFAULT_LEGACY_MAX_METERS = 2500;

// Players caught posting forged scores: their score is pinned to 1 m in every mode and can
// never rise again. More ids can be added via LB_PENALIZED_IDS (comma separated) on the host.
const PENALIZED_PLAYER_IDS = Object.freeze([
  'jc_3b73087623844c21bc98' // "Bigdickbero": forged 6301 m, 1 m above the leader, 2026-12-10
]);
const PENALTY_METERS = 1;

function readEnv(readEnvVar, key) {
  try {
    const v = readEnvVar(key);
    return typeof v === 'string' ? v.trim() : '';
  } catch (_) {
    return '';
  }
}

function getSecret(readEnvVar) {
  const explicit = readEnv(readEnvVar, 'LB_RUN_SECRET');
  if (explicit) return explicit;
  // Fall back to a secret derived from the (server-only) database URI so no extra setup is needed.
  const uri = readEnv(readEnvVar, 'MONGODB_URI');
  return crypto
    .createHash('sha256')
    .update('gooz-climb-run-token|' + (uri || 'local-dev'))
    .digest('hex');
}

function b64url(buf) {
  return Buffer.from(buf).toString('base64').replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function fromB64url(str) {
  return Buffer.from(str.replace(/-/g, '+').replace(/_/g, '/'), 'base64');
}

function sign(secret, data) {
  return b64url(crypto.createHmac('sha256', secret).update(data).digest());
}

function issueRunToken(readEnvVar, playerId, mode, now = Date.now()) {
  const payload = b64url(
    JSON.stringify({ p: playerId, m: mode, t: now, n: crypto.randomBytes(6).toString('hex') })
  );
  return payload + '.' + sign(getSecret(readEnvVar), payload);
}

/** Returns { ok: true, elapsedSec } or { ok: false, reason }. */
function verifyRunToken(readEnvVar, token, playerId, mode, now = Date.now()) {
  if (typeof token !== 'string' || token.length > 400 || token.indexOf('.') < 0) {
    return { ok: false, reason: 'missing run token' };
  }
  const [payload, sig] = token.split('.');
  const expected = sign(getSecret(readEnvVar), payload);
  const a = Buffer.from(sig || '');
  const b = Buffer.from(expected);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
    return { ok: false, reason: 'bad run token' };
  }
  let data;
  try {
    data = JSON.parse(fromB64url(payload).toString('utf8'));
  } catch (_) {
    return { ok: false, reason: 'bad run token' };
  }
  if (!data || data.p !== playerId || data.m !== mode || !Number.isFinite(data.t)) {
    return { ok: false, reason: 'run token mismatch' };
  }
  const age = now - data.t;
  if (age < 0 || age > RUN_TOKEN_MAX_AGE_MS) {
    return { ok: false, reason: 'run token expired' };
  }
  return { ok: true, elapsedSec: age / 1000 };
}

function maxPlausibleMeters(elapsedSec) {
  return Math.floor(elapsedSec * MAX_METERS_PER_SEC + METERS_SLACK);
}

function legacyMaxMeters(readEnvVar) {
  const text = readEnv(readEnvVar, 'LB_LEGACY_MAX_METERS');
  const raw = text ? Number(text) : NaN;
  return Number.isFinite(raw) && raw >= 0 ? raw : DEFAULT_LEGACY_MAX_METERS;
}

/**
 * True when the request most likely comes from the native iOS app (Capacitor WebView or its
 * native HTTP bridge). Headers can be spoofed, so this only decides the token-less allowance.
 */
function isIosAppRequest(client) {
  if (!client) return false;
  const origin = String(client.origin || '').toLowerCase();
  if (origin === 'capacitor://localhost' || origin === 'ionic://localhost') return true;
  const ua = String(client.userAgent || '');
  return /iPhone|iPad|iPod|CFNetwork|Darwin/i.test(ua);
}

function penalizedIds(readEnvVar) {
  const extra = readEnv(readEnvVar, 'LB_PENALIZED_IDS')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
  return Array.from(new Set([...PENALIZED_PLAYER_IDS, ...extra]));
}

function isPenalized(readEnvVar, playerId) {
  return !!playerId && penalizedIds(readEnvVar).includes(playerId);
}

function sanitizePlayerKey(raw) {
  if (typeof raw !== 'string') return '';
  const k = raw.trim();
  return /^[a-zA-Z0-9_-]{24,80}$/.test(k) ? k : '';
}

function hashPlayerKey(key) {
  return crypto.createHash('sha256').update('gooz-climb-player-key|' + key).digest('hex');
}

function isAdmin(readEnvVar, provided) {
  const adminKey = readEnv(readEnvVar, 'LB_ADMIN_KEY');
  if (!adminKey || typeof provided !== 'string' || !provided) return false;
  const a = Buffer.from(crypto.createHash('sha256').update(provided).digest('hex'));
  const b = Buffer.from(crypto.createHash('sha256').update(adminKey).digest('hex'));
  return crypto.timingSafeEqual(a, b);
}

/**
 * Decides whether a request may write to a player's records.
 * storedHash: keyHash already bound to the playerId (or '' when unclaimed / legacy record).
 * Returns { ok, claimHash } — claimHash is set when the request should bind its key now.
 */
function checkOwnership(storedHash, playerKey, admin) {
  const key = sanitizePlayerKey(playerKey);
  const hash = key ? hashPlayerKey(key) : '';
  if (storedHash) {
    if (admin) return { ok: true, claimHash: '' };
    if (!hash) return { ok: false };
    const a = Buffer.from(hash);
    const b = Buffer.from(storedHash);
    return { ok: a.length === b.length && crypto.timingSafeEqual(a, b), claimHash: '' };
  }
  return { ok: true, claimHash: hash };
}

module.exports = {
  MAX_METERS_PER_SEC,
  issueRunToken,
  verifyRunToken,
  maxPlausibleMeters,
  legacyMaxMeters,
  PENALTY_METERS,
  penalizedIds,
  isPenalized,
  isIosAppRequest,
  sanitizePlayerKey,
  hashPlayerKey,
  isAdmin,
  checkOwnership
};
