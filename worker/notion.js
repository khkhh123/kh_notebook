/* Relay between kh_notebook and the Notion API, for Cloudflare Workers.
   Notion does not accept calls from a web page, so this passes them on. It stores and logs nothing of what it passes on:
   each person's Notion token stays in their own browser and comes along with every call.
   Set two values under Settings > Variables and Secrets, never in this file:
   NOTION_CLIENT_ID (text) and NOTION_CLIENT_SECRET (secret).

   It also adds up anonymous usage counts (optional): /count takes them, /stats shows them.
   For that, bind a D1 database under the name DB and set the secret STATS_KEY (12 characters or more).
   What is kept: day, app, feature, how many times, and for page openings the country. No IP address, no ID, no text.

   /ask takes the feedback form: the words go to a Google Form, which mails its owner, and are not kept here.
   A screenshot is kept in the same database for 90 days, under a link only the form's owner gets. */
const SITE = 'https://khkhh123.github.io';
const BACK = SITE + '/kh_notebook/notion.html';
const API = 'https://api.notion.com/v1/';
const VERSION = '2025-09-03';
const ALLOWED = /^(search|users\/me|(pages|blocks|databases|data_sources|file_uploads)(\/[A-Za-z0-9_\-\/]*)?)$/;

const APPS = ['notebook', 'tree', 'flipback'];
const EVENTS = {
  open: '열기', phone: '휴대폰에서 열기', sample: '예시 논문 열기', mail: '내 메일로 주소 보내기', ask: '의견 보내기', beside: '나란히 화면에서 열기', drive: 'Drive 저장 켜기', drive_open: 'Drive에서 열기',
  memo: '단어 메모', fold: '접기', color: '글자 색', columns: '다단', image: '그림', table: '표', math: '수식',
  page_new: '새 페이지', book_new: '새 노트북', backup: '백업 저장', restore: '백업 불러오기', notion: '노션으로 보내기', pdf: 'PDF (노트: 추출, 뷰어: 열기)',
  number: '숫자 목차', link: '노트 링크', tree_view: '구조 보기', pair: 'PDF pair', spot: '논문 위치 연결', spot_look: '연결한 위치 보기',
  skim: 'Space로 넘겨 보기', skim_stay: 'Space로 넘기다 머물기', strip: '아래 띠로 넘겨 보기', strip_stay: '아래 띠에서 머물기',
  finger: '손가락 끼우기', finger_look: '끼운 쪽 보기', finger_look_stay: '끼운 쪽에 머물기', note: '메모지', mode_one: '한 쪽', mode_two: '두 쪽', mode_width: '폭 맞춤'
};
const day = (back = 0) => new Date(Date.now() + 9 * 36e5 - back * 864e5).toISOString().slice(0, 10); /* Korean time */
const TABLE = 'CREATE TABLE IF NOT EXISTS counts (day TEXT, app TEXT, event TEXT, country TEXT, n INTEGER, PRIMARY KEY (day, app, event, country))';
/* the same totals by hour, for the graph: only openings and papers, without the country, for 60 days */
const hour = (back = 0) => new Date(Date.now() + 9 * 36e5 - back * 36e5).toISOString().slice(0, 13);
const HOURS = 'CREATE TABLE IF NOT EXISTS hours (hour TEXT, app TEXT, event TEXT, n INTEGER, PRIMARY KEY (hour, app, event))', HOURLY = ['open', 'phone', 'pdf', 'sample'];

