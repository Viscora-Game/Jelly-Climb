import {
  syncNetlifyEnv,
  serverlessProgressionStore,
  jsonResponse,
  parseRequestJson
} from '../lib/netlifyHelper.mjs';

export default async (req) => {
  syncNetlifyEnv();
  try {
    if (req.method === 'GET') {
      const url = new URL(req.url);
      const playerId = url.searchParams.get('playerId') || '';
      const out = await serverlessProgressionStore.getState(playerId);
      return jsonResponse(out.body, out.status);
    }
    if (req.method === 'POST') {
      const body = await parseRequestJson(req);
      const out = await serverlessProgressionStore.handleAction(body);
      return jsonResponse(out.body, out.status);
    }
    return jsonResponse({ ok: false, error: 'Method Not Allowed' }, 405);
  } catch (err) {
    console.error('[netlify/api/progression] Error:', err);
    return jsonResponse({ ok: false, error: err.message || 'Internal Server Error' }, err.statusCode || 500);
  }
};

export const config = {
  path: '/api/progression'
};
