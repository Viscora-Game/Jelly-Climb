'use strict';

const {
  serverlessProgressionStore,
  setCorsHeaders,
  parseJsonBody
} = require('../lib/serverlessHelper');

module.exports = async function handler(req, res) {
  setCorsHeaders(res);
  if (req.method === 'OPTIONS') {
    res.statusCode = 204;
    res.end();
    return;
  }

  res.setHeader('Content-Type', 'application/json; charset=utf-8');

  try {
    if (req.method === 'GET') {
      const url = new URL(req.url, `http://${req.headers.host || 'localhost'}`);
      const playerId = url.searchParams.get('playerId') || '';
      const out = await serverlessProgressionStore.getState(playerId);
      res.statusCode = out.status;
      res.end(JSON.stringify(out.body));
      return;
    }

    if (req.method === 'POST') {
      const body = await parseJsonBody(req);
      const out = await serverlessProgressionStore.handleAction(body);
      res.statusCode = out.status;
      res.end(JSON.stringify(out.body));
      return;
    }

    res.statusCode = 405;
    res.end(JSON.stringify({ ok: false, error: 'Method Not Allowed' }));
  } catch (err) {
    console.error('[api/progression] Error:', err);
    res.statusCode = 500;
    res.end(JSON.stringify({ ok: false, error: err.message || 'Internal Server Error' }));
  }
};
