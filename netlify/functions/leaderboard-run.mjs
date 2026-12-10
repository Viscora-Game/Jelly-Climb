import { syncNetlifyEnv, serverlessStore, jsonResponse, parseRequestJson } from '../lib/netlifyHelper.mjs';

// Issues a signed run token when a run starts; score submissions are checked against it.
export default async (req) => {
  if (req.method !== 'POST') {
    return jsonResponse({ ok: false, error: 'Method Not Allowed' }, 405);
  }

  syncNetlifyEnv();
  try {
    const body = await parseRequestJson(req);
    const out = serverlessStore.startRun(body);
    return jsonResponse(out.body, out.status);
  } catch (err) {
    console.error('[netlify/api/leaderboard/run] Error:', err);
    return jsonResponse({ ok: false, error: err.message || 'Internal Server Error' }, err.statusCode || 500);
  }
};

export const config = {
  path: '/api/leaderboard/run'
};