async function count(req, env) {
  if (req.method !== 'POST' || req.headers.get('Origin') !== SITE) return new Response('not allowed', { status: 403 });
  const ok = new Response(null, { status: 204 });
  if (!env.DB) return ok;
  const text = await req.text();
  let v;
  try { v = text.length < 2000 && JSON.parse(text); } catch { return ok; }
  if (!v || !APPS.includes(v.app) || !v.c || typeof v.c !== 'object') return ok;
  const cc = String(req.cf && req.cf.country || ''), rows = Object.entries(v.c).filter(([k, n]) => Object.hasOwn(EVENTS, k) && Number.isInteger(n) && n > 0).map(([k, n]) => [k, k === 'open' ? 1 : Math.min(n, 500)]);
  if (!rows.length) return ok;
  const put = () => env.DB.batch(rows.map(([k, n]) => env.DB.prepare('INSERT INTO counts VALUES (?1, ?2, ?3, ?4, ?5) ON CONFLICT DO UPDATE SET n = n + ?5').bind(day(), v.app, k, k === 'open' && /^[A-Z]{2}$/.test(cc) ? cc : '', n)).concat(rows.filter(([k]) => HOURLY.includes(k)).map(([k, n]) => env.DB.prepare('INSERT INTO hours VALUES (?1, ?2, ?3, ?4) ON CONFLICT DO UPDATE SET n = n + ?4').bind(hour(), v.app, k, n))));
  try { await put(); } catch { try { await env.DB.batch([env.DB.prepare(TABLE), env.DB.prepare(HOURS)]); await put(); } catch { /* a lost count is no harm */ } }
  return ok;
}

const FORM = 'https://docs.google.com/forms/d/e/1FAIpQLSdCpXZ4gsGAV2F2Fxtok7ON1rZveMecVkYbyOE2pEPf_BV_4g/formResponse';
const SHOTS = 'CREATE TABLE IF NOT EXISTS shots (id TEXT PRIMARY KEY, day TEXT, img BLOB)';
async function ask(req, env) {
  const out = (o, status = 200) => Response.json(o, { status, headers: { 'Access-Control-Allow-Origin': SITE, 'Cache-Control': 'no-store' } });
  if (req.method !== 'POST' || req.headers.get('Origin') !== SITE) return new Response('not allowed', { status: 403 });
  if (!env.DB || Number(req.headers.get('Content-Length')) > 2e6) return out({ error: 'size' }, 413);
  let f;
  try { f = await req.formData(); } catch { return out({ error: 'form' }, 400); }
  const clean = (k, n) => String(f.get(k) || '').trim().slice(0, n), text = clean('text', 4000), mail = clean('mail', 200), shot = f.get('shot');
  if (!text) return out({ error: 'empty' }, 400);
  await env.DB.batch([env.DB.prepare(TABLE), env.DB.prepare(SHOTS)]);
  /* at most 60 a day, so nobody can flood the mailbox or fill the database */
  const now = await env.DB.prepare("INSERT INTO counts VALUES (?1, 'tree', 'ask', '', 1) ON CONFLICT DO UPDATE SET n = n + 1 RETURNING n").bind(day()).first();
  if (now.n > 60) return out({ error: 'full' }, 429);
  let link = '';
  if (shot && typeof shot !== 'string' && shot.size) {
    const b = new Uint8Array(await shot.arrayBuffer());
    if (b.length > 15e5 || b[0] !== 0xFF || b[1] !== 0xD8 || b[2] !== 0xFF) return out({ error: 'image' }, 400);
    const id = [...crypto.getRandomValues(new Uint8Array(16))].map(x => x.toString(16).padStart(2, '0')).join('');
    await env.DB.batch([env.DB.prepare('DELETE FROM shots WHERE day < ?1').bind(day(90)), env.DB.prepare('INSERT INTO shots VALUES (?1, ?2, ?3)').bind(id, day(), b.buffer)]);
    link = '\n\n[스크린샷, 90일 보관] ' + new URL(req.url).origin + '/shot/' + id;
  }
  const r = await fetch(FORM, { method: 'POST', body: new URLSearchParams({ 'entry.116539335': text + link, 'entry.1556680243': mail }) }).catch(() => null);
  return r && r.ok && !/closedform/.test(r.url) ? out({ ok: 1 }) : out({ error: 'forward' }, 502);
}
async function shot(id, env) {
  const r = /^[0-9a-f]{32}$/.test(id) && env.DB && await env.DB.prepare('SELECT img FROM shots WHERE id = ?1 AND day >= ?2').bind(id, day(90)).first().catch(() => null);
  return r ? new Response(new Uint8Array(r.img), { headers: { 'Content-Type': 'image/jpeg', 'X-Content-Type-Options': 'nosniff', 'X-Robots-Tag': 'noindex', 'Cache-Control': 'private, no-store' } }) : new Response('not found', { status: 404 });
}

