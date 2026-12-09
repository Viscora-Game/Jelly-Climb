import { MongoClient } from 'mongodb';
import serverlessHelper from '../../lib/serverlessHelper.js';

serverlessHelper.setMongoClient(MongoClient);

const MAX_JSON_BODY_BYTES = 16384;

function readEnv(key) {
  try {
    if (typeof Netlify !== 'undefined' && Netlify.env && typeof Netlify.env.get === 'function') {
      const val = Netlify.env.get(key);
      if (val) return val;
    }
  } catch (_) {}
  return process.env[key];
}

export function syncNetlifyEnv() {
  const uri = readEnv('MONGODB_URI');
  if (uri && !process.env.MONGODB_URI) {
    process.env.MONGODB_URI = uri;
  }
  const dbName = readEnv('MONGODB_DB_NAME');
  if (dbName && !process.env.MONGODB_DB_NAME) {
    process.env.MONGODB_DB_NAME = dbName;
  }
}

export function jsonResponse(payload, status = 200, extraHeaders = null) {
  return new Response(JSON.stringify(payload), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
      ...(extraHeaders || {})
    }
  });
}

/**
 * Edge-cache headers for the public top list (no playerId in the request).
 * Netlify's CDN answers instantly from cache for 10s and keeps serving the last good copy
 * for up to 2 minutes while it refreshes in the background, so a cold function never makes
 * players wait and repeated views do not invoke the function at all.
 */
export const PUBLIC_LIST_CACHE_HEADERS = Object.freeze({
  'Cache-Control': 'public, max-age=0, must-revalidate',
  'Netlify-CDN-Cache-Control': 'public, durable, s-maxage=10, stale-while-revalidate=120',
  'Netlify-Vary': 'query=mode|limit'
});

export async function parseRequestJson(req) {
  const raw = await req.text();
  if (Buffer.byteLength(raw, 'utf8') > MAX_JSON_BODY_BYTES) {
    const err = new Error('Request body too large');
    err.statusCode = 413;
    throw err;
  }
  if (!raw) return {};
  try {
    return JSON.parse(raw);
  } catch (_) {
    const err = new Error('Invalid JSON payload');
    err.statusCode = 400;
    throw err;
  }
}

export const { serverlessStore, serverlessProgressionStore, sanitizePlayerId, sanitizeMode } = serverlessHelper;
