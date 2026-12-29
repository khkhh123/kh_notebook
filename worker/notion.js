/* Relay between kh_notebook and the Notion API, for Cloudflare Workers.
   Notion does not accept calls from a web page, so this passes them on. It stores nothing and logs nothing:
   each person's Notion token stays in their own browser and comes along with every call.
   Set two values under Settings > Variables and Secrets, never in this file:
   NOTION_CLIENT_ID (text) and NOTION_CLIENT_SECRET (secret). */
const SITE = 'https://khkhh123.github.io';
const BACK = SITE + '/kh_notebook/notion.html';
const API = 'https://api.notion.com/v1/';
const VERSION = '2025-09-03';
const ALLOWED = /^(search|users\/me|(pages|blocks|databases|data_sources|file_uploads)(\/[A-Za-z0-9_\-\/]*)?)$/;

const back = o => Response.redirect(BACK + '#' + new URLSearchParams(o), 302);

export default {
  async fetch(req, env) {
    const url = new URL(req.url), here = url.origin + '/callback';

    if (url.pathname === '/') return new Response('kh_notebook Notion relay: ' + (env.NOTION_CLIENT_ID && env.NOTION_CLIENT_SECRET ? 'ready' : 'the two Notion values are not set yet'));

    if (url.pathname === '/login') {
      const state = url.searchParams.get('state') || '';
      if (!/^[A-Za-z0-9]{16,64}$/.test(state)) return new Response('bad state', { status: 400 });
      return Response.redirect('https://api.notion.com/v1/oauth/authorize?' + new URLSearchParams({ client_id: env.NOTION_CLIENT_ID, response_type: 'code', owner: 'user', redirect_uri: here, state }), 302);
    }

    if (url.pathname === '/callback') {
      const state = url.searchParams.get('state') || '', code = url.searchParams.get('code');
      if (!code) return back({ error: url.searchParams.get('error') || 'no_code', state });
      const r = await fetch(API + 'oauth/token', {
        method: 'POST',
        headers: { Authorization: 'Basic ' + btoa(env.NOTION_CLIENT_ID + ':' + env.NOTION_CLIENT_SECRET), 'Content-Type': 'application/json', 'Notion-Version': VERSION },
        body: JSON.stringify({ grant_type: 'authorization_code', code, redirect_uri: here })
      });
      const v = await r.json().catch(() => ({}));
      if (!r.ok || !v.access_token) return back({ error: v.error || 'http_' + r.status, state });
      return back({ token: v.access_token, name: v.workspace_name || '', state });
    }

    if (url.pathname.startsWith('/api/')) {
      const cors = { 'Access-Control-Allow-Origin': SITE, 'Access-Control-Allow-Headers': 'Authorization, Content-Type', 'Access-Control-Allow-Methods': 'GET, POST, PATCH, DELETE', 'Access-Control-Max-Age': '86400', Vary: 'Origin' };
      if (req.headers.get('Origin') !== SITE) return new Response('not allowed', { status: 403 });
      if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors });
      const path = url.pathname.slice(5), auth = req.headers.get('Authorization');
      if (!ALLOWED.test(path) || !auth) return new Response('not allowed', { status: 403, headers: cors });
      const headers = { Authorization: auth, 'Notion-Version': VERSION }, type = req.headers.get('Content-Type');
      if (type) headers['Content-Type'] = type;
      const r = await fetch(API + path + url.search, { method: req.method, headers, body: ['GET', 'HEAD'].includes(req.method) ? undefined : await req.arrayBuffer() });
      const out = { ...cors, 'Content-Type': r.headers.get('Content-Type') || 'application/json', 'Cache-Control': 'no-store', 'Access-Control-Expose-Headers': 'Retry-After' };
      if (r.headers.get('Retry-After')) out['Retry-After'] = r.headers.get('Retry-After');
      return new Response(r.body, { status: r.status, headers: out });
    }
    return new Response('not found', { status: 404 });
  }
};