/* One bar for each hour or day, PC below and phone above. Touch, hover or the arrow keys read a bar out */
function bars(title, cols, every, note = '') {
  const max = Math.max(4, ...cols.map(c => c.pc + c.phone + c.mix)), step = [1, 2, 5, 10, 20, 25, 50, 100, 200, 250, 500, 1000, 2500, 5000].find(x => max / x <= 4) || Math.ceil(max / 4), top = Math.ceil(max / step) * step;
  const say = c => c.tip + ': 열기 ' + (c.pc + c.phone + c.mix) + (c.mix ? '' : ' (PC ' + c.pc + ', 휴대폰 ' + c.phone + ')') + ' · 논문 ' + c.paper;
  const seg = (k, n) => n ? '<i class="' + k + '" style="height:' + n / top * 100 + '%"></i>' : '';
  const key = '<p class="key"><i class="pc"></i>PC <i class="ph"></i>휴대폰' + (cols.some(c => c.mix) ? ' <i class="mx"></i>구분 전' : '') + '</p>';
  let grid = '';
  for (let y = 0; y <= top; y += step) grid += '<b style="bottom:' + y / top * 100 + '%"><span>' + y + '</span></b>';
  return '<section><h2>' + title + '</h2>' + key + '<p class="read" aria-live="polite">막대를 누르면 숫자가 나옵니다.' + note + '</p><div class="plot" tabindex="0" role="group" aria-label="' + title + '. 좌우 화살표로 읽기">' + grid + '<div class="cols">' + cols.map(c => '<div data-s="' + say(c) + '">' + seg('ph', c.phone) + seg('pc', c.pc) + seg('mx', c.mix) + '</div>').join('') + '</div></div><div class="ax">' + cols.map((c, i) => '<div>' + (every(c, i) ? '<span>' + c.label + '</span>' : '') + '</div>').join('') + '</div><details><summary>표로 보기</summary><table><tr><th>때</th><th>PC</th><th>휴대폰</th><th>논문</th></tr>' + (cols.filter(c => c.pc + c.phone + c.mix + c.paper).reverse().map(c => '<tr><td>' + c.tip + '</td><td>' + (c.mix ? '합계 ' + c.mix : c.pc) + '</td><td>' + (c.mix ? '' : c.phone) + '</td><td>' + c.paper + '</td></tr>').join('') || '<tr><td>아직 없습니다.</td></tr>') + '</table></details></section>';
}
const LOOK = ':root{--pc:light-dark(#257de0,#338ced);--ph:light-dark(#f47230,#e76624);--mx:light-dark(#999,#777);--dim:light-dark(#666,#9c9c9c);--grid:light-dark(#e7e7e7,#303030);background:light-dark(#fff,#191919);color:light-dark(#191919,#efefef)}section{margin:0 0 32px}section h2{margin-bottom:2px}.key,.read{margin:0;font-size:14px;color:var(--dim)}.read{min-height:1.6em;color:inherit;font-variant-numeric:tabular-nums}.key i{display:inline-block;width:10px;height:10px;border-radius:2px;margin-right:4px}.key i+i,.key i:not(:first-child){margin-left:10px}i.pc{background:var(--pc)}i.ph{background:var(--ph)}i.mx{background:var(--mx)}.plot{position:relative;height:180px;margin:12px 0 0 30px;touch-action:pan-y;outline-offset:4px}.plot b{position:absolute;left:0;right:0;border-top:1px solid var(--grid)}.plot b span{position:absolute;right:calc(100% + 6px);top:-.8em;font:12px/1.6 system-ui;color:var(--dim)}.cols{position:absolute;inset:0;display:flex}.cols>div{flex:1;min-width:0;padding:0 1px;display:flex;flex-direction:column;justify-content:flex-end;align-items:center;gap:0}.cols>div.on{background:light-dark(#0001,#fff2)}.cols i{display:block;width:100%;max-width:24px;box-sizing:border-box;border-top:2px solid light-dark(#fff,#191919);background-clip:padding-box}.cols i:first-child{border-top:0;border-radius:3px 3px 0 0}.ax{display:flex;margin:4px 0 8px 30px;height:20px;font-size:12px;color:var(--dim)}.ax div{flex:1;min-width:0;display:flex;justify-content:center}.ax span{white-space:nowrap}summary{cursor:pointer;font-size:14px;color:var(--dim)}';
const READ = '<script>document.querySelectorAll("section").forEach(s=>{const p=s.querySelector(".plot"),c=[...s.querySelectorAll(".cols>div")],r=s.querySelector(".read");let n=-1;const go=i=>{i=Math.max(0,Math.min(c.length-1,i));if(i===n)return;c[n]&&c[n].classList.remove("on");n=i;c[n].classList.add("on");r.textContent=c[n].dataset.s};const at=e=>{const b=p.getBoundingClientRect();go(Math.floor((e.clientX-b.left)/b.width*c.length))};p.addEventListener("pointermove",at);p.addEventListener("pointerdown",at);p.addEventListener("keydown",e=>{const d={ArrowLeft:-1,ArrowRight:1}[e.key];if(d){e.preventDefault();go(n<0?c.length-1:n+d)}})})</scr' + 'ipt>';

