/* Keeps every record in this browser and, when the keeper connects their own GitHub account,
   also in one secret gist of theirs. Each document carries the time it last changed, so two
   devices can be put together document by document: the later change wins. */
const LOCAL = (() => {
  const KEY = 'snake-log', HUB = 'snake-hub', FILE = 'snake-log.json', API = 'https://api.github.com';
  const read = (k) => { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } };
  const L = { ok: true, onlost: null, onhub: null };
  let docs = {}, at = {}; const subs = [];
  /* ---- only known shapes come in, whether from a file, a pasted text or the gist ---- */
  const str = (v, n) => String(v ?? '').slice(0, n), num = (v, a, b, d = 0) => v !== null && v !== '' && Number.isFinite(+v) ? Math.min(b, Math.max(a, +v)) : d, one = (v, list, d) => list.includes(v) ? v : d;
  const DAY = /^\d{4}-\d\d-\d\d$/, MIN = /^\d{4}-\d\d-\d\dT\d\d:\d\d$/, date = (v) => DAY.test(v) ? v : '';
  const KIND = ['먹이', '탈피', '배변', '무게', '온습도', '청소', '핸들링', '메모'], NUMS = ['g', 'cm', 'hot', 'cool', 'hum', 'min', 'calm', 'count'];
  const SHAPE = {
    snakes: (d) => ({ name: str(d.name, 10) || '새 뱀', species: one(d.species, [...Object.keys(DRESS.SET), 'etc'], 'etc'), kindName: str(d.kindName, 20), sex: one(d.sex, ['', '수컷', '암컷'], ''), morph: str(d.morph, 60), home: str(d.home, 40), scene: one(d.scene, ['branch', 'cave', 'tub'], 'cave'), look: DRESS.fix(d.look || DRESS.preset(d.species)), bg: DRESS.hex(d.bg, '#f0b765'), len: num(d.len, 8, 30, 16), w: num(d.w, 5, 18, 11), order: num(d.order, 0, 1e6, 99), ageM: num(d.ageM, 0, 1200), ageOn: date(d.ageOn), ageUnit: one(d.ageUnit, ['개월', '살'], '개월'), arrived: date(d.arrived), feedDays: num(d.feedDays, 0, 400) }),
    logs: (d) => { if (!KIND.includes(d.kind) || !MIN.test(d.at) || !/^[\w-]{1,80}$/.test(d.snake)) return null; const x = {}; for (const [k, v] of Object.entries(d.data && typeof d.data === 'object' ? d.data : {}).slice(0, 12)) { if (!/^[a-z]{1,10}$/.test(k)) continue; x[k] = NUMS.includes(k) ? num(v, 0, 1e6) : typeof v === 'boolean' ? v : Array.isArray(v) ? v.slice(0, 12).map((q) => str(q, 30)) : str(v, 40); } return { snake: d.snake, kind: d.kind, at: d.at, date: d.at.slice(0, 10), data: x, memo: str(d.memo, 2000), by: 'me', ts: num(d.ts, 0, 1e14), ...(d.noTime ? { noTime: true } : {}) }; },
    stock: (d) => MIN.test(d.at) && d.prey ? { prey: str(d.prey, 40), n: num(d.n, 0, 9999), at: d.at, ts: num(d.ts, 0, 1e14) } : null,
    deco: (d) => ({ items: (Array.isArray(d.items) ? d.items : []).slice(0, 60).filter((q) => q && /^[\w:가-힣-]{1,60}$/.test(q.k)).map((q) => ({ k: q.k, x: num(q.x, 0, 1, 0.5), y: num(q.y, 0, 60, 0.2), r: num(q.r, -360, 360), s: num(q.s, 0.5, 2.6, 1) })), note: str(d.note, 400) }),
    palette: (d) => ({ colors: (Array.isArray(d.colors) ? d.colors : []).map((c) => DRESS.hex(c, '')).filter(Boolean).slice(0, 40) })
  };
  const PATH = /^(snakes|logs|stock|deco|palette)\/[\w-]{1,80}$/;
  L.check = (x) => {
    if (!x || x.app !== 'snake-log' || typeof x.docs !== 'object' || !x.docs) return null;
    const out = { app: 'snake-log', v: 1, docs: {}, at: {} };
    for (const [p, d] of Object.entries(x.docs)) { const m = PATH.exec(p); if (!m || !d || typeof d !== 'object') continue; const y = SHAPE[m[1]](d); if (y) { out.docs[p] = y; out.at[p] = num(x.at?.[p], 0, Date.now() + 864e5, 1); } }
    for (const [p, t] of Object.entries(x.at || {})) if (PATH.test(p) && !(p in x.docs)) out.at[p] = num(t, 0, Date.now() + 864e5, 1); // deleted since
    return out;
  };
  L.dump = () => ({ app: 'snake-log', v: 1, docs, at });
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(L.dump())); L.ok = true; return true; } catch { if (L.ok) { L.ok = false; L.onlost?.(); } return false; } };
  /* ---- the small part of a document database that the app uses ---- */
  const doc = (p) => ({ id: p.split('/')[1], data: () => JSON.parse(JSON.stringify(docs[p])) });
  const run = (q) => { let d = Object.keys(docs).filter((p) => p.startsWith(q.c + '/')).map(doc); if (q.o) d.sort((a, b) => (a.data()[q.o] < b.data()[q.o] ? -1 : 1) * (q.dir === 'desc' ? -1 : 1)); return { docs: d.slice(0, q.n || 1e5), metadata: { fromCache: false } }; };
  const fire = (cols) => subs.forEach((s) => { if (!cols || cols.has(s.q.c)) s.f(run(s.q)); });
  const Q = (q) => ({ orderBy: (o, dir) => Q({ ...q, o, dir }), limit: (n) => Q({ ...q, n }), onSnapshot: (f) => { subs.push({ q, f }); setTimeout(() => f(run(q)), 0); } });
  const touch = (p, d) => { if (d) docs[p] = JSON.parse(JSON.stringify(d)); else delete docs[p]; at[p] = Math.max(Date.now(), (at[p] || 0) + 1); const ok = save(); fire(new Set([p.split('/')[0]])); later(); if (!ok && !hub) throw new Error('not saved'); };
  L.db = { collection: (c) => Q({ c }), doc: (p) => ({ set: async (d) => touch(p, d), update: async (d) => { if (!docs[p]) throw new Error('gone'); touch(p, { ...docs[p], ...d }); }, delete: async () => touch(p, null) }) };
  L.load = (x) => { const now = Date.now(), t = {}; Object.keys({ ...at, ...x.docs }).forEach((p) => { t[p] = Math.max(now, (at[p] || 0) + 1); }); docs = x.docs; at = t; save(); fire(); later(); };
  /* ---- GitHub: one secret gist in the keeper's own account ---- */
  let hub = read(HUB), timer = 0, going = null, again = false;
  L.hub = { state: hub ? 'idle' : 'off', get login() { return hub?.login || ''; }, get last() { return hub?.last || 0; } };
  const say = (s) => { L.hub.state = s; L.onhub?.(); };
  /* The connection is kept in two places. Only "연결 끊기" ends it: that leaves the word null behind, so a missing entry
     (storage full, cleared by another page of this address) is known to be an accident and is put right from the second copy. */
  const vault = (mode, f) => new Promise((res) => { try { const q = indexedDB.open('snake-hub', 1); q.onupgradeneeded = () => q.result.createObjectStore('k'); q.onerror = q.onblocked = () => res(null); q.onsuccess = () => { try { const t = q.result.transaction('k', mode), x = f(t.objectStore('k')); t.oncomplete = () => { q.result.close(); res(x?.result ?? null); }; t.onerror = t.onabort = () => { q.result.close(); res(null); }; } catch { res(null); } }; } catch { res(null); } });
  const keepHub = () => { try { localStorage.setItem(HUB, JSON.stringify(hub)); } catch { /* the second copy still holds it */ } const h = hub && { ...hub }; return vault('readwrite', (k) => { h ? k.put(h, 'hub') : k.delete('hub'); }); };
  const lost = () => { try { return localStorage.getItem(HUB) === null; } catch { return true; } };
  const found = (h) => { if (hub || !h || typeof h.token !== 'string' || !lost()) return; hub = h; keepHub(); say('idle'); L.hub.sync(); };
  async function api(path, opt = {}, token = hub?.token) {
    const r = await fetch(API + path, { ...opt, cache: 'no-store', headers: { Accept: 'application/vnd.github+json', Authorization: 'Bearer ' + token, ...(opt.body ? { 'Content-Type': 'application/json' } : {}) } });
    if (!r.ok) { const e = new Error('github ' + r.status); e.status = r.status; throw e; } return r;
  }
  const body = () => JSON.stringify({ files: { [FILE]: { content: JSON.stringify(L.dump()) } } });
  async function find(token) { for (let p = 1; p < 11; p++) { const l = await (await api('/gists?per_page=100&page=' + p, {}, token)).json(), g = l.find((x) => x.files?.[FILE]); if (g) return g.id; if (l.length < 100) return ''; } return ''; }
  async function round() { // read theirs, put the two together, send back what is new
    if (!hub.gist) hub.gist = await find(hub.token);
    let theirs = null;
    if (hub.gist) { try { const f = (await (await api('/gists/' + hub.gist)).json()).files?.[FILE]; if (f) { const text = f.truncated ? await (await fetch(f.raw_url, { cache: 'no-store' })).text() : f.content; try { theirs = L.check(JSON.parse(text)); } catch { theirs = null; } if (!theirs && text.trim()) { const e = new Error('unreadable'); e.status = 422; throw e; } } } catch (e) { if (e.status !== 404) throw e; hub.gist = ''; } }
    const cols = new Set(); let mine = !theirs;
    if (theirs) for (const p of new Set([...Object.keys(at), ...Object.keys(theirs.at)])) { const a = at[p] || 0, b = theirs.at[p] || 0; if (b > a) { if (theirs.docs[p]) docs[p] = theirs.docs[p]; else delete docs[p]; at[p] = b; cols.add(p.split('/')[0]); } else if (a > b) mine = true; }
    if (cols.size) { save(); fire(cols); }
    if (mine) { if (hub.gist) await api('/gists/' + hub.gist, { method: 'PATCH', body: body() }); else hub.gist = (await (await api('/gists', { method: 'POST', body: JSON.stringify({ ...JSON.parse(body()), public: false, description: '뱀 사육 기록장 (앱이 저절로 고쳐요)' }) })).json()).id; }
    hub.last = Date.now(); keepHub();
  }
  L.hub.sync = () => { // one round at a time; a change made meanwhile gets a round of its own
    if (!hub) return Promise.resolve(false); if (going) { again = true; return going; } clearTimeout(timer); say('busy');
    going = round().then(() => { say('idle'); return true; }, (e) => { if (hub) say(e.status === 401 ? 'key' : e.status === 403 ? 'busyhub' : e.status === 422 ? 'odd' : 'away'); return false; }).finally(() => { going = null; if (again) { again = false; later(); } }); return going;
  };
  function later() { if (!hub) return; clearTimeout(timer); timer = setTimeout(L.hub.sync, 2500); }
  L.hub.connect = async (token) => { const who = (await (await api('/user', {}, token)).json()).login, gist = await find(token); hub = { token, login: String(who).slice(0, 40), gist, last: 0 }; keepHub(); if (!await L.hub.sync()) { const s = L.hub.state; hub = null; keepHub(); say('off'); const e = new Error(s); e.state = s; throw e; } };
  L.hub.leave = () => { hub = null; clearTimeout(timer); keepHub(); say('off'); };
  /* ---- start, and a second tab of the same browser ---- */
  const first = read(KEY); if (first) { const x = L.check(first); if (x) { docs = x.docs; at = x.at; } }
  try { localStorage.setItem('snake-try', '1'); localStorage.removeItem('snake-try'); } catch { L.ok = false; }
  try { navigator.storage?.persist?.(); } catch { /* not offered */ }
  addEventListener('storage', (e) => { if (e.key === KEY && e.newValue) { const x = L.check(JSON.parse(e.newValue)); if (x) { docs = x.docs; at = x.at; fire(); } } if (e.key === HUB) { if (e.newValue === null) { if (hub) keepHub(); return; } hub = read(HUB); say(hub ? 'idle' : 'off'); } if (e.key === null && hub) { save(); keepHub(); } });
  addEventListener('online', () => L.hub.sync());
  document.addEventListener('visibilitychange', () => { if (!document.hidden || timer) L.hub.sync(); });
  if (hub) { setTimeout(L.hub.sync, 300); keepHub(); } else if (lost()) vault('readonly', (k) => k.get('hub')).then(found);
  return L;
})();