async function stats(req, env) {
  const page = (body, status = 200) => new Response('<!DOCTYPE html><html lang="ko"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>사용 횟수</title><style>:root{color-scheme:light dark}body{font:15px/1.6 system-ui,sans-serif;max-width:860px;margin:32px auto;padding:0 20px}table{border-collapse:collapse;margin:8px 0 28px}td,th{border-bottom:1px solid #8885;padding:4px 14px 4px 0;text-align:left}td+td,th+th{text-align:right;font-variant-numeric:tabular-nums}input,button{font:inherit;padding:6px 10px}</style>' + body, { status, headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' } });
  const form = '<h1>사용 횟수</h1><form method="post"><input type="password" name="key" aria-label="STATS_KEY" placeholder="STATS_KEY" autocomplete="current-password" autofocus> <button>보기</button></form>';
  if (!env.DB) return page('<p>D1 데이터베이스가 아직 연결되지 않았습니다 (이름: DB).</p>');
  if (!env.STATS_KEY || env.STATS_KEY.length < 12) return page('<p>STATS_KEY를 12자 이상으로 넣어 주세요.</p>');
  if (req.method !== 'POST') return page(form);
  if ((await req.formData()).get('key') !== env.STATS_KEY) return page(form + '<p>맞지 않습니다.</p>', 403);
  await env.DB.batch([env.DB.prepare(TABLE), env.DB.prepare(HOURS), env.DB.prepare('DELETE FROM hours WHERE hour < ?1').bind(hour(60 * 24))]);
  const q = async (sql, ...a) => (await env.DB.prepare(sql).bind(...a).all()).results, from = day(29);
  const table = (head, rows) => rows.length ? '<table><tr>' + head.map(h => '<th>' + h + '</th>').join('') + '</tr>' + rows.map(r => '<tr>' + r.map(c => '<td>' + c + '</td>').join('') + '</tr>').join('') + '</table>' : '<p>아직 없습니다.</p>';
  const grid = (rows, key, name) => [...new Set(rows.map(r => r[key]))].map(k => [name(k), ...APPS.map(a => (rows.find(r => r[key] === k && r.app === a) || { n: 0 }).n)]);
  const ev = await q("SELECT event, app, SUM(n) n FROM counts WHERE day >= ?1 GROUP BY event, app ORDER BY n DESC", from);
  const co = await q("SELECT country, app, SUM(n) n FROM counts WHERE day >= ?1 AND event = 'open' GROUP BY country, app ORDER BY n DESC", from);
  const da = await q("SELECT day, app, SUM(n) n FROM counts WHERE day >= ?1 AND event = 'open' GROUP BY day, app ORDER BY day DESC", from);
  /* the side-by-side page opens as tree and flipback at once, so it is counted by its note side; papers open in flipback */
  const pick = (rows, k, v) => { const g = (a, e) => (rows.find(r => r[k] === v && r.app === a && r.event === e) || { n: 0 }).n, open = g('tree', 'open'), phone = Math.min(open, g('tree', 'phone')); return { open, phone, paper: g('flipback', 'pdf') + g('flipback', 'sample') }; };
  const hr = await q("SELECT hour, app, event, n FROM hours WHERE hour >= ?1", hour(47));
  const dd = await q("SELECT day, app, event, SUM(n) n FROM counts WHERE day >= ?1 GROUP BY day, app, event", from);
  const nice = d => Number(d.slice(5, 7)) + '월 ' + Number(d.slice(8, 10)) + '일';
  const perHour = Array.from({ length: 48 }, (_, i) => { const h = hour(47 - i), x = pick(hr, 'hour', h), t = Number(h.slice(11)); return { ...x, t, pc: x.open - x.phone, mix: 0, label: t ? t + '시' : nice(h), tip: nice(h) + ' ' + t + '시' }; });
  const perDay = Array.from({ length: 30 }, (_, i) => { const d = day(29 - i), x = pick(dd, 'day', d), old = d < '2027-01-02'; return { ...x, pc: old ? 0 : x.open - x.phone, phone: old ? 0 : x.phone, mix: old ? x.open : 0, label: Number(d.slice(5, 7)) + '/' + Number(d.slice(8, 10)), tip: nice(d) }; });
  const first = await env.DB.prepare('SELECT MIN(hour) h FROM hours').first(), since = first && first.h > hour(47) ? ' ' + nice(first.h) + ' ' + Number(first.h.slice(11)) + '시부터 기록했습니다.' : '';
  const graphs = '<style>' + LOOK + '</style>' + bars('시간별 (최근 48시간)', perHour, c => c.t % 6 === 0, since) + bars('날짜별 (최근 30일)', perDay, (c, i) => (29 - i) % 7 === 0);
  const land = c => { try { return c ? new Intl.DisplayNames(['ko'], { type: 'region' }).of(c) : '모름'; } catch { return c; } };
  return page('<h1>사용 횟수</h1><p>' + from + ' – ' + day() + ' (최근 30일, 한국 시간). 사람 수가 아니라 횟수입니다.</p>' + graphs + '<h2>기능별</h2>' + table(['기능', ...APPS], grid(ev, 'event', k => EVENTS[k] || k)) + '<h2>나라별 열기</h2>' + table(['나라', ...APPS], grid(co, 'country', land)) + '<h2>날짜별 열기</h2>' + table(['날짜', ...APPS], grid(da, 'day', d => d)) + READ);
}

const back = o => Response.redirect(BACK + '#' + new URLSearchParams(o), 302);

export default {
  async fetch(req, env) {
    const url = new URL(req.url), here = url.origin + '/callback';

    if (url.pathname === '/') return new Response('kh_notebook Notion relay: ' + (env.NOTION_CLIENT_ID && env.NOTION_CLIENT_SECRET ? 'ready' : 'the two Notion values are not set yet'));

    if (url.pathname === '/count') return count(req, env);
    if (url.pathname === '/stats') return stats(req, env);
    if (url.pathname === '/ask') return ask(req, env);
    if (url.pathname.startsWith('/shot/')) return shot(url.pathname.slice(6), env);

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
