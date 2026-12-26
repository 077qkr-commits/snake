/* 뱀 사육 기록장. Everything is kept in this browser only (store.js). */
{
const $ = (i) => document.getElementById(i);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => '&#' + c.charCodeAt(0) + ';');
const pad = (n) => String(n).padStart(2, '0');
const ymd = (d) => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
const stamp = (d = new Date()) => ymd(d) + 'T' + pad(d.getHours()) + ':' + pad(d.getMinutes());
const today = () => ymd(new Date());
const day = (s) => new Date(String(s).slice(0, 10) + 'T12:00');
const gap = (a, b) => Math.round((day(b) - day(a)) / 864e5);
const plus = (s, n) => { const d = day(s); d.setDate(d.getDate() + n); return ymd(d); };
const md = (s) => { const d = day(s); return (d.getMonth() + 1) + '월 ' + d.getDate() + '일'; };
const sl = (s) => { const d = day(s); return (d.getMonth() + 1) + '/' + d.getDate(); };
const ago = (n) => n === 0 ? '오늘' : n === 1 ? '어제' : n + '일 전';
const num = (v) => { const n = parseFloat(v); return Number.isFinite(n) && n > 0 ? n : null; };
const store = { get(k) { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } }, set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* private mode */ } } };

/* ---------- what the numbers rest on ---------- */
const RAT = ['갓핑키', '핑키', '퍼지', '하퍼', '하퍼(특)', '소', '소(특)', '중', '대', '특대'].map((n) => ['래트 ' + n]);
const MOUSE = ['갓핑키', '핑키', '퍼지', '하퍼', '소', '중', '대', '특대', '왕특대'].map((n) => ['마우스 ' + n]);
const OTHER = ['병아리', '메추리'];
const EGGS = ['핀치알', '메추리알', '달걀'], isEgg = (p) => /(알|달걀)$/.test(p || ''), amount = (p, n) => n + (isEgg(p) ? '개' : '마리');
const NAMES = { ball: '볼파이톤', hog: '호그노즈', corn: '콘스네이크', rat: '랫스네이크', king: '킹스네이크', milk: '밀크스네이크', boa: '보아', sand: '샌드보아', egg: '에그이터', etc: '그 밖의 뱀' };
const kindName = (s) => s.species === 'etc' && s.kindName || NAMES[s.species];
const KINDS = ['먹이', '탈피', '배변', '무게', '온습도', '청소', '핸들링', '메모'];
// What the screen calls each kind. The stored names (KINDS) never change. Health words (토함, 피 섞임, 물림, 병원) stay plain on purpose.
const SAY = { 먹이: '냠냠', 탈피: '새 옷', 배변: '화장실', 무게: '몸무게', 온습도: '방 날씨', 청소: '집 청소', 핸들링: '손산책', 메모: '메모' };

/* ---------- state ---------- */
let S = { cal: store.get('snake-cal') || 'body', month: '', day: '', keep: '', view: 'home', id: '', who: '', actor: '', kind: '먹이', d: {}, off: 0, more: 6, open: '', one: '', ice: '', q: '', only: '', big: store.get('snake-big') === true, pk: 0, also: [], all: '', size: false };
let deco = {}, E = null, pick = -1, snakes = [], logs = [], stock = [], db = null, live = {}, undo = null, toastT = 0, ready = false, lastSaved = '';
const sn = (id) => snakes.find((s) => s.id === id);
let byId = null, byOf = null; // logs sorted into one pile per snake, once per change
const of = (id, kind) => { if (byOf !== logs) { byOf = logs; byId = new Map(); logs.forEach((l) => { const p = byId.get(l.snake); if (p) p.push(l); else byId.set(l.snake, [l]); }); } const p = byId.get(id) || []; return kind ? p.filter((l) => l.kind === kind) : p; };
const MANY = 6, many = () => snakes.length > MANY; // past this, small tiles and a finder take over from big cards and rows of buttons
const some = (names, n = 3) => names.length > n + 1 ? names.slice(0, n).join(', ') + ' 외 ' + (names.length - n) + '마리' : names.join(', ');

/* ---------- pixel drawing ---------- */
const older = (s) => DRESS.preset(s.species);
const lookOf = (s) => DRESS.fix(s.look || older(s));
const suit = (s) => DRESS.dressed(lookOf(s)), hue = (s) => { const l = lookOf(s); return { col: l.base, mark: DRESS.mark(l), eye: l.eye }; };
const pals = (s, h = hue(s)) => ({ '#': '#000', o: h.col, '*': h.mark, e: h.eye, v: '#e6d3c8', r: '#e2452f', w: '#fff', y: '#ffd34d', g: '#9fc25a' });
const pix = (rows, pal) => {
  const by = {};
  rows.forEach((r, y) => { for (let x = 0; x < r.length;) { let n = x + 1; while (n < r.length && r[n] === r[x]) n++; if (r[x] !== '.') (by[r[x]] = by[r[x]] || []).push('M' + x + ' ' + y + 'h' + (n - x) + 'v1H' + x + 'z'); x = n; } });
  return Object.entries(by).map(([c, d]) => '<path fill="' + esc(pal[c] || '#000') + '" d="' + d.join('') + '"/>').join('');
};
const body = (s) => { const d = suit(s); return pix(d.rows, d.pal); };
const draws = (d, w) => '<svg aria-hidden="true" width="' + w + '" height="' + Math.round(w * 15 / 18) + '" viewBox="0 0 ' + d.W + ' ' + d.H + '" shape-rendering="crispEdges">' + pix(d.rows, d.pal) + '</svg>';
const sprite = (s, w) => draws(suit(s), w);
// a die-cut sticker: the drawing with a white rim and a flat shadow
const sticker = (rows, pal, w) => {
  const W = rows[0].length, H = rows.length, on = (x, y) => rows[y] && rows[y][x] && rows[y][x] !== '.', rim = [];
  for (let y = -1; y <= H; y++) { let q = ''; for (let x = -1; x <= W; x++) { let t = false; for (let i = -1; i < 2 && !t; i++) for (let j = -1; j < 2; j++) if (on(x + i, y + j)) { t = true; break; } q += t ? 'z' : '.'; } rim.push(q); }
  const under = pix(rim, { z: '#fff' }), dark = pix(rim, { z: '#1b2a3a' });
  return '<svg aria-hidden="true"' + (w ? ' width="' + w + '" height="' + Math.round(w * (H + 3) / (W + 3)) + '"' : '') + ' viewBox="-1 -1 ' + (W + 3) + ' ' + (H + 3) + '" shape-rendering="crispEdges"><g opacity=".2" transform="translate(-.4 -.2)">' + dark + '</g><g transform="translate(-1 -1)">' + under + '</g>' + pix(rows, pal) + '</svg>';
};
const stk = (s, h = hue(s)) => ({ ...STK.pal, '#': '#17332b', o: h.col, '*': h.mark, e: h.eye, v: '#e6d3c8' });
const award = (s, k, w) => { const d = DRESS.dressed(lookOf(s), k); return sticker(d.rows, { ...STK.pal, ...d.pal, '#': '#17332b' }, w); };
const me = (s, w) => { const d = suit(s); return sticker(d.rows, { ...d.pal, '#': '#17332b' }, w); };
const icon = (k, w) => '<svg aria-hidden="true" width="' + w + '" height="' + Math.round(w * 10 / 11) + '" viewBox="0 0 11 10" shape-rendering="crispEdges">' + pix(ART.icon[k], ART.iconPal) + '</svg>';
const scene = (s) => { const c = ART.scene[s.scene] || ART.scene.tub, d = suit(s), w = s.scene === 'branch' ? 40.6 : c.w, k = Math.min(1, (c.h - 1) / d.H), y = Math.max(0.5, c.y + 15 - d.H * k), x = Math.min(c.x, w - d.W * k - 1); return '<svg aria-hidden="true" viewBox="0 0 ' + w + ' ' + c.h + '" shape-rendering="crispEdges">' + c.d + '<g transform="translate(' + x + ' ' + y + ') scale(' + k + ')">' + pix(d.rows, d.pal) + '</g></svg>'; };

/* ---------- reckoning ---------- */
const ageNow = (s) => s.ageM > 0 ? s.ageM + Math.max(0, gap(s.ageOn || today(), today())) / 30.44 : null;
const weigh = (s) => of(s.id, '무게').find((l) => l.data.g > 0);
function ownShed(s) { // the snake's own average, once three sheds are on record
  const done = of(s.id, '탈피').filter((l) => l.data.stage !== '눈 뿌예짐'), gaps = [];
  for (let i = 0; i + 1 < done.length && gaps.length < 4; i++) gaps.push(gap(done[i + 1].date, done[i].date));
  const good = gaps.filter((x) => x > 7); if (good.length < 2) return null;
  const m = good.reduce((x, y) => x + y) / good.length; return { span: [Math.round(m * 0.88), Math.round(m * 1.12)], n: good.length + 1 };
}
function advise(s) { // only what the keeper set: no species tables here
  const pre = live.id === s.id ? live : {}, f = 'feedDays' in pre ? pre.feedDays : s.feedDays;
  return { g: 'g' in pre ? pre.g : weigh(s)?.data.g || null, own: f > 0, feed: f > 0 ? [f, f] : null };
}
const span = (r) => r[0] + '일마다';
function status(s) {
  const r = advise(s), t = today(), f = of(s.id, '먹이'), ate = f.find((l) => l.data.result === 'ate'), last = f[0], o = { r, ate, last, tags: [] };
  o.since = ate ? gap(ate.date, t) : null; o.sick = last && last.data.result === 'regurg';
  o.refused = f.slice(0, ate ? f.indexOf(ate) : f.length).filter((l) => l.data.result === 'refused').length;
  if (o.sick) o.tags.push(['토했어요', 1]); else if (ate && r.feed) { o.next = [plus(ate.date, r.feed[0]), plus(ate.date, r.feed[1])]; o.dd = gap(t, o.next[0]); o.tags.push(o.dd <= 0 ? ['꼬르륵!', 1] : ['냠냠 D-' + o.dd, 0]); }
  const sh = of(s.id, '탈피'); o.shed = sh.find((l) => l.data.stage !== '눈 뿌예짐'); o.prep = sh[0] && sh[0].data.stage === '눈 뿌예짐' && gap(sh[0].date, t) <= 21; if (o.prep) o.tags.push(['새 옷 준비 중', 0]);
  return o;
}
const ACTED = () => [];
const preyText = (d) => esc(d.prey || '먹이') + (d.count > 1 ? ' ' + amount(d.prey, d.count) : '');
function sum(l) {
  const d = l.data || {}, j = (a) => a.filter(Boolean).join(', ');
  switch (l.kind) {
    case '먹이': return d.result === 'ate' ? (d.prey ? esc(d.prey) + ' ' + amount(d.prey, d.count || 1) + ' 먹음' : '먹음 (먹이 종류 모름)') : d.result === 'refused' ? '밥투정' + (d.prey ? ' (' + esc(d.prey) + ')' : '') : '먹은 걸 토함';
    case '탈피': return esc(j([d.stage, d.how]));
    case '배변': return esc(j([d.type, d.state]));
    case '무게': return esc(j([d.g && d.g + 'g', d.cm && d.cm + 'cm']));
    case '온습도': return esc(j([d.hot && '따뜻한 쪽 ' + d.hot + '℃', d.cool && '시원한 쪽 ' + d.cool + '℃', d.hum && '습도 ' + d.hum + '%']));
    case '청소': return esc(j(d.did || []));
    case '핸들링': return esc(j([d.min && d.min + '분', ...(d.acts ? ACTED(d.acts) : d.react || []), d.calm && d.calm + '분 만에 진정', d.bite && '물림']));
    default: return '';
  }
}

/* ---------- saving ---------- */
const newId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
function toast(text, back) { $('toast').firstElementChild.textContent = text; $('toast').lastElementChild.hidden = !back; undo = back || null; $('toast').hidden = false; clearTimeout(toastT); toastT = setTimeout(() => { $('toast').hidden = true; undo = null; }, 7000); }
async function write(fn, ok, back) {
  if (!db) { toast('저장소에 연결되지 않아 저장하지 못했어요'); return false; }
  try { await fn(); if (ok) toast(ok, back); return true; } catch (e) { toast(e && e.code === 'quota_exceeded' ? '저장 공간이 꽉 찼어요' : '저장하지 못했어요. 인터넷 연결을 보고 다시 눌러 주세요'); return false; }
}
const strip = ({ id, ...x }) => x;
const putLog = (id, x, ok) => { x = { ...x, ts: Date.now() }; const old = logs.find((l) => l.id === id); return write(() => db.doc('logs/' + id).set(x), ok, () => write(() => old ? db.doc('logs/' + id).set(strip(old)) : db.doc('logs/' + id).delete(), '되돌렸어요')); };
const dropLog = (id, ok) => { const old = logs.find((l) => l.id === id); return old && write(() => db.doc('logs/' + id).delete(), ok, () => write(() => db.doc('logs/' + id).set(strip(old)), '되돌렸어요')); };

/* ---------- shared bits ---------- */
const sw = (id, on, inner, color) => '<span class="sw" ' + (color ? 'style="--on:' + esc(color) + '" ' : '') + 'data-on="' + on + '"><i>' + inner + '</i></span>';
const toggle = (id, act, on, title, sub, extra = '', color = '') => '<button class="tog" role="switch" id="' + id + '" data-act="' + act + '" aria-checked="' + !!on + '">' + extra + '<span>' + title + (sub ? '<small>' + sub + '</small>' : '') + '</span>' + sw(id, on, '', color) + '</button>';
const opts = (key, list, multi) => '<div class="opts">' + list.map((t, i) => { const c = [].concat(S.d[key] || []); return '<button class="opt" id="o-' + key + i + '" data-act="opt" data-k="' + key + '" data-m="' + (multi ? 1 : '') + '" data-t="' + esc(t) + '" aria-pressed="' + c.includes(t) + '">' + t + '</button>'; }).join('') + '</div>';
const line = (label, inner) => '<div class="line"><span>' + label + '</span>' + inner + '</div>';
const field = (key, unit, ph = '') => '<div class="unit"><input id="i-' + key + '" data-k="' + key + '" type="number" inputmode="decimal" min="0" step="any" value="' + esc(S.d[key] ?? '') + '" placeholder="' + ph + '"><span>' + unit + '</span></div>';
const byWho = () => '';
const FEW = 6; // rows shown before "더 보기"
const brief = (l) => l.kind === '먹이' ? (l.data.result === 'ate' ? preyText(l.data) : sum(l)) : l.kind === '메모' ? esc(l.memo) : SAY[l.kind] + ' ' + sum(l);
function logRow(l, named, when = '') { // one line; a tap opens the time, the memo and the buttons
  const on = S.open === l.id, id = esc(l.id);
  return '<div class="log' + (on ? ' on' : '') + '"><button class="ln" id="l-' + id + '" data-act="open" data-id="' + id + '" aria-expanded="' + on + '"><time>' + when + '</time>' + (l.kind === '먹이' ? preyIcon(l.data.prey, 22) : icon(l.kind in ART.icon ? l.kind : '메모', 22)) + '<span>' + (named && sn(l.snake) ? '<b>' + esc(nick(sn(l.snake))) + '</b> ' : '') + brief(l) + '</span></button>'
    + (on ? '<div class="more-of"><p>' + md(l.date) + (l.noTime ? '' : ' ' + esc(l.at.slice(11))) + byWho(l) + (l.memo && l.kind !== '메모' ? '<br>' + esc(l.memo) : '') + '</p><button data-act="edit" data-id="' + id + '">고치기</button><button data-act="del" data-id="' + id + '">지우기</button></div>' : '') + '</div>';
}
const listOf = (ls, named) => ls.length ? ls.slice(0, S.more).map((l, i, x) => logRow(l, named, i && x[i - 1].date === l.date ? '' : sl(l.date))).join('') + (ls.length > S.more ? '<button class="more" id="more" data-act="more">' + (ls.length - S.more) + '개 더 보기</button>' : S.more > FEW && ls.length > FEW ? '<button class="more" id="more" data-act="fold">접기</button>' : '') : '<p>아직 기록이 없어요.</p>';
const shown = new Map();
const put = (el, html) => { if (shown.get(el) !== html) { fill(el, html); shown.set(el, html); } };
function fill(el, html) { // keeps the focused control across a redraw
  const f = document.activeElement, id = f && el.contains(f) ? f.id : '', pos = id && f.selectionStart;
  shown.delete(el); el.innerHTML = html;
  if (id && $(id)) { $(id).focus({ preventScroll: true }); try { if (pos != null) $(id).setSelectionRange(pos, pos); } catch { /* number field */ } }
}

/* ---------- what the app says ---------- */
const TIP = {
  meal: (o, d) => o.next && o.dd > 0 && !d.id ? '<p class="note">정해 둔 밥때는 ' + md(o.next[0]) + '이에요.</p>' : '', regurg: '계속 토하면 파충류 진료 병원에 가 주세요', sick: '토함', shed: () => '', cloudy: '', stuck: '',
  blood: '<p class="note">파충류 진료 병원에 물어봐 주세요.</p>', weigh: '',
  first: '', start: '냠냠을 기록하고 자기소개에서 밥때를 정하면 할 일이 여기에 떠요.', form: '고치면 바로 저장돼요.', ph: '예: 7'
};

/* ---------- 사육장 ---------- */
function card(s) {
  const o = status(s), tags = o.tags.slice();
  const fed = o.last ? (o.last.data.result === 'ate' ? preyText(o.last.data) : o.last.data.result === 'refused' ? '밥투정' + (o.refused > 1 ? ' ' + o.refused + '번째' : '') : '토함') + ', ' + ago(gap(o.last.date, today())) : '첫 냠냠을 기다려요';
  return '<section class="card ' + (s.scene === 'tub' ? '' : 'dark') + '">' + scene(s) + '<button class="hit" id="h-' + s.id + '" data-act="snake" data-id="' + s.id + '" aria-label="' + esc(s.name) + ' 자세히 보기"></button><div class="who"><h2>' + esc(s.name) + '</h2><p>' + esc(kindName(s)) + (s.home && s.scene !== 'tub' ? ' · ' + esc(s.home) : '') + '</p></div><div class="tags">' + tags.map((t) => '<span class="tag' + (t[1] ? ' hot' : '') + '">' + t[0] + '</span>').join('') + '</div><div class="foot"><p>' + fed + '<br>' + (o.shed ? '새 옷, ' + ago(gap(o.shed.date, today())) : '새 옷 소식은 아직') + '</p><button class="go" id="g-' + s.id + '" data-act="recfor" data-id="' + s.id + '" aria-label="' + esc(s.name) + ' 기록하기">기록</button></div></section>';
}
function chores() {
  const t = today(), out = [];
  snakes.forEach((s) => {
    const o = status(s), u = usual(s), w = weigh(s), fed = todayFeed(s.id);
    if (o.next && o.dd <= 0 && !fed) out.push([s, '꼬르륵!' + (o.since > o.r.feed?.[1] ? ' (' + o.since + '일째 기다림)' : ''), u.prey ? u.prey + ' ' + amount(u.prey, u.count) : '', 'feed', '냠냠 완료']);
  });
  return out;
}
function todo() {
  if (!snakes.length) return '';
  const c = chores(), next = snakes.map((s) => [status(s), s]).filter(([o]) => o.next && o.dd > 0).sort((a, b) => a[0].dd - b[0].dd)[0];
  const head = c.length ? '오늘 집사 할 일' : next ? '오늘은 뒹굴뒹굴' : '이제 시작이에요', sub = c.length ? '' : next ? '다음 냠냠은 ' + md(next[0].next[0]) + ' ' + esc(next[1].name) + '!' : TIP.start;
  return '<section class="todo"><h2>' + head + '</h2>' + (sub ? '<p>' + sub + '</p>' : '') + c.slice(0, S.all === 'todo' ? 999 : c.length > 6 ? 4 : 6).map((x, i) => '<div>' + sprite(x[0], 40) + '<p>' + esc(x[0].name) + ' ' + x[1] + (x[2] ? '<small>' + esc(x[2]) + '</small>' : '') + '</p>' + (x[3] ? '<button id="do-' + i + '" data-act="did" data-id="' + x[0].id + '" data-k="' + x[3] + '">' + x[4] + '</button>' : '') + '</div>').join('') + (c.length > 6 ? '<button class="rest" id="todo-all" data-act="all" data-k="todo">' + (S.all === 'todo' ? '접기' : (c.length - 4) + '개 더 보기') + '</button>' : '') + '</section>';
}
const xid = (n) => 'x' + [...n].map((c) => c.codePointAt(0).toString(36)).join('-'), PREY = [...RAT.map((x) => x[0]), ...MOUSE.map((x) => x[0]), ...OTHER, ...EGGS].map((n) => [xid(n), n]);
const left = (k) => k.n - logs.filter((l) => l.kind === '먹이' && l.data.result === 'ate' && l.data.prey === k.prey && (l.at > k.at || l.at === k.at && (l.ts || 0) > (k.ts || 0))).reduce((n, l) => n + (l.data.count || 1), 0);
// The lunchbox: every size side by side, small to big. A prey name she wrote herself (래트 하퍼) gets its own cell once a snake has eaten it.
const SIZE = ['갓핑키', '핑키', '퍼지', '하퍼', '호퍼', '펍', '위닝', '하퍼(특)', '소', '소(특)', '중', '대', '특대', '왕특대'], word = (n) => n.slice(n.indexOf(' ') + 1), rank = (n) => { const i = SIZE.indexOf(word(n)); return i < 0 ? 99 : i; };
function trays() {
  const known = new Set(PREY.map((p) => p[1])), own = [...new Set([...logs.filter((l) => l.kind === '먹이' && l.data.result === 'ate' && l.data.prey).map((l) => l.data.prey), ...stock.map((k) => k.prey)])].filter((n) => !known.has(n)).map((n) => [xid(n), n]);
  const all = [...PREY, ...own], kind = (n) => n.startsWith('래트 ') ? 0 : n.startsWith('마우스 ') ? 1 : isEgg(n) ? 3 : 2, eggs = snakes.some((s) => s.species === 'egg') || own.some((p) => isEgg(p[1])) || stock.some((k) => isEgg(k.prey)) || logs.some((l) => isEgg(l.data.prey));
  return ['래트', '마우스', '그 밖에', ...(eggs ? ['알'] : [])].map((name, t) => [name, all.filter((p) => kind(p[1]) === t).sort((x, y) => t < 2 ? rank(x[1]) - rank(y[1]) : 0).map(([id, prey]) => {
    const k = stock.find((x) => x.id === id), eat = snakes.filter((s) => usual(s).prey === prey), n = k ? Math.max(0, left(k)) : 0;
    const use = eat.reduce((m, s) => { const f = advise(s).feed; return m + (f ? usual(s).count / ((f[0] + f[1]) / 2) : 0); }, 0), d = k && use ? Math.floor(n / use) : null;
    return { id, prey, t, n, eat, d, low: !!k && eat.length > 0 && (n < 1 || d != null && d < 14) };
  })]);
}
const BIRD = ['...####....', '..#yyyy#...', '.#yy#yyy#..', 'kkyyyyyy##.', '.#yyyyyyyy#', '.#yyysssyy#', '.#yyyysyyy#', '..#yyyyyy#.', '...######..', '...k..k....'];
const EGG = ['...........', '....###....', '...#ooo#...', '..#ooooo#..', '..#oosoo#..', '.#ooooooo#.', '.#osooooo#.', '.#oooooso#.', '..#ooooo#..', '...#####...'];
const preyArt = (p) => isEgg(p) ? [EGG, p === '메추리알' ? { o: '#e9dcc3', s: '#6d4a2f' } : p === '달걀' ? { o: '#f0c79a', s: '#f0c79a' } : { o: '#fffaf0', s: '#fffaf0' }] : /병아리|메추리/.test(p) ? [BIRD, p === '병아리' ? { y: '#f7c948', s: '#e0a526', k: '#e8762c' } : { y: '#b98b5e', s: '#6d4a2f', k: '#8a6a4a' }] : [ART.icon['먹이'], {}];
const preyIcon = (p, w, x = {}) => { const [rows, pal] = preyArt(p); return '<svg aria-hidden="true" width="' + w + '" height="' + Math.round(w * 10 / 11) + '" viewBox="0 0 11 10" shape-rendering="crispEdges">' + pix(rows, { ...ART.iconPal, ...pal, ...x }) + '</svg>'; };
const biteArt = (c) => { const k = rank(c.prey), w = isEgg(c.prey) ? { 핀치알: 20, 달걀: 36 }[c.prey] || 27 : c.t === 2 ? 32 : [18, 21, 24, 28, 28, 29, 30, 31, 33, 35, 37, 39, 41, 42][k] || 30; return preyIcon(c.prey, w, c.t > 1 ? {} : k === 0 || k === 1 ? { g: '#f6bdb8', p: '#e58a94' } : c.t === 1 ? { g: '#d3ab82' } : {}); };
const total = (cs) => cs.reduce((n, c) => n + c.n, 0), lowText = (c) => esc(c.prey) + ' ' + (c.n < 1 ? '없음' : c.d + '일치');
function icebar() {
  const ts = trays(), low = ts.flatMap((t) => t[1]).filter((c) => c.low), some = ts.filter(([, cs]) => total(cs));
  return '<button class="icebar" id="icebar" data-act="go" data-v="food">' + icon('먹이', 30) + '<span>' + (some.length ? some.map(([n, cs]) => n + ' ' + total(cs)).join(' · ') : '냉동 도시락') + '<small' + (low.length ? ' class="low">' + low.slice(0, 2).map(lowText).join(', ') + ', 장 볼 때예요' : '>' + (some.length ? '넉넉해요' : '아직 비어 있어요')) + '</small></span><b>' + (some.length ? '보기' : '채우기') + '</b></button>';
}
const HUBSAY = { idle: '저장됐어요', busy: '저장하는 중이에요…', away: '지금은 깃허브에 닿지 않아요. 연결되면 저절로 저장해요.', busyhub: '깃허브가 잠깐 막혔어요. 조금 뒤 다시 저장해요.', key: '열쇠 기한이 끝났거나 지워졌어요. 새 열쇠로 다시 연결해 주세요. 기록은 이 기기에 그대로 있어요.', odd: '깃허브에 있는 기록을 읽지 못했어요. 덮어쓰지 않고 멈춰 뒀어요.' };
// Saving goes on unseen: the panel stays folded and still, and opens by itself only when the keeper has something to do.
let hubAs = '', aboutOpen = false;
const settled = () => { const s = LOCAL.hub.state; if (s !== 'busy' || !hubAs) hubAs = s === 'busy' ? 'idle' : s; return hubAs; };
const hubBad = () => { const s = settled(); return s === 'key' || s === 'odd' || ((s === 'away' || s === 'busyhub') && LOCAL.hub.last > 0 && Date.now() - LOCAL.hub.last > 864e5); };
const tools = () => {
  const H = LOCAL.hub, t = store.get('snake-backup'), on = H.state !== 'off', d = new Date(H.last), st = settled(), bad = on && hubBad(), open = !on || bad || aboutOpen;
  return '<div class="tools"><button data-act="care" id="t-care">돌봄 쪽지</button><button data-act="dump" id="t-dump">기록 전체 복사</button><button data-act="add" id="add2">새 식구</button></div><section class="about' + (open ? '' : ' shut') + '">' + (on && !bad ? '<button data-act="hubfold" id="h-fold" aria-expanded="' + open + '"><span>내 기록 지키기' + (open ? '' : ' <small>깃허브 연결됨</small>') + '</span><i aria-hidden="true">' + (open ? '접기' : '펼치기') + '</i></button>' : '<h2>내 기록 지키기</h2>')
    + (!open ? '' : on ? '<p>깃허브 <b>' + esc(H.login) + '</b>에 저절로 저장돼요. ' + (st === 'idle' && H.last ? '마지막 저장은 ' + (ymd(d) === today() ? '오늘' : md(ymd(d))) + ' ' + pad(d.getHours()) + ':' + pad(d.getMinutes()) + '이에요.' : HUBSAY[st]) + '</p><div>' + (st === 'key' ? '<button data-act="hub" id="h-re" class="main">다시 연결하기</button>' : '<button data-act="hubnow" id="h-now">지금 저장하기</button>') + '<button data-act="hubout" id="h-out">연결 끊기</button></div><p>백업 파일이 있으면 불러올 수 있어요.</p><div><button data-act="backup" id="b-out">백업하기</button><button data-act="restore" id="b-in">불러오기</button></div>'
      : '<p>지금은 이 기기의 이 브라우저에만 저장돼요. 브라우저 기록을 지우거나 휴대폰을 바꾸면 사라져요. 깃허브에 연결하면 저절로 저장되고, 다른 기기에서도 이어서 쓸 수 있어요.</p><button data-act="hub" id="h-in" class="main">깃허브에 연결하기</button><p>연결하지 않는다면 가끔 백업해 주세요.' + (t ? ' 마지막 백업은 ' + md(t) + '이에요.' : '') + '</p><div><button data-act="backup" id="b-out">백업하기</button><button data-act="restore" id="b-in">불러오기</button></div>')
    + '<small>기록만 하는 앱이라 먹이나 건강에 대한 조언은 하지 않아요. 아파 보이면 파충류 진료 병원에 가 주세요.</small></section>';
};
let hubWas = '';
LOCAL.onhub = () => { if (LOCAL.hub.state === 'busy') return; const now = (LOCAL.hub.state === 'off') + '|' + hubBad() + '|' + settled(); const same = now === hubWas; hubWas = now; if (S.view === 'home' && (aboutOpen || (!same && (now.startsWith('true') || hubBad() || $('h-in') || $('h-re') || !$('h-fold'))))) draw(true); };
function freezer() {
  const ts = trays();
  return '<section class="ice"><p>' + (stock.length ? '먹이면 저절로 줄어요. 밥투정해서 버린 건 칸을 눌러 빼 주세요.' : '칸을 눌러 남은 개수를 넣어 주세요. 그다음부터는 먹이면 저절로 줄어요.') + '</p>'
    + ts.map(([name, cs]) => { const c = cs.find((x) => x.id === S.ice); return '<h2>' + name + '<span>' + total(cs) + (name === '알' ? '개' : '마리') + '</span></h2><div class="tray" style="--n:' + Math.max(5, cs.length > 7 ? Math.ceil(cs.length / 2) : cs.length) + '">' + cs.map((x) => '<button class="cell' + (x.n || x.low ? '' : ' none') + (x.low ? ' low' : '') + '" id="ic-' + x.id + '" data-act="cell" data-id="' + x.id + '" aria-expanded="' + (x === c) + '" aria-label="' + esc(x.prey) + ' ' + amount(x.prey, x.n) + '"><i>' + biteArt(x) + '</i><span>' + esc(x.t < 2 ? word(x.prey) : x.prey) + '</span><b>' + x.n + '</b></button>').join('') + '</div>'
      + (c ? '<div class="count"><p>' + esc(c.prey)
        + '<small' + (c.low ? ' class="low"' : '') + '>' + [c.eat.length ? esc(some(c.eat.map(nick))) + '의 냠냠' : '', c.d == null ? '' : c.n ? '약 ' + c.d + '일치' : '텅 비었어요'].filter(Boolean).join(' · ') + '</small></p><button id="ice-sub" data-act="ice" data-n="-1" aria-label="하나 빼기">−</button><input id="ice-n" type="number" inputmode="numeric" min="0" value="' + c.n + '" aria-label="' + esc(c.prey) + ' 남은 개수"><button id="ice-add" data-act="ice" data-n="1" aria-label="하나 넣기">+</button><button id="ice-ten" data-act="ice" data-n="10" aria-label="열 마리 넣기">+10</button></div>' : ''); }).join('') + '</section>';
}
function food() { if (!typing($('food'))) put($('food'), freezer()); }
const foodToo = () => { if (S.view === 'home' || S.view === 'food') draw(true); };
// Counts show at once and are saved a moment after the last tap, so quick taps are never lost.
const iceWait = {};
const keepIce = (list) => Object.entries(iceWait).reduce((l, [id, w]) => [...l.filter((k) => k.id !== id), { ...w.now, id }], list);
function iceSet(id, n, quiet) {
  const old = stock.find((k) => k.id === id), w = iceWait[id] ||= { was: old ? strip(old) : null }, prey = trays().flatMap((t) => t[1]).find((c) => c.id === id)?.prey;
  if (!prey) { delete iceWait[id]; return; }
  clearTimeout(w.t); w.now = { prey, n: Math.min(9999, Math.max(0, Math.round(n) || 0)), at: stamp(), ts: Date.now() }; stock = keepIce(stock);
  if (!quiet) draw(true);
  w.t = setTimeout(() => iceSave(id), 900);
}
async function iceSave(id) {
  const w = iceWait[id]; if (!w) return;
  clearTimeout(w.t); const sent = w.now, was = w.was;
  const ok = await write(() => db.doc('stock/' + id).set(sent), sent.prey + ' ' + amount(sent.prey, sent.n) + '로 적어 뒀어요', () => write(() => was ? db.doc('stock/' + id).set(was) : db.doc('stock/' + id).delete(), '되돌렸어요'));
  if (w.now !== sent) { if (ok) w.was = sent; return; }
  delete iceWait[id]; if (!ok) stock = [...stock.filter((k) => k.id !== id), ...(was ? [{ ...was, id }] : [])];
  foodToo();
}
function careNote() { // facts only; how to care is the keeper's to write
  const t = snakes.map((s) => { const o = status(s); return ['■ ' + s.name + ' (' + [kindName(s), s.sex, s.home].filter(Boolean).join(', ') + ')', '· 마지막 먹이: ' + (o.ate ? md(o.ate.date) + (o.ate.data.prey ? ' ' + o.ate.data.prey + ' ' + amount(o.ate.data.prey, o.ate.data.count || 1) : '') : '기록 없음') + (o.refused ? ', 그 뒤 거식 ' + o.refused + '번' : ''), '· 다음 먹이: ' + (o.next ? md(o.next[0]) : '정해지지 않음'), '· 탈피: ' + (o.prep ? '지금 준비 중' : o.shed ? '마지막 ' + md(o.shed.date) : '기록 없음'), '· 부탁할 일: '].join('\n'); }).join('\n\n');
  return '뱀 돌봄 쪽지 (' + md(today()) + ' 기준)\n\n' + t + '\n\n■ 모두에게\n· 부탁할 일: \n· 연락처: \n· 파충류 진료 병원: ';
}
const csv = () => ['날짜\t시간\t이름\t종류\t내용\t메모', ...logs.map((l) => [l.date, l.noTime ? '' : l.at.slice(11), sn(l.snake)?.name || l.snake, l.kind, sum(l).replace('밥투정', '거식').replace(/&#(\d+);/g, (_, n) => String.fromCharCode(n)), (l.memo || '').replace(/\s+/g, ' ')].join('\t'))].join('\n');
function paper(title, text) { $('d-title').textContent = title; $('d-text').value = text; $('d-copy').textContent = '복사하기';
  $('d-file').hidden = true;
  $('paper').showModal(); $('d-copy').focus(); $('d-text').scrollTop = 0; }
function home() {
  if (!snakes.length) { $('h-find').hidden = true; put($('herd'), ''); put($('ice'), ready ? tools() : ''); put($('home'), ready ? '<section class="hello">' + ['ball', 'hog', 'corn', 'milk'].map((k) => draws(DRESS.dressed(DRESS.preset(k)), 74)).join('') + '<h2>첫 식구를 데려와 주세요</h2><p>종류를 고르고 옷을 입히면 이 사육장에 나타나요.</p><button class="save" id="add" data-act="add">데려오기</button></section>' : '<p class="lead">불러오는 중이에요…</p>'); return; }
  put($('home'), todo() + icebar()); put($('ice'), tools()); herd();
}
// ---- when there are many: small tiles on shelves, a search box, and a finder to pick from
const found = (s, q) => !q || [s.name, kindName(s), s.morph, s.home].join(' ').toLowerCase().includes(q.trim().toLowerCase());
const tagOf = (s) => { const t = status(s).tags; return t.find((x) => x[1]) || t[0]; };
function shelf(list, act, on = () => false) { // shelved by where they live, once places are shared
  const g = new Map(); list.forEach((s) => { const k = s.home || ''; g.set(k, [...(g.get(k) || []), s]); });
  const heads = g.size > 1 && g.size <= list.length / 2, tile = (s) => { const t = tagOf(s); return '<button class="mi" id="' + act + '-' + s.id + '" data-act="' + act + '" data-id="' + s.id + '" aria-pressed="' + !!on(s) + '">' + sprite(s, 62) + '<span>' + esc(s.name) + '</span><small' + (t?.[1] ? ' class="hot"' : '') + '>' + (t ? t[0] : '&nbsp;') + '</small></button>'; };
  return (heads ? [...g].sort((x, y) => !x[0] - !y[0]) : [['', list]]).map(([k, ls]) => (heads ? '<h3 class="sh">' + esc(k || '사는 곳 안 적음') + '<span>' + ls.length + '마리</span></h3>' : '') + '<div class="mini">' + ls.map(tile).join('') + '</div>').join('');
}
function herd() {
  const big = !many() || S.big; $('h-find').hidden = !many();
  if (many()) {
    const hot = snakes.filter((s) => tagOf(s)?.[1]).length, prep = snakes.filter((s) => status(s).prep).length;
    put($('h-only'), [['', '전체 ' + snakes.length], ['hot', '꼬르륵 ' + hot], ['prep', '새 옷 준비 ' + prep]].map(([k, n]) => '<button id="on-' + k + '" data-act="only" data-k="' + k + '" aria-pressed="' + (S.only === k) + '">' + n + '</button>').join('') + '<button id="h-size" data-act="big">' + (S.big ? '작게 보기' : '크게 보기') + '</button>');
  }
  const list = many() ? snakes.filter((s) => found(s, S.q) && (S.only === 'hot' ? tagOf(s)?.[1] : S.only === 'prep' ? status(s).prep : true)) : snakes, tubs = list.filter((s) => s.scene === 'tub'), max = S.all === 'herd' ? 1e4 : 12;
  put($('herd'), !list.length ? '<p class="lead" style="padding:14px 4px">찾는 뱀이 없어요.</p>' : !big ? shelf(list, 'snake') : many() ? list.slice(0, max).map(card).join('') + (list.length > max ? '<button class="add" id="herd-all" data-act="all" data-k="herd" style="margin-bottom:9px">' + (list.length - max) + '마리 더 보기</button>' : '')
    : list.filter((s) => s.scene !== 'tub').map(card).join('') + (tubs.length ? '<div class="rack"><p>' + esc(tubs[0].home || '터브') + '</p>' + tubs.map(card).join('') + '</div>' : ''));
}
let F = { k: 'who', multi: false, set: [] };
const FIND = { who: '누구를 기록할까요?', one: '누구 기록을 볼까요?' };
function finder() {
  const list = snakes.filter((s) => (F.k !== 'actor' || s.species === 'hog') && found(s, $('p-q').value)), who = F.k === 'one' ? S.one : F.k === 'actor' ? S.actor : S.who;
  $('p-title').textContent = FIND[F.k]; $('p-q').hidden = !many();
  put($('p-multi'), F.k === 'who' && !S.d.id ? toggle('p-m', 'fmulti', F.multi, '여러 마리 한 번에', '') : '');
  put($('p-list'), list.length ? shelf(list, 'pick', (s) => F.multi ? F.set.includes(s.id) : s.id === who) : '<p>찾는 뱀이 없어요.</p>');
  const rest = list.filter((s) => !F.set.includes(s.id)).length;
  put($('p-foot'), F.multi ? '<button id="p-ok" data-act="fdone"' + (F.set.length ? '' : ' disabled') + '>' + (F.set.length ? F.set.length + '마리 골랐어요' : '골라 주세요') + '</button><button id="p-all" data-act="fall">' + (rest ? '모두 고르기' : '모두 빼기') + '</button>' : (F.k === 'one' ? '<button id="p-ok" data-act="pick" data-id="">전체 보기</button>' : '<span></span>') + '<button id="p-no" data-act="fshut">닫기</button>');
}

/* ---------- the clay snake of the calendar ---------- */
// Every pattern is drawn as an outline in (along, across) of the body, so it bends with the snake and swells where it has eaten.
function coat(look, G) {
  const m = DRESS.map(look.body, look.build), { T, hl, half } = m, day2 = (u) => u < hl ? -1.8 * (1 - u / hl) : (u - hl) / (T - hl) * G.len;
  const shape = (pts, from, c, more = '') => '<path d="' + pts.map((p) => 'M' + p.map(([u, q]) => { const t = day2(Math.max(from, Math.min(T, u))); return (G.cx(t) + q * G.wd(t)).toFixed(1) + ' ' + (G.top + t * G.step).toFixed(1); }).join('L') + 'Z').join('') + '" fill="' + c + '" stroke="' + c + '" stroke-width="2" stroke-linejoin="round"' + more + '/>';
  const turn = (f, n = 18) => Array.from({ length: n }, (_, i) => f(Math.cos(i / n * 2 * Math.PI), Math.sin(i / n * 2 * Math.PI)));
  const strip = (u0, u1, mid, w, n = 36) => { const L = [], R = []; for (let i = 0; i <= n; i++) { const u = u0 + (u1 - u0) * i / n; L.push([u, mid(u) - w]); R.unshift([u, mid(u) + w]); } return L.concat(R); };
  // Painted squares, seen from above: the back runs down the middle and both flanks show, so every spot has its twin on the
  // other side. Squares that touch melt into one soft patch, drawn as the outline of a smooth union of round drops.
  const spots = (q) => {
    const on = new Set(q.px), P = new Map(); m.cells.forEach((c) => { const k = c.x + ',' + c.y; if (on.has(k)) P.set(k, { x: c.x, y: c.y, u: c.u, q: Math.max(0, Math.min(0.95, (c.v / half + 1) / 2)) }); });
    if (!P.size) return '';
    const next = (p) => [[1, 0], [0, 1], [1, 1], [-1, 1], [-1, 0], [0, -1], [-1, -1], [1, -1]].map(([a, b]) => P.get((p.x + a) + ',' + (p.y + b))).filter((n) => n && Math.abs(n.u - p.u) < 3), per = G.len / (T - hl) * G.step, drops = [], seen = new Set();
    for (const p of P.values()) { if (seen.has(p)) continue; // one patch at a time; a small one keeps its shape on a long body
      const g = [p]; seen.add(p); for (const a of g) next(a).forEach((n) => { if (!seen.has(n)) { seen.add(n); g.push(n); } });
      const us = g.map((a) => a.u), mid = us.reduce((a, b) => a + b) / g.length, ext = Math.max(...us) - Math.min(...us), wide = G.wd(day2(mid)) / (2 * half), k = Math.min(1, 1.9 * wide / per), z = k + (1 - k) * Math.min(1, Math.max(0, (ext - 2.5) / 6));
      const put2 = (u, v) => { const t = day2(mid + (u - mid) * z), w = G.wd(t); drops.push({ y: t * G.step, x: v * w, r: Math.max(g.length > 1 ? 1.6 : 2.2, Math.min(w, 24) * (g.length > 1 ? 0.2 : 0.29)) }); };
      g.forEach((a) => { put2(a.u, a.q); next(a).forEach((n) => { if (n.y > a.y || (n.y === a.y && n.x > a.x)) for (const f of [0.25, 0.5, 0.75]) put2(a.u + (n.u - a.u) * f, a.q + (n.q - a.q) * f); }); });
    }
    const S2 = 1.4, y0 = Math.min(...drops.map((d) => d.y)) - 14, y1 = Math.max(...drops.map((d) => d.y)) + 14, X = Math.ceil((Math.max(...drops.map((d) => d.x)) + 12) / S2), N = Math.ceil((y1 - y0) / S2), W = 2 * X + 1, F = new Float32Array((N + 1) * W);
    drops.forEach((d) => { for (const sg of [1, -1]) { const cx = d.x * sg / S2 + X, cy = (d.y - y0) / S2, rr = (d.r + 6) / S2; for (let r = Math.max(0, Math.floor(cy - rr)); r <= Math.min(N, cy + rr); r++) for (let c = Math.max(0, Math.floor(cx - rr)); c <= Math.min(W - 1, cx + rr); c++) F[r * W + c] += Math.exp(-1.1 * (Math.hypot((c - cx) * S2, (r - cy) * S2 * 0.85) - d.r)); } });
    const val = (r, c) => r < 0 || c < 0 || r > N || c >= W ? -4 : Math.max(-4, Math.log(F[r * W + c] || 1e-9)), go = new Map(), key = (r, c, h) => (r * W * 2 + c * 2 + h); // edges: h 0 right, 1 down
    const cut = {}, edge = (r, c, h) => { const k = key(r, c, h); if (!cut[k]) { const a = val(r, c), b = h ? val(r + 1, c) : val(r, c + 1), f = a / (a - b); cut[k] = [(c + (h ? 0 : f) - X) * S2, (r + (h ? f : 0)) * S2 + y0]; } return k; };
    for (let r = 0; r < N; r++) for (let c = 0; c < W - 1; c++) { const a = val(r, c) > 0, b = val(r, c + 1) > 0, e = val(r + 1, c + 1) > 0, d = val(r + 1, c) > 0, n = a * 8 + b * 4 + e * 2 + d; if (!n || n === 15) continue;
      const t = () => edge(r, c, 0), l = () => edge(r, c, 1), bt = () => edge(r + 1, c, 0), rt = () => edge(r, c + 1, 1), add = (x, y) => go.set(x, y);
      ({ 1: () => add(l(), bt()), 2: () => add(bt(), rt()), 3: () => add(l(), rt()), 4: () => add(rt(), t()), 5: () => { add(l(), t()); add(rt(), bt()); }, 6: () => add(bt(), t()), 7: () => add(l(), t()), 8: () => add(t(), l()), 9: () => add(t(), bt()), 10: () => { add(t(), rt()); add(bt(), l()); }, 11: () => add(t(), rt()), 12: () => add(rt(), l()), 13: () => add(rt(), bt()), 14: () => add(bt(), l()) })[n](); }
    let out = ''; const pt = (k) => { const [x, y] = cut[k]; return [G.cx(y / G.step) + x, G.top + y]; }, f1 = (p) => p[0].toFixed(1) + ' ' + p[1].toFixed(1), half2 = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
    while (go.size) { const s0 = go.keys().next().value, ring = []; let k = s0; while (go.has(k)) { ring.push(pt(k)); const n = go.get(k); go.delete(k); k = n; } if (ring.length < 9) continue; const R = ring.filter((_, i) => i % 3 === 0); out += 'M' + f1(half2(R[R.length - 1], R[0])) + R.map((p, i) => 'Q' + f1(p) + ' ' + f1(half2(p, R[(i + 1) % R.length]))).join('') + 'Z'; }
    return '<path d="' + out + '" fill="' + q.c + '" fill-rule="evenodd"/>';
  };
  return look.layers.map((q, li) => {
    if (q.off) return '';
    if (q.p === 'pen') return spots(q);
    const from = q.head || q.p === 'cap' ? 0 : hl, sp = T - from, g = sp / q.n, len = Math.max(0.4, g * q.len / 200), b = Math.max(0.12, q.wide / 100), c0 = q.side / 100, out = [];
    const mids = q.n > 1 ? Array.from({ length: q.n + 2 }, (_, k) => from + g * (k - 0.5 + (q.at - 50) / 100)) : [from + len + (sp - 2 * len) * q.at / 100];
    mids.forEach((u) => {
      if (u + len < from || u - len > T) return;
      const box = (k) => { const e = [-1, -0.5, 0, 0.5, 1]; return [...e.map((y) => [u - len * k(y), c0 + y * b]), ...e.reverse().map((y) => [u + len * k(y), c0 + y * b])]; };
      if (q.p === 'dot') out.push([turn((x, y) => [u + x * len, c0 + y * b])]);
      else if (q.p === 'ring') out.push([turn((x, y) => [u + x * len, c0 + y * b]), turn((x, y) => [u + x * len * 0.5, c0 - y * b * 0.5])]);
      else if (q.p === 'diamond') out.push([[[u - len, c0], [u, c0 - b], [u + len, c0], [u, c0 + b]]]);
      else if (q.p === 'saddle') out.push([box((y) => 0.62 + 0.38 * Math.abs(y))]);
      else if (q.p === 'line' || q.p === 'belly') out.push([strip(u - len, u + len, () => c0, b)]);
      else if (q.p === 'wave') out.push([strip(u - len, u + len, (z) => c0 + Math.sin(z * 1.1) * b * 0.6, b * 0.36, 60)]);
      else if (q.p === 'grain') { let z = 7 + 1000 * look.layers.slice(0, li).filter((o) => o.p === 'grain').length; const rnd = () => (z = z * 16807 % 2147483647) / 2147483647, n = Math.round(90 * len / T); for (let i = 0; i < n; i++) { const x = u - len + rnd() * 2 * len, y = c0 + (rnd() * 2 - 1) * b; out.push([turn((p, w) => [x + p * 0.32, y + w * 0.17], 8)]); } }
      else out.push([box(() => 1)]);
    });
    return out.map((p) => shape(p, from, q.c, ' fill-rule="evenodd"')).join('');
  }).join('');
}
function clay(look, id, G) { // G {x, top, step, len, w, ate:[days]} -> the drawing, and where its body runs
  const { x, top, step, len, w: w0 } = G, cx = (t) => x + (t < 0 ? 0 : Math.sin(t * 0.75) * 9 * (G.sway ?? 1));
  const wd = (t) => { if (t < 0) return w0 + 3; let w = w0 * Math.min(1, 0.72 + t * 0.12) * Math.min(1, (len - t) / 5); G.ate.forEach((a) => { w += 10 * Math.exp(-(((t - a - 0.5) / 0.55) ** 2)); }); return Math.max(w, 0.6); };
  const L = [], R = []; for (let i = 0; i <= len * 5; i++) { const t = i / 5, y = top + t * step; L.push([cx(t) - wd(t), y]); R.unshift([cx(t) + wd(t), y]); }
  const mk = (o) => 'M' + L.concat(R).map((p) => (p[0] + o).toFixed(1) + ' ' + (p[1] + o).toFixed(1)).join('L') + 'Z';
  const hw = w0 + 3, dy = top + 4, e = w0 * 0.55, head = 'M' + (x - w0 * 0.75) + ' ' + dy + 'C' + (x - hw - 3) + ' ' + (dy - 16) + ' ' + (x - hw * 0.8) + ' ' + (dy - 40) + ' ' + x + ' ' + (dy - 42) + 'C' + (x + hw * 0.8) + ' ' + (dy - 40) + ' ' + (x + hw + 3) + ' ' + (dy - 16) + ' ' + (x + w0 * 0.75) + ' ' + dy + 'Z', both2 = (more) => '<path d="' + mk(0) + '"' + more + '/><path d="' + head + '"' + more + '/>';
  const eye = (o) => '<circle cx="' + (x + o) + '" cy="' + (top - 18) + '" r="3" fill="' + look.eye + '"/>';
  return { cx, wd, art: '<path d="' + mk(5) + '" fill="' + (G.shade || '#0e4337') + '"/><clipPath id="' + id + '">' + both2('') + '</clipPath>' + both2(' fill="' + look.base + '"') + '<g clip-path="url(#' + id + ')">' + coat(look, { len, cx, wd, top, step }) + '</g>' + eye(-e) + eye(e) };
}
// Lengths: once two snakes have been measured, the longest sets the scale and the others follow in proportion.
const cmOf = (s) => of(s.id, '무게').find((l) => l.data.cm > 0)?.data.cm || 0, FULL = 26, LEAST = 7;
const longest = () => { const c = snakes.map(cmOf).filter(Boolean); return c.length > 1 ? Math.max(...c) : 0; };
const lenOf = (s, top) => { const c = cmOf(s); return top && c ? Math.max(LEAST, Math.round(FULL * c / top)) : s.len || 14; };
function measure(s, x, say) { // weight and length typed outside the record page share the day's one record
  const at = stamp(), id = 'w-' + s.id + '-' + today(), old = logs.find((l) => l.id === id);
  return putLog(id, { snake: s.id, kind: '무게', at, date: today(), data: { ...(old?.data || {}), ...x }, memo: old?.memo || '', by: 'me' }, say);
}

/* ---------- 달력 ---------- */
const nick = (s) => s.name;
function month() {
  const now = today(); S.month = S.month || now.slice(0, 7); S.day = S.day || now;
  const [y, m] = S.month.split('-').map(Number), n = new Date(y, m, 0).getDate(), lead = new Date(y, m - 1, 1).getDay(), by = {}, plan = {}, one = sn(S.one);
  logs.forEach((l) => { if ((l.date.startsWith(S.month) || l.date === S.day) && (!one || l.snake === one.id)) (by[l.date] = by[l.date] || []).push(l); });
  (one ? [one] : snakes).forEach((s) => { const o = status(s); if (!o.next || todayFeed(s.id)?.data.result === 'refused') return; const d = o.next[0] < now ? now : o.next[0]; (plan[d] = plan[d] || {})[s.id] = 1; });
  $('m-name').textContent = (y === +now.slice(0, 4) ? '' : y + '년 ') + m + '월';
  const meal = (ls, d, s) => { const f = ls.filter((l) => l.snake === s.id && l.kind === '먹이'), x = f.find((l) => l.data.result === 'ate') || f[0]; return x ? x.data.result : plan[d]?.[s.id] ? 'plan' : ''; };
  const word = { ate: '냠냠', refused: '밥투정', regurg: '토함', plan: '다음 냠냠' };
  let h = [...'일월화수목금토'].map((d) => '<span class="wd">' + d + '</span>').join('') + '<i></i>'.repeat(lead);
  for (let i = 1; i <= n; i++) {
    const d = S.month + '-' + pad(i), ls = by[d] || [], say = []; let inner = '', cls = d === now ? 'now ' : '';
    if (one) {
      const x = meal(ls, d, one), ks = KINDS.filter((k) => k !== '먹이' && ls.some((l) => l.kind === k)); if (x) { say.push(word[x]); cls += 'm-' + x; } say.push(...ks);
      inner = '<span class="ics">' + (x === 'refused' || x === 'regurg' ? '<u>' + word[x] + '</u>' : '') + ks.slice(0, 2).map((k) => icon(k, 18)).join('') + '</span>';
    } else if (many()) { // too many for a dot each: count them
      const n = { ate: 0, refused: 0, plan: 0 }; snakes.forEach((s) => { const x = meal(ls, d, s); if (x) n[x === 'regurg' ? 'refused' : x]++; });
      if (n.ate) say.push('냠냠 ' + n.ate + '마리'); if (n.refused) say.push('밥투정 ' + n.refused + '마리'); if (n.plan) say.push('다음 냠냠 ' + n.plan + '마리');
      inner = '<span class="cnt">' + (n.ate ? '<b>' + n.ate + '</b>' : '') + (n.plan ? '<b class="pl">' + n.plan + '</b>' : '') + (n.refused ? '<u>' + n.refused + '</u>' : '') + '</span>';
    } else inner = '<span class="dots">' + snakes.map((s) => { const x = meal(ls, d, s); if (x) say.push(s.name + ' ' + word[x]); return '<b class="' + (x || 'nil') + '" style="--c:' + esc(s.bg) + '"></b>'; }).join('') + '</span>';
    h += '<button id="d-' + d + '" data-act="day" data-d="' + d + '" class="' + cls + '" aria-pressed="' + (d === S.day) + '" aria-label="' + md(d) + (say.length ? ', ' + esc(say.join(', ')) : '') + '"><span>' + i + '</span>' + inner + '</button>';
  }
  $('m-grid').style.setProperty('--c', one ? one.bg : '#fff');
  put($('m-grid'), h);
  const ls = (by[S.day] || []).slice().sort((p, q) => p.at < q.at ? 1 : -1), pl = Object.keys(plan[S.day] || {}).map((id) => sn(id).name);
  put($('m-day'), '<h2>' + md(S.day) + ' ' + '일월화수목금토'[day(S.day).getDay()] + '요일</h2>' + (pl.length ? '<p class="lead" style="padding:0 0 6px">' + esc(some(pl)) + ' 꼬르륵할 때쯤이에요.</p>' : '') + (ls.length ? listOf(ls, !one) : pl.length ? '' : '<p>이 날은 기록이 없어요.</p>') + (S.day <= now ? '<button class="fil" id="m-add" data-act="recday" style="margin-top:10px">이 날 기록하기</button>' : ''));
}
const seg = (el, on) => put(el, [['body', '몸통'], ['month', '한 달'], ['report', '정리']].map(([k, n]) => '<button id="' + el.id + '-' + k + '" data-act="cal" data-k="' + k + '" aria-pressed="' + (on === k) + '">' + n + '</button>').join(''));

/* ---------- 한 달 정리 ---------- */
const both = (w) => some(w.map((x) => x.s.name));
function tally(s, m) {
  const ls = of(s.id).filter((l) => l.date.startsWith(m)).reverse(), food = ls.filter((l) => l.kind === '먹이'), ate = food.filter((l) => l.data.result === 'ate'), t = { s, ls, food, meals: ate.length, no: food.filter((l) => l.data.result === 'refused').length, sick: food.filter((l) => l.data.result === 'regurg').length, prey: {} };
  ate.forEach((l) => { const k = l.data.prey || '종류 모름'; t.prey[k] = (t.prey[k] || 0) + (l.data.count || 1); });
  const ds = [...new Set(ate.map((l) => l.date))]; if (ds.length > 1) t.every = Math.round(gap(ds[0], ds[ds.length - 1]) / (ds.length - 1));
  const w = of(s.id, '무게').filter((l) => l.data.g > 0), inM = w.filter((l) => l.date.startsWith(m)), was = w.find((l) => l.date < m + '-01') || (inM.length > 1 ? inM[inM.length - 1] : null);
  if (inM[0]) { t.g = inM[0].data.g; if (was) { t.up = Math.round((t.g - was.data.g) * 10) / 10; t.pct = t.up / was.data.g * 100; } }
  t.shed = ls.filter((l) => l.kind === '탈피' && l.data.stage !== '눈 뿌예짐'); t.poop = ls.filter((l) => l.kind === '배변').length;
  const h = ls.filter((l) => l.kind === '핸들링'); t.hand = h.length; t.min = h.reduce((n, l) => n + (l.data.min || 0), 0); t.show = Math.max(0, ...h.map((l) => level(l.data.acts))); t.clean = ls.filter((l) => l.kind === '청소').length; t.cross = h.some((l) => l.data.bite || (l.data.react || []).some((x) => /쉭쉭|물려고|긴장/.test(x)));
  return t;
}
const top = (ts, f) => { const m = Math.max(...ts.map((t) => f(t) || 0)); return m > 0 ? ts.filter((t) => f(t) === m) : []; };
const CUTE = { any: ['오늘도 귀여움', '숨만 쉬어도 귀여움'], ball: ['동그랗게 말려도 귀여움', '멍한 눈이 귀여움'], hog: ['들창코가 귀여움', '콧바람도 귀여움'] };
function prizes(ts) { // [name, winners, why, pose]
  const out = [], add = (name, pose, w, why) => { if (w.length && w.length < Math.max(2, ts.length)) out.push([name, w, why(w[0]), pose]); };
  add('잘 먹었상', 'full', top(ts, (t) => t.meals), (t) => t.meals + '번이나 냠냠');
  add('쑥쑥 컸상', 'tall', top(ts, (t) => t.up), (t) => t.up + 'g 늘었어요');
  add('훌훌 벗었상', 'shed', top(ts, (t) => t.shed.length), (t) => '허물 ' + t.shed.length + '번');
  add('순둥하상', 'heart', top(ts, (t) => t.hand && !t.show && !t.cross ? t.hand : 0), (t) => '얌전히 손산책 ' + t.hand + '번');
  add('시원하상', 'roll', top(ts, (t) => t.poop), (t) => '시원하게 화장실 ' + t.poop + '번');
  add('뽀송하상', 'bath', top(ts, (t) => t.clean), (t) => '청소 ' + t.clean + '번');
  const left2 = ts.filter((t) => !out.some((p) => p[1].includes(t)));
  if (ts.length > MANY) { if (left2.length) out.push(['귀엽상', left2, '숨만 쉬어도 귀여움', 'flower']); } else left2.forEach((t, i) => out.push(['귀엽상', [t], (CUTE[t.s.species] || CUTE.any)[i % 2], 'flower']));
  return out;
}
const others = (t) => [t.shed.length && '새 옷 ' + t.shed.map((l) => day(l.date).getDate() + '일').join(', '), t.poop && '화장실 ' + t.poop + '번', t.hand && '손산책 ' + t.hand + '번' + (t.min ? ' (' + t.min + '분)' : ''), t.clean && '집 청소 ' + t.clean + '번'].filter(Boolean).join(', ');
const heft = (t) => t.g ? t.g + 'g' + (t.up == null ? '' : t.up === 0 ? ', 그대로' : ', ' + Math.abs(t.up) + 'g ' + (t.up > 0 ? '늘었어요' : '줄었어요')) : '';
const eaten = (t) => Object.entries(t.prey).map(([k, n]) => k + ' ' + amount(k, n)).join(', ');
const monthName = (m) => (m.slice(0, 4) === today().slice(0, 4) ? '' : m.slice(0, 4) + '년 ') + +m.slice(5) + '월';
function report() {
  const now = today().slice(0, 7); S.month = S.month && S.month <= now ? S.month : now; const m = S.month;
  seg($('p2-seg'), 'report'); $('rm-name').textContent = monthName(m); $('rm-next').disabled = m >= now; $('rm-prev').disabled = !logs.some((l) => l.date < m + '-01');
  const ts = snakes.map((s) => tally(s, m)), all = (f) => ts.reduce((n, t) => n + f(t), 0), meals = all((t) => t.meals), live = ts.some((t) => t.ls.length);
  $('note-box').hidden = $('rep-copy').hidden = $('rep-shot').hidden = !live; if (!live) { if (E) endDeco(); $('rep-deco').hidden = true; put($('deco'), ''); put($('rep'), '<p class="lead">' + (ready ? '이 달은 기록이 없어요.' : '불러오는 중이에요…') + '</p>'); return; }
  const d = day(m + '-01'); d.setMonth(d.getMonth() - 1); const pm = ymd(d).slice(0, 7), pre = snakes.reduce((n, s) => n + tally(s, pm).meals, 0), diff = meals - pre;
  const big = [[meals + '번', '냠냠'], [all((t) => Object.values(t.prey).reduce((x, y) => x + y, 0)) + (ts.some((t) => Object.keys(t.prey).some(isEgg)) ? '개' : '마리'), '꿀꺽'], [all((t) => t.shed.length) + '번', '새 옷'], [all((t) => t.no) + '번', '밥투정']];
  const pz = prizes(ts), li = (x) => x ? '<li>' + x + '</li>' : '';
  put($('rep'), '<div class="when" aria-hidden="true">' + [...String(+m.slice(5)), '월'].map((c) => '<b>' + c + '</b>').join('') + '<p>' + (m === now ? md(today()) + '까지!' : '') + (pre && m !== now ? '지난달보다 ' + (diff ? Math.abs(diff) + '번 ' + (diff > 0 ? '더' : '덜') + ' 먹었다' : '똑같이 먹었다') : '') + '</p></div>'
    + '<div class="bigs">' + big.map((b) => '<p><b>' + b[0] + '</b>' + b[1] + '</p>').join('') + '</div>'
    + (many() ? '<section class="roll"><h2><mark>모두의 한 달</mark></h2>' + ts.map((t) => '<div>' + sprite(t.s, 40) + '<p>' + esc(t.s.name) + '<small>' + (t.food.length ? t.meals + '번 냠냠' + (t.no ? ', 밥투정 ' + t.no + '번' : '') + (t.sick ? ', 토함 ' + t.sick + '번' : '') : '냠냠 기록 없음') + (t.g ? ', ' + heft(t) : '') + (others(t) ? ', ' + others(t) : '') + '</small></p></div>').join('') + '</section>' : ts.map((t, i) => '<section class="memo m' + i % 4 + '" style="--c:' + esc(t.s.bg) + '"><i class="tape"></i><div class="in"><div class="stk">' + me(t.s, 104) + '</div><div><h2><mark>' + esc(t.s.name) + '</mark></h2>' + (t.food.length ? '<div class="mice" role="img" aria-label="' + t.meals + '번 먹고 ' + t.no + '번 거식' + (t.sick ? ', ' + t.sick + '번 토함' : '') + '">' + t.food.map((l) => '<span' + (l.data.result === 'ate' ? '' : ' class="off"') + '>' + ((q) => sticker(q[0], { ...ART.iconPal, ...q[1] }, 34))(preyArt(l.data.prey)) + '</span>').join('') + '</div>' : '') + '<ul>' + li(t.food.length ? t.meals + '번 냠냠' + (t.no ? ', 밥투정 ' + t.no + '번' : '') + (t.sick ? ', 토함 ' + t.sick + '번' : '') + (t.every ? ' (' + t.every + '일에 한 번꼴)' : '') : '냠냠 기록이 아직 없어요') + li(t.meals && esc(eaten(t))) + li(t.g && '몸무게 ' + heft(t)) + li(others(t)) + '</ul></div></div></section>').join(''))
    + '<section class="sheet"><h2><mark>' + +m.slice(5) + '월의 상</mark></h2><div>' + pz.map(([n, w, why, ps]) => '<article><div class="stk">' + w.slice(0, 2).map((t) => award(t.s, ps, w.length > 1 ? 82 : 128)).join('') + '</div><b>' + n + '</b><p>' + esc(both(w)) + '<br>' + why + '</p></article>').join('') + '</div></section>');
  const D = deco[m] || {}; if (document.activeElement !== $('rep-note')) $('rep-note').value = D.note || '';
  decorate();
}

/* ---------- 꾸미기 ---------- */
const TAPE = [['#ff9fb0', '#ffd3da'], ['#7fbfe8', '#cfe8f7'], ['#ffd04d', '#fff0b8'], ['#a9d08a', '#e2f1d3']];
const things = () => [...Object.keys(STK.deco).map((k) => 'd:' + k), 'm:', ...TAPE.map((_, i) => 't:' + i), ...snakes.flatMap((s) => many() ? ['s:' + s.id] : ['s:' + s.id, 'a:heart:' + s.id, 'a:full:' + s.id, 'a:bath:' + s.id])];
function thing(k) { // [name, width out of 366, drawing]
  const [t, x, y] = k.split(':'), s = sn(t === 'a' ? y : x);
  if (t === 'd' && STK.deco[x]) return [x, STK.deco[x][0].length * 5, sticker(STK.deco[x], STK.pal)];
  if (t === 'm') return ['쥐', 52, sticker(ART.icon['먹이'], ART.iconPal)];
  if (t === 't' && TAPE[x]) { const [p, q] = TAPE[x]; return ['마스킹테이프', 112, '<svg aria-hidden="true" viewBox="0 0 112 26"><path d="M3 0h106l3 4-3 4 3 5-3 4 3 5-3 4H3l-3-4 3-5-3-4 3-5-3-4z" fill="' + p + '" opacity=".9"/><path d="' + Array.from({ length: 8 }, (_, i) => 'M' + (6 + i * 14) + ' 0h6l-8 26h-6z').join('') + '" fill="' + q + '" opacity=".75" transform="translate(4 0)"/></svg>']; }
  if (t === 's' && s) return [s.name, 92, me(s)];
  if (t === 'a' && s && STK.award[x]) return [s.name + ' 포즈', 108, award(s, x)];
  return null;
}
function decorate() {
  const items = E || deco[S.month]?.items || [], n = (v, d) => Number.isFinite(+v) ? +v : d;
  put($('deco'), items.map((q, i) => { const t = thing(String(q.k)); if (!t) return ''; const st = 'left:' + n(q.x, 0.5) * 100 + 'cqw;top:' + n(q.y, 0.2) * 100 + 'cqw;width:' + t[1] * n(q.s, 1) / 3.66 + 'cqw;transform:translate(-50%,-50%) rotate(' + n(q.r, 0) + 'deg)'; return E ? '<button id="dk-' + i + '" data-i="' + i + '" class="' + (i === pick ? 'on' : '') + '" aria-label="' + esc(t[0]) + ' 스티커, 화살표로 옮기기" style="' + st + '">' + t[2] + '</button>' : '<span style="' + st + '">' + t[2] + '</span>'; }).join(''));
  $('deco').classList.toggle('edit', !!E); $('tray').hidden = !E; document.body.classList.toggle('editing', !!E); $('rep-deco').hidden = !!E;
  if (E) { put($('tray-list'), things().map((k, i) => '<button id="tr-' + i + '" data-act="stick" data-k="' + esc(k) + '" aria-label="' + esc(thing(k)[0]) + ' 붙이기">' + thing(k)[2] + '</button>').join('')); document.querySelectorAll('#tray [data-act=tweak]').forEach((b) => { b.disabled = pick < 0; }); }
}
let decoT = 0, decoQ = Promise.resolve();
function saveDeco(m, x) { deco = { ...deco, [m]: { ...deco[m], ...x } }; clearTimeout(decoT); const go2 = () => { const d = deco[m]; decoQ = decoQ.then(() => write(() => db.doc('deco/' + m).set({ items: d.items || [], note: d.note || '' }))); }; decoT = setTimeout(go2, 500); }
const keepE = () => saveDeco(S.month, { items: E.map((q) => ({ ...q })) });
function endDeco() { if (E) { E = null; pick = -1; if (S.view === 'report') decorate(); else { $('tray').hidden = true; document.body.classList.remove('editing'); } } }
$('deco').addEventListener('pointerdown', (e) => {
  const b = e.target.closest('button'); if (!E) return; if (!b) { pick = -1; decorate(); return; }
  e.preventDefault(); const i = +b.dataset.i, q = E[i], w = $('page').clientWidth, h = $('page').clientHeight, x0 = e.clientX, y0 = e.clientY + scrollY, ox = q.x, oy = q.y; pick = i; decorate(); const el = $('dk-' + i); el.focus({ preventScroll: true });
  const move = (v) => { q.x = Math.min(1, Math.max(0, ox + (v.clientX - x0) / w)); q.y = Math.min(h / w, Math.max(0, oy + (v.clientY + scrollY - y0) / w)); const c = $('dk-' + i); if (c) { c.style.left = q.x * 100 + 'cqw'; c.style.top = q.y * 100 + 'cqw'; } };
  const up = () => { removeEventListener('pointermove', move); removeEventListener('pointerup', up); removeEventListener('pointercancel', up); shown.delete($('deco')); if (E && (q.x !== ox || q.y !== oy)) keepE(); };
  addEventListener('pointermove', move); addEventListener('pointerup', up); addEventListener('pointercancel', up);
});
$('deco').addEventListener('keydown', (e) => { const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key], b = e.target.closest('button'); if (!E || !b || !d && e.key !== 'Delete') return; e.preventDefault(); pick = +b.dataset.i; if (!d) return DO.tweak({ dataset: { k: 'x' } }); const q = E[pick]; q.x = Math.min(1, Math.max(0, q.x + d[0] * 0.02)); q.y = Math.max(0, q.y + d[1] * 0.02); decorate(); keepE(); });
$('rep-note').addEventListener('change', (e) => saveDeco(S.month, { note: e.target.value.trim() }));

const reportText = () => { const m = S.month, ts = snakes.map((s) => tally(s, m)), pz = prizes(ts); return monthName(m) + ' 뱀 정리\n\n' + ts.map((t) => ['■ ' + t.s.name, '· 냠냠: ' + (t.food.length ? t.meals + '번 냠냠' + (t.no ? ', 밥투정 ' + t.no + '번' : '') + (t.meals ? ' (' + eaten(t) + ')' : '') : '기록 없음'), t.g && '· 몸무게: ' + heft(t), others(t) && '· ' + others(t)].filter(Boolean).join('\n')).join('\n\n') + (pz.length ? '\n\n■ 이달의 상\n' + pz.map(([n, w, why]) => '· ' + n + ': ' + both(w) + ' (' + why + ')').join('\n') : '') + (deco[m]?.note ? '\n\n■ 이달의 한마디\n' + deco[m].note : ''); };

function sizer(s) {
  const top = longest(), cm = cmOf(s), auto = top && cm, big = auto && snakes.find((x) => cmOf(x) === top), short = auto && FULL * cm / top < LEAST;
  const bar = (k, n, v, lo, hi, st) => '<label class="sl"><span>' + n + '</span><input type="range" id="sz-' + k + '" data-z="' + k + '" min="' + lo + '" max="' + hi + '" step="' + st + '" value="' + v + '"></label>';
  return '<div class="two2"><button class="fil" id="sz-go" data-act="size" aria-expanded="' + S.size + '">몸 크기</button><button class="fil" id="sz-dress" data-act="dress" data-id="' + s.id + '">꾸미기</button></div>' + (!S.size ? '' : '<div class="szs"><label class="sl"><span>길이</span><span class="unit"><input id="sz-cm" type="number" inputmode="decimal" min="0" step="any" value="' + (cm || '') + '" placeholder="예: 90" aria-label="' + esc(s.name) + ' 길이, 센티미터"><span>cm</span></span></label>'
    + (auto ? '' : bar('len', '그림 길이', s.len || 14, 8, 30, 1)) + bar('w', '굵기', s.w || 11, 5, 18, 0.5)
    + '<p>' + (auto ? (big.id === s.id ? '제일 길어서 이 아이가 기준이에요.' : '제일 긴 ' + esc(big.name) + ' (' + top + 'cm)에 맞춘 길이예요.') + (short ? ' 너무 짧아지면 안 보여서 조금 길게 그렸어요.' : '') : '두 마리 넘게 센티를 넣으면 서로 비율에 맞춰 그려져요.') + '</p></div>');
}
function calendar() {
  seg($('c-seg'), S.cal);
  $('c-body').hidden = S.cal !== 'body'; $('c-month').hidden = S.cal !== 'month';
  if (!sn(S.one)) S.one = ''; if (snakes.length === 1) S.one = snakes[0].id; $('filters').hidden = snakes.length < 2; // nobody to choose between
  const one = sn(S.one), key = (c, t) => '<span><b class="' + c + '" style="--c:#fff"></b>' + t + '</span>';
  put($('c-lead'), S.cal === 'month' ? (one ? '색칠한 날짜가 ' + esc(one.name) + ' 냠냠한 날이에요' : key('ate', '냠냠') + key('plan', '다음 냠냠') + key('refused', '밥투정')) : one ? '그림은 ' + esc(one.name) + '의 다른 기록이에요' : '볼록한 곳이 냠냠한 날, X는 밥투정한 날이에요');
  if (S.cal === 'month') month();
  if (many()) put($('filters'), '<button id="one-" data-act="one" data-id="" aria-pressed="' + !one + '">전체</button><button id="one-find" data-act="find" data-k="one" aria-pressed="' + !!one + '">' + (one ? '<b style="background:' + esc(one.bg) + '"></b>' + esc(one.name) : '한 마리 고르기') + '</button>');
  else put($('filters'), [['', '전체', ''], ...snakes.map((s) => [s.id, nick(s), s.bg])].map(([id, n, c]) => '<button id="one-' + id + '" data-act="one" data-id="' + id + '" class="' + (n.length > 3 ? 'long' : '') + '" aria-pressed="' + (S.one === id) + '">' + (c ? '<b style="background:' + esc(c) + '"></b>' : '') + esc(n) + '</button>').join(''));
  $('filters').style.gridTemplateColumns = many() ? '1fr 2fr' : 'repeat(' + Math.min(5, snakes.length + 1) + ',minmax(0,1fr))';
  S.pk = Math.min(Math.max(0, S.pk), Math.max(0, Math.ceil(snakes.length / 5) - 1)); const pack = snakes.slice(S.pk * 5, S.pk * 5 + 5); // five bodies fit side by side
  put($('packs'), snakes.length > 5 ? '<button id="pk-a" data-act="pack" data-n="-1"' + (S.pk ? '' : ' disabled') + '>← 앞 다섯</button><span>' + (S.pk * 5 + 1) + '~' + Math.min(snakes.length, S.pk * 5 + 5) + '번째 / ' + snakes.length + '마리</span><button id="pk-b" data-act="pack" data-n="1"' + (S.pk * 5 + 5 < snakes.length ? '' : ' disabled') + '>뒤 다섯 →</button>' : '');
  if (!S.hold && !(typing($('sizer')) && document.activeElement.type !== 'range')) put($('sizer'), one && S.cal === 'body' ? sizer(one) : '');
  const n = pack.length || 1, X0 = 44, W = 336 / n, top = 62, step = 21.5, t0 = plus(today(), -S.off);
  $('names').style.gridTemplateColumns = 'repeat(' + n + ',minmax(0,1fr))';
  put($('names'), pack.map((s) => { const o = status(s); return '<button data-act="snake" data-id="' + s.id + '">' + esc(s.name) + '<small>' + (o.next ? (o.dd <= 0 ? '꼬르륵!' : '냠냠 D-' + o.dd) : '&nbsp;') + '</small></button>'; }).join(''));
  const ruler = longest(), maxLen = Math.max(14, ...pack.map((s) => lenOf(s, ruler)));
  let out = '';
  for (let i = 0; i < maxLen; i += 4) { const y = top + (i + 0.5) * step; out += '<path d="M44 ' + y + 'H390" stroke="#3b7a6a"/><text x="4" y="' + (y + 5) + '" fill="#cfe9e0" font-size="14">' + (i === 0 && !S.off ? '오늘' : sl(plus(t0, -i))) + '</text>'; }
  let icons = '';
  pack.forEach((s, c) => {
    const len = lenOf(s, ruler), mine = of(s.id).map((l) => ({ l, t: gap(l.date, t0) })).filter((q) => q.t >= 0 && q.t < len);
    const { cx, wd, art } = clay(lookOf(s), 'ck-' + s.id, { x: X0 + W * (c + 0.5) - 6, top, step, len, w: (s.w || 11) * Math.min(1, W * 0.24 / 18), ate: [...new Set(mine.filter((q) => q.l.kind === '먹이' && q.l.data.result === 'ate').map((q) => q.t))] });
    out += art;
    const slot = {};
    const spot = (t) => { const k = (slot[t] = (slot[t] || 0) + 1) - 1; return k > 1 ? null : [cx(t + 0.5) + wd(t + 0.5) + 4 + k * 19, top + (t + 0.5) * step]; };
    mine.filter((q) => q.l.kind === '먹이' && q.l.data.result !== 'ate').forEach((q) => { const p = spot(q.t); if (p) icons += '<path d="M' + (p[0] + 2) + ' ' + (p[1] - 6) + 'l12 12m0 -12l-12 12" stroke="' + (q.l.data.result === 'regurg' ? '#ffd34d' : '#ff7a4d') + '" stroke-width="4" stroke-linecap="round"/>'; });
    const seen = new Set();
    mine.filter((q) => q.l.kind !== '먹이' && s.id === S.one).forEach((q) => { const key = q.t + q.l.kind; if (seen.has(key)) return; seen.add(key); const p = spot(q.t); if (p) icons += '<g transform="translate(' + p[0].toFixed(1) + ' ' + (p[1] - 9).toFixed(1) + ') scale(1.7)" shape-rendering="crispEdges">' + pix(ART.icon[q.l.kind], ART.iconPal) + '</g>'; });
  });
  put($('cal'), '<svg role="img" aria-label="냠냠 달력. 몸이 볼록한 날이 먹은 날, X는 안 먹은 날" viewBox="0 0 390 ' + (top + maxLen * step + 12) + '">' + out + icons + '</svg>');
  $('newer').disabled = S.off <= 0;
  $('span').textContent = sl(plus(t0, 1 - maxLen)) + ' ~ ' + sl(t0);
  feeds();
  $('c-logs').hidden = S.cal === 'month'; put($('alllogs'), listOf(one ? of(one.id) : logs, !one));
}
const todayFeed = (id) => of(id, '먹이').find((l) => l.date === today());
const usual = (s) => { const r = advise(s), a = of(s.id, '먹이').find((l) => l.data.result === 'ate' && l.data.prey); return a ? { prey: a.data.prey, count: a.data.count || 1, seen: true } : r.prey ? { prey: r.prey.name, count: r.prey.n } : { prey: '', count: 1 }; };
const due = () => snakes.filter((s) => { const o = status(s); return o.next && o.dd <= 0 && !todayFeed(s.id); });
function feeds() {
  const hungry = due(), sure = hungry.filter((s) => usual(s).prey), rank2 = (s) => todayFeed(s.id) ? 1 : hungry.includes(s) ? 0 : 2, list = many() ? [...snakes].sort((x, y) => rank2(x) - rank2(y) || (status(x).dd ?? 999) - (status(y).dd ?? 999)) : snakes, first = many() && S.all !== 'feeds' ? Math.max(6, Math.min(12, hungry.length)) : 1e4;
  put($('feedall'), sure.length > 2 ? '<button class="save" id="fa" data-act="feedall">꼬르륵한 ' + sure.length + '마리 모두 냠냠</button>' : '');
  put($('feeds'), list.slice(0, first).map((s) => {
    const l = todayFeed(s.id), res = l && l.data.result, o = status(s), u = usual(s);
    const sub = res === 'ate' ? preyText(l.data) + ' 냠냠' : res === 'refused' ? '오늘은 밥투정' : res === 'regurg' ? TIP.sick : (u.prey ? (u.seen ? '지난번 ' : TIP.first) + esc(u.prey) + (u.count > 1 ? ' ' + amount(u.prey, u.count) : '') : '먹이 종류 고르기') + (o.next ? ' · ' + (o.dd <= 0 ? '<span style="white-space:nowrap">꼬르륵!</span>' : md(o.next[0]) + '쯤') : '');
    return '<div class="frow">' + sprite(s, 54) + '<button class="t" id="ft-' + s.id + '" data-act="feededit" data-id="' + s.id + '">' + esc(s.name) + '<small>' + sub + '</small></button><button class="no" id="fn-' + s.id + '" data-act="refuse" data-id="' + s.id + '" aria-pressed="' + (res === 'refused') + '">' + '밥투정' + '</button><button class="sw" role="switch" id="fs-' + s.id + '" data-act="feed" data-id="' + s.id + '" aria-checked="' + (res === 'ate') + '" aria-label="' + esc(s.name) + ' 오늘 먹음" style="--on:' + esc(s.bg) + '"><i>' + (res === 'ate' ? sprite(s, 26) : preyIcon(u.prey || (s.species === 'egg' ? '메추리알' : ''), 24)) + '</i></button></div>';
  }).join('') + (many() ? '<button class="more" id="feeds-all" data-act="all" data-k="feeds">' + (S.all === 'feeds' ? '접기' : (list.length - first) + '마리 더 보기') + '</button>' : ''));
}

/* ---------- 기록 ---------- */
const isHog = () => false;
function fresh(kind = S.kind) { S.d = { when: S.keep }; if (kind === '먹이' && sn(S.who)) { const u = usual(sn(S.who)); S.d = { when: S.keep, ate: true, prey: u.prey, count: u.count }; } }
const typing = (el) => { const f = document.activeElement; return el.contains(f) && /INPUT|TEXTAREA|SELECT/.test(f.tagName); };
const SOLO = ['무게', '핸들링']; // different for every snake, so never saved for several at once
function record(quiet) {
  if (!sn(S.who)) { S.who = snakes[0]?.id || ''; if (S.who && !S.d.id) fresh(); }
  S.also = S.also.filter(sn); const team = !S.d.id && S.also.length > 1 ? S.also.map(sn) : null; if (team && SOLO.includes(S.kind)) { S.kind = '청소'; S.d = { when: S.keep }; }
  const solo = snakes.length === 1; $('r-who').classList.toggle('bar1', !!team || many() || solo);
  if (team || many()) { const w = team || [sn(S.who)].filter(Boolean); put($('r-who'), w.length ? '<button class="whobar" id="r-find" data-act="find" data-k="who">' + w.slice(0, 3).map((s) => sprite(s, 54)).join('') + '<span>' + esc(some(w.map((s) => s.name), 2)) + '</span><u>바꾸기</u></button>' : ''); }
  else if (solo) put($('r-who'), '<div class="whobar">' + sprite(snakes[0], 54) + '<span>' + esc(snakes[0].name) + '</span></div>');
  else put($('r-who'), snakes.map((s) => '<button class="tile s" id="w-' + s.id + '" data-act="who" data-id="' + s.id + '" aria-pressed="' + (s.id === S.who) + '">' + sprite(s, 54) + esc(s.name) + '</button>').join(''));
  put($('r-many'), snakes.length > 1 && !team && !many() && !S.d.id ? '<button class="ghost" id="r-multi" data-act="findmany">여러 마리 한 번에 기록하기</button>' : '');
  put($('r-kind'), KINDS.map((k, i) => '<button class="tile"' + (team && SOLO.includes(k) ? ' disabled' : '') + ' id="k-' + i + '" data-act="kind" data-k="' + k + '" aria-pressed="' + (k === S.kind) + '">' + icon(k, 33) + SAY[k] + '</button>').join(''));
  if (!S.who) { put($('r-box'), '<p>먼저 사육장에서 뱀을 추가해 주세요.</p>'); return; }
  if (!(quiet && typing($('r-box')))) box();
  extra();
}
function box() {
  const d = S.d, s = sn(S.who); if (!s) return;
  const o = status(s), k = S.kind; let h = '';
  if (k === '먹이') {
    const all = [...RAT, ...MOUSE].map((x) => x[0]).concat(OTHER, EGGS), custom = d.other || (d.prey && !all.includes(d.prey));
    const op = (n, t) => '<option value="' + esc(n) + '"' + (!custom && d.prey === n ? ' selected' : '') + '>' + esc(t || n) + '</option>', gr = (x) => op(x[0]);
    h += TIP.meal(o, d);
    h += toggle('t-ate', 'dt-ate', d.ate, '냠냠 먹었어요', d.ate ? '' : '끄면 밥투정으로 기록해요', '', s.bg);
    h += toggle('t-reg', 'dt-regurg', d.regurg, '토했어요', d.regurg ? TIP.regurg : '', '', '#d8432f');
    h += line('먹이', '<select id="i-prey" data-k="preysel" aria-label="먹이 종류"><option value=""' + (!d.prey && !custom ? ' selected' : '') + '>고르기</option><optgroup label="래트">' + RAT.map(gr).join('') + '</optgroup><optgroup label="마우스">' + MOUSE.map(gr).join('') + '</optgroup><optgroup label="알">' + EGGS.map((x) => op(x)).join('') + '</optgroup><optgroup label="그 밖에">' + OTHER.map((x) => op(x)).join('') + '<option value="__"' + (custom ? ' selected' : '') + '>직접 적기</option></optgroup></select>' + (custom ? '' : ''));
    if (custom) h += line('이름', '<input id="i-pname" data-k="prey" aria-label="먹이 이름" value="' + esc(d.prey || '') + '">');
    if (d.ate) h += line('개수', field('count', isEgg(d.prey) ? '개' : '마리'));
  } else if (k === '탈피') {
    h += TIP.shed(o, s);
    h += line('상태', opts('stage', ['눈 뿌예짐', '허물 벗음', '조각 남음']));
    if (d.stage && d.stage !== '눈 뿌예짐') h += line('허물', opts('how', ['한 번에', '찢어짐']));
    if (d.stage === '눈 뿌예짐') h += TIP.cloudy;
    if (d.stage === '조각 남음') h += TIP.stuck;
  } else if (k === '배변') h += line('종류', opts('type', ['변', '요산', '둘 다'])) + line('상태', opts('state', ['평소 같음', '무름', '냄새 심함', '피 섞임'])) + (d.state === '피 섞임' ? TIP.blood : '');
  else if (k === '무게') { const w = weigh(s); h += line('무게', field('g', 'g', w ? '지난번 ' + w.data.g : '')) + line('길이', field('cm', 'cm')) + TIP.weigh; }
  else if (k === '온습도') h += line('따뜻한 쪽', field('hot', '℃')) + line('시원한 쪽', field('cool', '℃')) + line('습도', field('hum', '%'));
  else if (k === '청소') h += line('한 일', opts('did', ['물 갈기', '부분 청소', '바닥재 교체', '소독'], 1));
  else if (k === '핸들링') h += guard(o) + line('시간', field('min', '분')) + line('반응', opts('react', ['순함', '감김', '공처럼 말림', '긴장함', '쉭쉭거림', ...(s.species === 'hog' ? ['죽은 척'] : []), '물려고 함'], 1));
  h += line('언제', '<div class="opts"><button class="opt" id="when0" data-act="when" data-t="" aria-pressed="' + !d.when + '">지금</button><button class="opt" id="when1" data-act="when" data-t="1" aria-pressed="' + !!d.when + '">다른 때</button></div>');
  if (d.when) h += line('날짜', '<input type="datetime-local" id="i-when" data-k="when" aria-label="날짜와 시간" value="' + esc(d.when) + '" max="' + stamp() + '">');
  h += '<label class="line" style="grid-template-columns:62px minmax(0,1fr)"><span>메모</span><textarea id="i-memo" data-k="memo" placeholder="남기고 싶은 말">' + esc(d.memo || '') + '</textarea></label>';
  fill($('r-box'), h);
  $('r-save').textContent = d.id ? '고친 내용 저장' : (S.also.length > 1 ? S.also.length + '마리' : s.name) + ' ' + SAY[k] + ' 기록하기';
}
const guard = () => '';
function extra() { put($('r-extra'), S.d.id ? '<button class="ghost" id="r-cancel" data-act="canceledit">고치기 그만두기</button>' : lastSaved ? '<p class="lead">방금 기록: ' + lastSaved + '</p>' : ''); }
async function save() {
  const d = S.d, k = S.kind, s = sn(S.who), n = {}; if (!s) return;
  let data, bad = '';
  if (k === '먹이') { data = { result: d.regurg ? 'regurg' : d.ate ? 'ate' : 'refused', prey: (d.prey || '').trim() }; if (data.result === 'ate') { data.count = num(d.count) || 1; if (!data.prey) bad = '먹이 종류를 골라 주세요'; } }
  else if (k === '탈피') { data = { stage: d.stage || '' }; if (d.how && d.stage !== '눈 뿌예짐') data.how = d.how; if (!d.stage) bad = '탈피 상태를 골라 주세요'; }
  else if (k === '배변') { data = { type: d.type || '', state: d.state || '' }; if (!d.type) bad = '종류를 골라 주세요'; }
  else if (k === '무게') { data = {}; ['g', 'cm'].forEach((x) => { if (num(d[x])) data[x] = num(d[x]); }); if (!data.g && !data.cm) bad = '무게나 길이를 적어 주세요'; }
  else if (k === '온습도') { data = {}; ['hot', 'cool', 'hum'].forEach((x) => { if (num(d[x])) data[x] = num(d[x]); }); if (!Object.keys(data).length) bad = '온도나 습도를 적어 주세요'; }
  else if (k === '청소') { data = { did: d.did || [] }; if (!data.did.length) bad = '한 일을 골라 주세요'; }
  else if (k === '핸들링') { data = { react: d.react || [] }; if (num(d.min)) data.min = num(d.min); if (!data.min && !data.react.length) bad = '시간이나 반응을 적어 주세요'; }
  else { data = {}; if (!(d.memo || '').trim()) bad = '메모를 적어 주세요'; }
  if (bad) return toast(bad);
  if (!d.id && S.also.length > 1) { // the same thing for several snakes, each with a record of its own
    const at = d.when || stamp(), ids = S.also.map((x) => [newId(), x]), n = ids.length;
    if (await write(async () => { for (const [i, x] of ids) await db.doc('logs/' + i).set({ snake: x, kind: k, at, date: at.slice(0, 10), data, memo: (d.memo || '').trim(), by: 'me', ts: Date.now() }); }, n + '마리 ' + SAY[k] + ' 저장했어요', () => write(async () => { for (const [i] of ids) await db.doc('logs/' + i).delete(); }, '되돌렸어요'))) { S.keep = ''; S.also = []; lastSaved = n + '마리 ' + SAY[k]; fresh(); draw(); }
    return;
  }
  const at = d.when || stamp(), id = d.id || newId(), l = { snake: s.id, kind: k, at, date: at.slice(0, 10), data, memo: (d.memo || '').trim(), by: 'me' };
  if (await putLog(id, l, s.name + ' ' + SAY[k] + ' 저장했어요')) { S.keep = ''; lastSaved = esc(s.name) + ' ' + SAY[k] + (sum(l) ? ', ' + sum(l) : ''); fresh(); draw(); }
}
function edit(id) {
  const l = logs.find((x) => x.id === id); if (!l) return;
  const base = { id, when: l.at, memo: l.memo || '' };
  S.who = l.snake; S.kind = l.kind; S.also = [];
  S.d = { ...base, ...JSON.parse(JSON.stringify(l.data)) };
  if (l.kind === '먹이') { S.d.ate = l.data.result === 'ate'; S.d.regurg = l.data.result === 'regurg'; S.d.count = l.data.count || 1; }
  go('record');
}

const level = () => 0;

/* ---------- 한 마리 ---------- */
function detail() {
  const s = sn(S.id); if (!s) { $('s-name').textContent = ready ? '이 뱀을 찾지 못했어요' : '불러오는 중이에요…'; return; }
  document.body.style.setProperty('--snake', s.bg || '#f0b765');
  put($('s-hero'), scene(s) + '<button class="dressup" id="s-dress" data-act="dress" data-id="' + s.id + '">꾸미기</button>'); $('s-name').textContent = s.name; $('s-sub').textContent = [kindName(s), s.sex, s.morph, s.home].filter(Boolean).join(' · ');
  if (!typing($('s-form'))) form(s);
  recs(s); grow(s); put($('s-logs'), '<h2>' + esc(s.name) + '의 지난 이야기</h2>' + listOf(of(s.id)));
}
function grow(s) {
  const p = of(s.id, '무게').filter((l) => l.data.g > 0).slice(0, 40).reverse(); if (p.length < 2) { put($('s-grow'), '<h2>쑥쑥 기록</h2><p>몸무게를 두 번 넘게 재면 성장 그래프가 그려져요.</p>'); return; }
  const g = p.map((l) => l.data.g), lo = Math.min(...g), hi = Math.max(...g), pad2 = (hi - lo) * 0.15 || 5, T = Math.max(1, gap(p[0].date, p[p.length - 1].date)), X = (l) => 16 + 318 * gap(p[0].date, l.date) / T, Y = (v) => 118 - 84 * (v - lo + pad2) / (hi - lo + pad2 * 2), z = p[p.length - 1], d = z.data.g - p[0].data.g, end = Y(z.data.g);
  put($('s-grow'), '<h2>쑥쑥 기록</h2><p>' + md(p[0].date) + '부터 ' + (d === 0 ? '그대로예요' : Math.abs(Math.round(d * 10) / 10) + 'g ' + (d > 0 ? '늘었어요' : '줄었어요')) + '.</p><svg role="img" aria-label="몸무게 변화 ' + p[0].data.g + 'g에서 ' + z.data.g + 'g" viewBox="0 0 360 146"><path d="M16 122H344" stroke="#2a1a12" stroke-width="2"/><path d="M' + p.map((l) => X(l).toFixed(1) + ' ' + Y(l.data.g).toFixed(1)).join('L') + '" fill="none" stroke="#2a1a12" stroke-width="5" stroke-linejoin="round" stroke-linecap="round"/>' + p.map((l) => '<circle cx="' + X(l).toFixed(1) + '" cy="' + Y(l.data.g).toFixed(1) + '" r="6" fill="#fffdf3" stroke="#2a1a12" stroke-width="3"/>').join('') + '<text x="16" y="' + (Y(p[0].data.g) - 13).toFixed(1) + '" font-size="15">' + p[0].data.g + 'g</text><text x="344" y="' + (end - 13).toFixed(1) + '" text-anchor="end" font-size="20">' + z.data.g + 'g</text><text x="16" y="141" font-size="14">' + sl(p[0].date) + '</text><text x="344" y="141" text-anchor="end" font-size="14">' + sl(z.date) + '</text></svg>');
}
function recs(s) {
  const o = status(s);
  put($('s-alert'), '');
  put($('s-recs'), '<h2>요즘 ' + esc(s.name) + '</h2>'
    + '<div class="rec"><span>밥때</span>' + (o.r.feed ? '<b>' + span(o.r.feed) + '</b><small>' + (o.sick ? '토한 뒤로는 날짜를 세지 않아요. 다시 먹으면 이어서 세요.' : o.next ? '정해 둔 다음 날은 ' + md(o.next[0]) : '먹은 날을 기록하면 다음 날짜가 나와요') + '</small>' : '<small>아래 ‘밥때 정하기’에 며칠마다 먹는지 넣으면 날짜를 세 드려요</small>') + '</div>'
    + '<div class="rec"><span>냠냠</span>' + (o.ate ? '<b>' + ago(o.since) + '</b><small>' + preyText(o.ate.data) + (o.refused ? ', 그 뒤 밥투정 ' + o.refused + '번' : '') + '</small>' : '<small>첫 냠냠을 기다려요</small>') + '</div>'
    + '<div class="rec"><span>새 옷</span>' + (o.shed ? '<b>' + ago(gap(o.shed.date, today())) + '</b><small>' + (o.prep ? '지금 새 옷 준비 중' : md(o.shed.date) + '에 벗었어요') + '</small>' : '<small>' + (o.prep ? '지금 새 옷 준비 중' : '새 옷 소식은 아직') + '</small>') + '</div>');
}
function form(s) {
  const m = ageNow(s), u = s.ageUnit || '개월', w = weigh(s), sel = (id, v, list) => '<select id="' + id + '">' + list.map((x) => '<option value="' + x[0] + '"' + (x[0] === (v || '') ? ' selected' : '') + '>' + x[1] + '</option>').join('') + '</select>', inp = (id, v, t = 'text', x = '') => '<input id="' + id + '" type="' + t + '" value="' + esc(v ?? '') + '" ' + x + '>', n = 'inputmode="decimal" min="0" step="any"';
  fill($('s-form'), '<h2>자기소개</h2><p>' + TIP.form + '</p>'
    + '<label>종류' + sel('f-species', s.species, Object.entries(NAMES)) + '</label>' + (s.species === 'etc' ? '<label>종류 이름' + inp('f-kindName', s.kindName, 'text', 'maxlength="20"') + '</label>' : '')
    + '<label>나이<span class="two">' + inp('f-age', m ? (u === '살' ? Math.floor(m / 12 * 10) / 10 : Math.round(m)) : '', 'number', n + ' placeholder="모르면 비워 두기"') + '<select id="f-unit" aria-label="나이 단위"><option' + (u === '개월' ? ' selected' : '') + '>개월</option><option' + (u === '살' ? ' selected' : '') + '>살</option></select></span></label>'
    + '<label>몸무게 (g)' + inp('f-weight', w ? w.data.g : '', 'number', n) + '</label><label>길이 (cm)' + inp('f-cm', cmOf(s) || '', 'number', n) + '</label>'
    + '<label>밥때 정하기<span class="unit">' + inp('f-feedDays', s.feedDays || '', 'number', n + ' placeholder="' + TIP.ph + '"') + '<span>일마다</span></span></label>'
    + '<label>이름' + inp('f-name', s.name, 'text', 'maxlength="10"') + '</label><label>성별' + sel('f-sex', s.sex, [['', '모름'], ['수컷', '수컷'], ['암컷', '암컷']]) + '</label><label>모프' + inp('f-morph', s.morph) + '</label><label>사는 곳' + inp('f-home', s.home) + '</label><label>집에 온 날' + inp('f-arrived', s.arrived, 'date', 'max="' + today() + '"') + '</label>'
    + '<button class="ghost" id="f-del" data-act="delsnake" style="margin-top:12px">이 뱀 지우기</button>');
}
const readForm = () => { const u = $('f-unit').value, a = num($('f-age').value); live = { id: S.id, species: $('f-species').value, ageM: a ? a * (u === '살' ? 12 : 1) : null, g: num($('f-weight').value), animal: $('f-animal')?.value, feedDays: num($('f-feedDays').value) }; };
async function commit(id) {
  await new Promise((ok) => setTimeout(ok, 0)); // let focus reach the next field, so the redraw leaves it alone
  const s = sn(S.id); if (!s) return; const v = $(id).value.trim(), k = id.slice(2); let done;
  if (id === 'f-weight') { const g = num(v), w = weigh(s); if (!g || w && w.data.g === g) { live = {}; recs(s); return; } done = await measure(s, { g }, s.name + ' 몸무게를 기록했어요'); }
  else if (id === 'f-cm') { const cm = num(v); if (!cm || cm === cmOf(s)) return; done = await measure(s, { cm }, s.name + ' 길이를 기록했어요'); }
  else {
    let x;
    if (id === 'f-age' || id === 'f-unit') { const a = num($('f-age').value), u = $('f-unit').value; x = { ageM: a ? a * (u === '살' ? 12 : 1) : 0, ageOn: today(), ageUnit: u }; }
    else if (k === 'feedDays') x = { feedDays: num(v) || 0 };
    else if (k === 'name' && !v) { $(id).value = s.name; return toast('이름은 비워 둘 수 없어요'); }
    else x = { [k]: v };
    const old = Object.fromEntries(Object.keys(x).map((q) => [q, s[q] ?? (typeof x[q] === 'number' ? 0 : '')]));
    done = await write(() => db.doc('snakes/' + s.id).update(x), '저장했어요', () => write(() => db.doc('snakes/' + s.id).update(old), '되돌렸어요'));
  }
  if (typing($('s-form'))) readForm(); else if (done) live = {};
  draw(true);
}

/* ---------- 새 식구, 꾸미기 ---------- */
const BASICS = ['#ffffff', '#fff2d2', '#f7e29a', '#f0b765', '#e8924a', '#d5382c', '#f28b9b', '#c9ab86', '#8a5a34', '#4a3222', '#1c1410', '#8d8a52', '#7fbf8a', '#7fbfe8', '#b9a5dc', '#a9b0b8'];
const ROOMS = [['branch', '나뭇가지'], ['cave', '돌집'], ['tub', '서랍장']], BUILDS = ['날씬', '보통', '통통'], THICK = [8, 11.5, 15];
let N = { kind: 'ball', name: '' }, W = null, mine = [];
function arrive() {
  put($('n-kinds'), Object.entries(NAMES).map(([k, n]) => '<button class="tile" id="nk-' + k + '" data-act="nkind" data-k="' + k + '" aria-pressed="' + (N.kind === k) + '">' + draws(DRESS.dressed(DRESS.preset(k)), 78) + n + '</button>').join(''));
  if (document.activeElement !== $('n-name')) $('n-name').value = N.name;
}
const copyOf = (x) => JSON.parse(JSON.stringify(x));
function wear(s) { W = { id: s.id, look: lookOf(s), bg: DRESS.hex(s.bg, '#f0b765'), scene: ART.scene[s.scene] ? s.scene : 'cave', hist: [], sel: '', add: false, hold: '' }; W.was = JSON.stringify([W.look, W.bg, W.scene]); }
const dirty = () => W && JSON.stringify([W.look, W.bg, W.scene]) !== W.was;
const keep = () => { W.hist.push(JSON.stringify([W.look, W.bg, W.scene])); if (W.hist.length > 60) W.hist.shift(); };
const layerAt = () => W && /^\d+$/.test(W.sel) ? W.look.layers[+W.sel] : null;
const colourOf = () => W.sel === 'base' ? W.look.base : W.sel === 'eye' ? W.look.eye : W.sel === 'bg' ? W.bg : layerAt()?.c;
function paint(c) { if (W.sel === 'base') W.look.base = c; else if (W.sel === 'eye') W.look.eye = c; else if (W.sel === 'bg') W.bg = c; else if (layerAt()) layerAt().c = c; }
// A colour nobody wears yet, so that a new layer shows. (Her own colours first.)
const unworn = () => { const worn = [W.look.base, W.look.eye, ...W.look.layers.map((q) => q.c)]; return [...mine, '#c8553d', ...BASICS].find((c) => !worn.includes(c)) || '#c8553d'; };
// "One more" must not lie exactly on the first, or changing its colour would look like changing both.
function beside(q) {
  const x = copyOf(q); delete x.off;
  if (x.p === 'grain') return x; // DRESS scatters every further grain layer over other squares
  if (x.n > 1) { x.at = x.at >= 50 ? x.at - 50 : x.at + 50; if (x.len > 50) x.len = Math.round(x.len * 0.6); } // into the gaps
  else if (x.p === 'wave' || (x.wide <= 60 && x.p !== 'cap')) x.side = Math.abs(x.side) >= 20 ? -x.side : 60; // to the other side
  else if (x.len <= 70) x.at = x.at < 50 ? Math.min(100, x.at + x.len + 8) : Math.max(0, x.at - x.len - 8); // further along
  else { x.len = 45; x.at = 100; }
  return x;
}
const BOX = [28, 21];
function mirror() {
  const d = DRESS.dressed(W.look), ox = (BOX[0] - d.W) >> 1, oy = (BOX[1] - d.H) >> 1, pen = layerAt()?.p === 'pen';
  let grid = ''; if (pen) d.rows.forEach((r, y) => [...r].forEach((c, x) => { if (c !== '.' && c !== '#') grid += 'M' + x + ' ' + y + 'h1v1h-1z'; }));
  $('w-view').style.background = W.bg; $('w-view').classList.toggle('grab', !!layerAt());
  put($('w-view'), '<svg role="img" aria-label="입혀 보는 중인 모습" viewBox="0 0 ' + BOX.join(' ') + '"><g transform="translate(' + ox + ' ' + oy + ')"><g shape-rendering="crispEdges">' + pix(d.rows, d.pal) + '</g>' + (grid ? '<path d="' + grid + '" fill="none" stroke="#0006" stroke-width=".06"/>' : '') + '</g></svg>');
  const s = sn(W.id), len = 9; put($('w-clay'), '<svg role="img" aria-label="달력에서 보이는 모습" viewBox="0 0 74 252">' + clay(W.look, 'ck-w', { x: 35, top: 52, step: 21.5, len, w: Math.max(9, (s && lookOf(s).build === W.look.build && s.w || THICK[W.look.build]) * 0.95), ate: [3], shade: '#0e4337', sway: 0.7 }).art + '</svg>');
  $('w-undo').disabled = !W.hist.length;
}
const slide = (k, name, v, lo, hi) => '<label class="sl"><span>' + name + '</span><input type="range" id="wr-' + k + '" data-w="' + k + '" min="' + lo + '" max="' + hi + '" value="' + v + '"></label>';
function tuner() { // what opens under the chosen row
  const c = colourOf(), q = layerAt(), own = mine.includes(c);
  return '<div class="tune"><div class="hexs"><input type="color" id="w-col" data-w="col" value="' + c + '" aria-label="색 고르기"><label><span>#</span><input id="w-hex" data-w="hex" value="' + c.slice(1).toUpperCase() + '" maxlength="7" autocapitalize="characters" autocomplete="off" spellcheck="false" aria-label="색상코드"></label><button id="w-keep" data-act="' + (own ? 'wdrop' : 'wkeep') + '">' + (own ? '내 색에서 빼기' : '내 색에 추가') + '</button></div>'
    + '<div class="sws">' + [...mine, ...BASICS.filter((x) => !mine.includes(x))].map((x, i) => '<button id="ws-' + i + '" data-act="wsw" data-c="' + x + '" class="' + (i < mine.length ? 'mine' : '') + '" style="background:' + x + '" aria-label="' + (i < mine.length ? '내 색 ' : '') + x + '" aria-pressed="' + (x === c) + '"></button>').join('') + '</div>'
    + (!q ? '' : q.p === 'pen' ? '<p>위 그림을 눌러 한 칸씩 칠해요. 칠한 칸을 다시 누르면 지워져요. 색을 바꾸면 여기에 찍은 칸이 모두 바뀌어요.</p><button class="plus" id="w-more" data-act="wdup">다른 색으로 더 찍기</button>'
      : slide('len', '길이', q.len, 1, 100) + slide('wide', '굵기', q.wide, 5, 100) + (['line', 'belly', 'wave', 'grain', 'cap', 'patch'].includes(q.p) ? '' : slide('n', '개수', q.n, 1, 24)) + slide('at', '앞뒤로', q.at, 0, 100) + slide('side', '옆으로', q.side, -100, 100)
        + (q.p === 'cap' ? '' : toggle('w-head', 'whead', q.head, '머리에도 입히기', '')) + '<p>위 그림에서 뱀을 문질러도 무늬가 따라 움직여요.</p>')
    + (q ? '<div class="acts3' + (q.p === 'pen' ? ' few' : '') + '"><button id="w-up" data-act="wmove" data-n="1"' + (+W.sel >= W.look.layers.length - 1 ? ' disabled' : '') + '>위로 덮기</button><button id="w-dn" data-act="wmove" data-n="-1"' + (+W.sel < 1 ? ' disabled' : '') + '>아래로 깔기</button>' + (q.p === 'pen' ? '' : '<button id="w-dup" data-act="wdup">하나 더</button>') + '<button id="w-del" data-act="wdel">지우기</button></div>' : '') + '</div>';
}
function dress() {
  const s = sn(S.id); if (!s) { put($('w-list'), '<p class="lead">' + (ready ? '이 뱀을 찾지 못했어요.' : '불러오는 중이에요…') + '</p>'); $('w-save').disabled = true; return; }
  if (!W || W.id !== s.id) wear(s);
  $('w-name').textContent = s.name; $('w-save').disabled = false; mirror();
  const row = (id, name, c, off, btn = '') => '<div class="lay' + (W.sel === id ? ' on' : '') + (off ? ' off' : '') + '"><button class="nm" id="wl-' + id + '" data-act="wsel" data-id="' + id + '" aria-expanded="' + (W.sel === id) + '"><i style="background:' + c + '"></i>' + name + '</button>' + btn + '</div>' + (W.sel === id ? tuner() : ''), L = W.look.layers;
  const html = '<section class="ward"><h2>겹쳐 입기</h2><p>위에 있는 옷이 아래 옷을 덮어요. 누르면 색과 크기를 바꿀 수 있어요.</p><button class="plus" id="w-plus" data-act="wadd" aria-expanded="' + W.add + '">무늬 더하기</button>'
    + (W.add ? '<div class="pats">' + Object.entries(DRESS.PAT).map(([k, p]) => '<button class="tile" id="wp-' + k + '" data-act="wpat" data-k="' + k + '">' + draws(DRESS.dressed({ body: 'ball', build: 2, base: '#fffdf3', eye: '#2a1a12', layers: [DRESS.layer(k, '#c8553d', k === 'pen' ? { px: ['7,10', '8,10', '6,11', '9,11', '7,12', '8,12', '14,6', '15,7'] } : {})] }), 58) + p[0] + '</button>').join('') + '</div>' : '')
    + row('eye', '눈', W.look.eye) + L.map((q, i) => row(String(i), DRESS.PAT[q.p][0] + (L.filter((z) => z.p === q.p).length > 1 ? ' ' + L.slice(0, i + 1).filter((z) => z.p === q.p).length : ''), q.c, q.off, '<button class="hide" id="wh-' + i + '" data-act="whide" data-i="' + i + '" aria-pressed="' + !!q.off + '">' + (q.off ? '보이기' : '숨기기') + '</button>')).reverse().join('') + row('base', '바탕', W.look.base) + '</section>'
    + '<section class="ward"><h2>몸</h2><div class="three">' + BUILDS.map((n, i) => '<button class="tile" id="wb-' + i + '" data-act="wbuild" data-i="' + i + '" aria-pressed="' + (W.look.build === i) + '">' + draws(DRESS.dressed({ ...W.look, build: i }), 74) + n + '</button>').join('') + '</div>'
    + (s.species === 'etc' || W.look.body !== s.species ? '<h3>닮은 몸</h3><div class="pats">' + Object.keys(DRESS.SET).map((k) => '<button class="tile" id="wk-' + k + '" data-act="wbody" data-k="' + k + '" aria-pressed="' + (W.look.body === k) + '">' + draws(DRESS.dressed({ ...W.look, body: k }), 58) + NAMES[k] + '</button>').join('') + '</div>' : '')
    + '<h3>기본 옷으로 갈아입기</h3><div class="three">' + DRESS.SET[W.look.body].map((p, i) => '<button class="tile" id="wo-' + i + '" data-act="wset" data-i="' + i + '">' + draws(DRESS.dressed({ ...DRESS.preset(W.look.body, i), build: W.look.build }), 74) + p[0] + '</button>').join('') + '</div></section>'
    + '<section class="ward"><h2>방</h2><div class="three">' + ROOMS.map(([k, n]) => '<button class="tile" id="wm-' + k + '" data-act="wroom" data-k="' + k + '" aria-pressed="' + (W.scene === k) + '">' + scene({ ...s, look: W.look, scene: k }) + n + '</button>').join('') + '</div>' + row('bg', '이름표 색', W.bg) + '</section>';
  if (W.hold) return; put($('w-list'), html);
}
function tune(t) { // a slider or a colour being changed
  const k = t.dataset.w, q = layerAt(); let c = '';
  if (k === 'hex' || k === 'col') { c = DRESS.hex(t.value, ''); if (!c || c === colourOf()) return; }
  if (W.hold !== k) { keep(); W.hold = k; }
  if (c) { paint(c); if (k === 'hex') $('w-col').value = c; else $('w-hex').value = c.slice(1).toUpperCase(); const i = $('wl-' + W.sel)?.querySelector('i'); if (i) i.style.background = c; } else if (q) q[k] = +t.value;
  mirror();
}
$('w-view').addEventListener('pointerdown', (e) => {
  const q = layerAt(), svg = $('w-view').querySelector('svg'); if (!q || !svg) return; e.preventDefault(); document.activeElement?.blur?.(); W.hold = ''; keep(); const before = W.hist[W.hist.length - 1];
  const d = DRESS.dressed(W.look), b = svg.getBoundingClientRect(), k = b.width / BOX[0], ox = (BOX[0] - d.W) >> 1, oy = (BOX[1] - d.H) >> 1; let how = '';
  const hit = (v) => { const x = (v.clientX - b.left) / k - ox, y = (v.clientY - b.top) / k - oy; if (q.p !== 'pen') DRESS.place(W.look, +W.sel, x, y); else { const c = d.rows[Math.floor(y)]?.[Math.floor(x)], id = Math.floor(x) + ',' + Math.floor(y); if (!c || '.#e'.includes(c)) return; how ||= q.px.includes(id) ? 'off' : 'on'; if (how === 'on') { if (!q.px.includes(id)) q.px.push(id); } else q.px = q.px.filter((z) => z !== id); } mirror(); };
  const up = () => { removeEventListener('pointermove', hit); removeEventListener('pointerup', up); removeEventListener('pointercancel', up); if (JSON.stringify([W.look, W.bg, W.scene]) === before) W.hist.pop(); dress(); };
  hit(e); addEventListener('pointermove', hit); addEventListener('pointerup', up); addEventListener('pointercancel', up);
});
const savePal = (list, say, was = mine) => { mine = list; return write(() => db.doc('palette/mine').set({ colors: list }), say, () => savePal(was, '되돌렸어요')); };
const step = (f) => (b) => { W.hold = ''; keep(); f(b); dress(); };
const WARDROBE = {
  nkind: (b) => { N.kind = b.dataset.k; draw(); },
  bring: async () => { const id = 's' + Date.now().toString(36), k = N.kind, look = DRESS.preset(k), name = N.name.trim().slice(0, 10) || '새 뱀', long = { ball: 20, boa: 24, rat: 24, corn: 22, king: 20, milk: 18 }[k] || 16; const ok = await write(() => db.doc('snakes/' + id).set({ name, species: k, sex: '', morph: '', home: '', scene: 'cave', look, bg: ['#f0b765', '#9db7c4', '#eaa7a4', '#c4b5d6', '#c9d3a0', '#f2cf6b'][snakes.length % 6], len: long, w: THICK[look.build], order: Math.max(0, ...snakes.map((s) => s.order || 0)) + 1, ageM: 0, ageOn: today(), ageUnit: '개월', arrived: '', animal: 'rat', feedDays: 0 }), name + ', 어서 와요!'); if (ok) { W = null; go('dress', id); } },
  dress: (b) => { if (W?.id === b.dataset.id && !dirty()) W = null; go('dress', b.dataset.id); },
  wsel: (b) => { W.hold = ''; W.sel = W.sel === b.dataset.id ? '' : b.dataset.id; dress(); }, wadd: () => { W.add = !W.add; dress(); },
  wpat: step((b) => { if (W.look.layers.length >= 20) return toast('옷은 스무 겹까지 입을 수 있어요'); W.look.layers.push(DRESS.layer(b.dataset.k, unworn())); W.sel = String(W.look.layers.length - 1); W.add = false; }),
  whide: step((b) => { const q = W.look.layers[+b.dataset.i]; if (q.off) delete q.off; else q.off = true; }), whead: step(() => { layerAt().head = !layerAt().head; }),
  wmove: step((b) => { const L = W.look.layers, i = +W.sel, j = i + +b.dataset.n; if (!L[j]) return; [L[i], L[j]] = [L[j], L[i]]; W.sel = String(j); }),
  wdup: (b) => { if (W.look.layers.length >= 20) return toast('옷은 스무 겹까지 입을 수 있어요'); const pen = layerAt().p === 'pen'; step(() => { W.look.layers.splice(+W.sel + 1, 0, pen ? DRESS.layer('pen', unworn()) : beside(layerAt())); W.sel = String(+W.sel + 1); })(b); }, wdel: step(() => { W.look.layers.splice(+W.sel, 1); W.sel = ''; }),
  wsw: step((b) => paint(b.dataset.c)), wkeep: () => { const c = colourOf(); return savePal([c, ...mine].slice(0, 40), '내 색에 넣었어요').then(dress); }, wdrop: () => { const c = colourOf(); return savePal(mine.filter((x) => x !== c), '내 색에서 뺐어요').then(dress); },
  wbuild: step((b) => { W.look.build = +b.dataset.i; }), wbody: step((b) => { W.look.body = b.dataset.k; }), wset: step((b) => { W.look = { ...DRESS.preset(W.look.body, +b.dataset.i), build: W.look.build }; W.sel = ''; }), wroom: step((b) => { W.scene = b.dataset.k; }),
  wundo: () => { const x = W.hist.pop(); if (!x) return; [W.look, W.bg, W.scene] = JSON.parse(x); W.hold = ''; if (/^\d+$/.test(W.sel) && !layerAt()) W.sel = ''; dress(); },
  wsave: async () => { const s = sn(W.id); if (!s) return; const was = strip(s), id = s.id; if (!dirty()) { W = null; return go('snake', id); } if (await write(() => db.doc('snakes/' + id).set({ ...was, look: W.look, bg: W.bg, scene: W.scene, w: lookOf(s).build === W.look.build ? s.w || THICK[W.look.build] : THICK[W.look.build] }), s.name + ' 새 옷 완성!', () => write(() => db.doc('snakes/' + id).set(was), '되돌렸어요'))) { W = null; go('snake', id); } },
  wquit: (b) => { const id = S.id; if (dirty() && !b.dataset.sure) { b.dataset.sure = 1; b.textContent = '고친 걸 버릴까요?'; setTimeout(() => { delete b.dataset.sure; b.textContent = '← 그만두기'; }, 3500); return; } delete b.dataset.sure; b.textContent = '← 그만두기'; W = null; go('snake', id); }
};

/* ---------- moving about ---------- */
const VIEWS = ['home', 'food', 'calendar', 'record', 'snake', 'report', 'dress', 'new'];
function draw(quiet) {
  document.body.dataset.view = S.view;
  VIEWS.forEach((v) => { $('v-' + v).hidden = v !== S.view; });
  document.querySelectorAll('nav button').forEach((a) => { const on = a.dataset.v === ({ snake: 'home', dress: 'home', new: 'home', report: 'calendar' }[S.view] || S.view); if (on) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); });
  const d = new Date(); document.querySelectorAll('.today').forEach((t) => { t.textContent = (d.getMonth() + 1) + '월 ' + d.getDate() + '일 ' + '일월화수목금토'[d.getDay()]; });
  ({ home, food, calendar, record, snake: detail, report, dress, new: arrive })[S.view](quiet);
}
function go(view, id) { const h = view === 'snake' || view === 'dress' ? '#' + view + '-' + id : '#' + view; if (location.hash !== h) location.hash = h; route(h); }
function route(to) {
  const h = (typeof to === 'string' ? to : location.hash).slice(1), one = /^(snake|dress)-(.+)$/.exec(h), v = one ? one[1] : VIEWS.includes(h) && h !== 'snake' && h !== 'dress' ? h : 'home', moved = v !== S.view || !!one && one[2] !== S.id;
  S.view = v; if (one) S.id = one[2];
  if (moved) { S.all = ''; S.hold = null; if (v !== 'record') S.also = []; endDeco(); S.more = FEW; S.open = ''; live = {}; if (v !== 'record' && v !== 'play') S.keep = ''; }
  draw(); if (moved) scrollTo(0, 0);
}
const BACKUP = {
  hub: () => { $('h-key').value = ''; $('h-say').textContent = ''; $('hub').showModal(); }, hubshut: () => $('hub').close(), hubfold: () => { aboutOpen = !aboutOpen; draw(true); }, hubnow: () => LOCAL.hub.sync().then((ok) => toast(ok ? '깃허브에 저장했어요' : '아직 저장하지 못했어요')),
  hubgo: async () => { const k = $('h-key').value.trim(); if (!/^(gh[a-z]_|github_pat_)\w{20,}$/.test(k)) { $('h-say').textContent = 'ghp_ 로 시작하는 열쇠를 통째로 붙여 넣어 주세요.'; return; } $('h-say').textContent = '연결하는 중이에요…'; try { await LOCAL.hub.connect(k); $('h-key').value = ''; $('hub').close(); toast('깃허브에 연결했어요'); draw(true); } catch (e) { $('h-say').textContent = e.status === 401 ? '깃허브가 이 열쇠를 모른대요. 다시 복사해 주세요.' : e.status === 403 || e.status === 404 ? '이 열쇠로는 저장할 수 없어요. 1번 버튼으로 새로 만들어 주세요.' : e.state === 'odd' ? '깃허브에 있는 예전 기록을 읽지 못했어요. 덮어쓰지 않고 멈췄어요.' : '연결하지 못했어요. 인터넷을 보고 다시 눌러 주세요.'; } },
  hubout: (b) => { if (!b.dataset.sure) { b.dataset.sure = 1; b.textContent = '정말 끊을까요?'; return; } LOCAL.hub.leave(); toast('연결을 끊었어요. 기록은 이 기기와 깃허브에 남아 있어요'); draw(true); },
  backup: () => { store.set('snake-backup', today()); paper('백업하기', JSON.stringify(LOCAL.dump())); $('d-file').hidden = false; draw(true); },
  tofile: () => { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([$('d-text').value], { type: 'application/json' })); a.download = '뱀사육기록장-' + today() + '.json'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); },
  restore: () => { $('l-text').value = ''; $('l-file').value = ''; $('l-say').textContent = ''; $('load').showModal(); }, unload: () => $('load').close(),
  apply: async () => { let x = null; x = unpack($('l-text').value); if (!x) { $('l-say').textContent = seen($('l-text').value); return; } const was = LOCAL.dump(); LOCAL.load(x); $('load').close(); toast('백업에서 불러왔어요', () => { LOCAL.load(LOCAL.check(was)); toast('되돌렸어요'); }); go('home'); }
};
// A pasted backup is read kindly: words around it, curly quotes, odd spaces and line breaks that a phone adds do no harm.
function unpack(raw) {
  const t = String(raw).replace(/[\u200b-\u200d\u2060\ufeff]/g, ''), a = t.search(/\{\s*["\u201c\u201d\u201e\u201f]app/), z = t.lastIndexOf('}'); if (a < 0 || z < a) return null;
  const body = t.slice(a, z + 1), flat = body.replace(/[\u00a0\u2028\u2029\r\n\t]+/g, ' ');
  for (const v of [body, flat, flat.replace(/[\u201c\u201d\u201e\u201f]/g, '"'), body.replace(/[\u00a0\u2028\u2029\r\n\t]+/g, '').replace(/[\u201c\u201d\u201e\u201f]/g, '"')]) { try { const x = LOCAL.check(JSON.parse(v)); if (x) return x; } catch { /* try the next way */ } }
  return null;
}
function seen(raw) {
  const t = String(raw).trim(), x = unpack(t); if (!t) return '';
  if (x) { const k = Object.keys(x.docs), n = (c) => k.filter((p) => p.startsWith(c)).length; return '뱀 ' + n('snakes/') + '마리, 기록 ' + n('logs/') + '개를 찾았어요. 아래 버튼을 눌러 주세요.'; }
  return /snake-log/.test(t) ? '글이 중간에 잘렸어요(' + t.length + '글자). 처음부터 끝까지 다시 복사해 주세요.' : '백업 글이 아니에요(' + t.length + '글자). ' + '{"app":"snake-log" 로 시작하는 글을 넣어 주세요.';
}
$('l-file').addEventListener('change', async (e) => { const f = e.target.files[0]; if (f) { $('l-text').value = await f.text(); $('l-say').textContent = seen($('l-text').value); } });
$('l-text').addEventListener('input', () => { $('l-say').textContent = seen($('l-text').value); });
const PLAY = () => {};
let PIC = null, PICURL = '';
const DO = {
  go: (b) => go(b.dataset.v), snake: (b) => go('snake', b.dataset.id), undo: () => { const u = undo; $('toast').hidden = true; undo = null; if (u) u(); },
  recfor: (b) => { S.keep = ''; S.also = []; S.who = b.dataset.id; if (S.kind === '핸들링' && isHog(S.who)) S.kind = '먹이'; fresh(); go('record'); },
  more: () => { S.more += 20; draw(); }, fold: () => { S.more = FEW; draw(); }, open: (b) => { S.open = S.open === b.dataset.id ? '' : b.dataset.id; draw(); }, edit: (b) => edit(b.dataset.id), del: (b) => dropLog(b.dataset.id, '기록을 지웠어요'),
  cal: (b) => { if (b.dataset.k === 'report') return go('report'); S.cal = b.dataset.k; store.set('snake-cal', S.cal); go('calendar'); }, deco: () => { E = (deco[S.month]?.items || []).map((q) => ({ ...q })); pick = -1; decorate(); }, undeco: () => { endDeco(); toast('다이어리를 저장했어요'); },
  stick: (b) => { if (E.length >= 60) return toast('한 달에 60개까지 붙일 수 있어요'); const p = $('page').getBoundingClientRect(), y = Math.min(p.height, Math.max(40, innerHeight * 0.36 - p.top)) / p.width; E.push({ k: b.dataset.k, x: 0.3 + Math.random() * 0.4, y, r: Math.round(Math.random() * 24 - 12), s: 1 }); pick = E.length - 1; decorate(); keepE(); },
  tweak: (b) => { const q = E[pick], k = b.dataset.k; if (!q) return; if (k === 'x') { E.splice(pick, 1); pick = -1; } else if (k === 'r') q.r = (q.r + 15) % 360; else q.s = Math.min(2.6, Math.max(0.5, q.s * (k === '+' ? 1.18 : 1 / 1.18))); decorate(); keepE(); },
  shot: async (b) => { // the page as one picture, shown first so it can also be saved by a long press
    if (E) endDeco(); b.textContent = '그리는 중이에요…'; let blob = null; try { blob = await SHOT.take($('page'), 't-month.svg', monthName(S.month) + ' · 뱀 사육 기록장'); } catch { /* told below */ } b.textContent = '이미지로 자랑하기'; if (!blob) return toast('이미지를 만들지 못했어요. 한 번 더 눌러 주세요');
    PIC = new File([blob], '뱀 ' + monthName(S.month) + ' 정리.png', { type: 'image/png' }); $('pic-img').src = PICURL = (PICURL && URL.revokeObjectURL(PICURL), URL.createObjectURL(blob)); $('pic').showModal(); $('pic-box').scrollTop = 0;
    $('pic-share').hidden = !(navigator.canShare && navigator.canShare({ files: [PIC] }));
  },
  picsave: () => { const x = document.createElement('a'); x.href = PICURL; x.download = PIC.name; x.click(); }, picshare: async () => { try { await navigator.share({ files: [PIC] }); } catch { /* closed without sharing */ } },
  picshut: () => $('pic').close(), repcopy: () => paper(monthName(S.month) + ' 정리', reportText()), day: (b) => { S.day = b.dataset.d; draw(); $('m-day').scrollIntoView({ block: 'nearest' }); },
  month: (b) => { endDeco(); const [y, m] = S.month.split('-').map(Number), d = new Date(y, m - 1 + +b.dataset.n, 1); S.month = ymd(d).slice(0, 7); S.day = S.month === today().slice(0, 7) ? today() : ymd(d); draw(); },
  recday: () => { S.keep = S.day === today() ? '' : S.day + 'T20:00'; fresh(); S.p = null; go('record'); },
  did: (b) => { const s = sn(b.dataset.id), k = b.dataset.k; if (k === 'feed') return DO.feed(b); if (k === 'weigh') { S.keep = ''; S.also = []; S.who = s.id; S.kind = '무게'; fresh(); return go('record'); } const at = stamp(); return putLog(newId(), { snake: s.id, kind: '청소', at, date: at.slice(0, 10), data: { did: ['물 갈기'] }, memo: '', by: 'me' }, s.name + ' 새 물로 갈아 줬어요'); },
  cell: (b) => { S.ice = S.ice === b.dataset.id ? '' : b.dataset.id; draw(); }, 
  ice: (b) => { const f = $('ice-n'), n = parseInt(f.value, 10) || 0; if (document.activeElement === f) f.blur(); iceSet(S.ice, n + +b.dataset.n); },
  care: () => paper('돌봄 쪽지', careNote()), dump: () => paper('기록 전체', csv()), shut: () => $('paper').close(),
  ...BACKUP,
  copy: async () => { try { await navigator.clipboard.writeText($('d-text').value); $('d-copy').textContent = '복사했어요'; } catch { $('d-text').focus(); $('d-text').select(); $('d-copy').textContent = '글자를 길게 눌러 복사해 주세요'; } },
  page: (b) => { S.off = Math.max(0, S.off + +b.dataset.n); draw(); },
  one: (b) => { S.one = b.dataset.id; S.more = FEW; S.open = ''; const i = snakes.findIndex((s) => s.id === S.one); if (i >= 0) S.pk = Math.floor(i / 5); draw(); },
  pack: (b) => { S.pk += +b.dataset.n; draw(); }, size: () => { S.size = !S.size; draw(); }, big: () => { S.big = !S.big; store.set('snake-big', S.big); draw(); }, only: (b) => { S.only = b.dataset.k; draw(); }, all: (b) => { S.all = S.all === b.dataset.k ? '' : b.dataset.k; draw(); },
  find: (b) => { F = { k: b.dataset.k, multi: b.dataset.k === 'who' && S.also.length > 1, set: [...S.also] }; $('p-q').value = ''; finder(); $('finder').showModal(); }, findmany: () => { F = { k: 'who', multi: true, set: S.who ? [S.who] : [] }; $('p-q').value = ''; finder(); $('finder').showModal(); }, fshut: () => $('finder').close(),
  fmulti: () => { F.multi = !F.multi; F.set = F.multi && S.who ? [S.who] : []; finder(); }, fall: () => { const l = snakes.filter((s) => found(s, $('p-q').value)).map((s) => s.id), rest = l.filter((x) => !F.set.includes(x)); F.set = rest.length ? [...F.set, ...rest] : F.set.filter((x) => !l.includes(x)); finder(); },
  fdone: () => { $('finder').close(); if (F.set.length === 1) { S.also = []; return DO.who({ dataset: { id: F.set[0] } }); } S.also = [...F.set]; S.who = F.set[0]; fresh(); draw(); },
  pick: (b) => { const id = b.dataset.id; if (F.multi) { F.set = F.set.includes(id) ? F.set.filter((x) => x !== id) : [...F.set, id]; return finder(); } $('finder').close(); if (F.k === 'who') S.also = []; return DO[F.k](b); },
  feedall: () => { const l = due().map((s) => [newId(), s, usual(s)]).filter((x) => x[2].prey), at = stamp(); return l.length && write(async () => { for (const [i, s, u] of l) await db.doc('logs/' + i).set({ snake: s.id, kind: '먹이', at, date: at.slice(0, 10), data: { result: 'ate', prey: u.prey, count: u.count }, memo: '', by: 'me', ts: Date.now() }); }, l.length + '마리 냠냠!', () => write(async () => { for (const [i] of l) await db.doc('logs/' + i).delete(); }, '되돌렸어요')); },
  feed: (b) => { const s = sn(b.dataset.id), l = todayFeed(s.id); if (l && l.data.result === 'ate') return dropLog(l.id, s.name + ' 냠냠 기록을 껐어요'); const u = usual(s); if (!u.prey) { S.also = []; S.who = s.id; S.kind = '먹이'; fresh(); toast('처음이라 먹이 종류를 골라 주세요'); return go('record'); } const at = stamp(); putLog(l ? l.id : newId(), { snake: s.id, kind: '먹이', at, date: at.slice(0, 10), data: { result: 'ate', prey: u.prey, count: u.count }, memo: l?.memo || '', by: 'me' }, s.name + ' ' + u.prey + ' ' + amount(u.prey, u.count) + ' 냠냠!'); },
  refuse: (b) => { const s = sn(b.dataset.id), l = todayFeed(s.id); if (l && l.data.result === 'refused') return dropLog(l.id, s.name + ' 밥투정 기록을 껐어요'); const at = stamp(); putLog(l ? l.id : newId(), { snake: s.id, kind: '먹이', at, date: at.slice(0, 10), data: { result: 'refused', prey: usual(s).prey }, memo: l?.memo || '', by: 'me' }, s.name + ' 밥투정으로 기록했어요'); },
  feededit: (b) => { const l = todayFeed(b.dataset.id); if (l) return edit(l.id); S.keep = ''; S.also = []; S.who = b.dataset.id; S.kind = '먹이'; fresh(); go('record'); },
  who: (b) => { S.who = b.dataset.id; if (S.kind === '핸들링' && isHog(S.who)) return PLAY(b.dataset.id); fresh(); draw(); },
  kind: (b) => { if (b.dataset.k === '핸들링' && isHog(S.who)) return PLAY(S.who); S.kind = b.dataset.k; fresh(); draw(); },
  opt: (b) => { const { k, t, m } = b.dataset, c = [].concat(S.d[k] || []); S.d[k] = m ? (c.includes(t) ? c.filter((x) => x !== t) : [...c, t]) : c.includes(t) ? '' : t; box(); },
  'dt-ate': () => { S.d.ate = !S.d.ate; if (S.d.ate) S.d.regurg = false; box(); }, 'dt-regurg': () => { S.d.regurg = !S.d.regurg; if (S.d.regurg) S.d.ate = false; box(); },
  when: (b) => { S.d.when = b.dataset.t ? S.d.when || stamp() : ''; box(); }, save, canceledit: () => { fresh(); draw(); },
  add: () => { N = { kind: 'ball', name: '' }; go('new'); }, ...WARDROBE,
  delsnake: (b) => { const s = sn(S.id); if (!b.dataset.sure) { b.dataset.sure = 1; b.textContent = '정말 지우려면 한 번 더 눌러 주세요'; return; } go('home'); write(() => db.doc('snakes/' + s.id).delete(), s.name + '을(를) 지웠어요. 기록은 남아 있어요', () => write(() => db.doc('snakes/' + s.id).set(strip(s)), '되돌렸어요')); }
};
let busy = false;
document.addEventListener('click', async (e) => { const b = e.target.closest('[data-act]'); const f = b && DO[b.dataset.act]; if (!f) return; if (b.dataset.act === 'go' || b.dataset.act === 'snake' || b.dataset.act === 'cal') return f(b); if (busy) return; busy = true; try { await f(b); } finally { busy = false; } });
document.addEventListener('input', (e) => { const t = e.target; if (t.dataset.w) return tune(t); if (t.id === 'q-home') { S.q = t.value; return herd(); } if (t.id === 'p-q') return finder(); if (t.dataset.z) { const s = sn(S.one); if (!s) return; if (!S.hold) S.hold = { len: s.len, w: s.w }; s[t.dataset.z] = +t.value; return calendar(); } if (t.id === 'n-name') { N.name = t.value; return; } if (t.dataset.k && t.dataset.k !== 'preysel') S.d[t.dataset.k] = t.value; else if (/^f-(age|unit|weight|species|animal|feedDays)$/.test(t.id)) { readForm(); recs(sn(S.id)); } });
document.addEventListener('change', (e) => { const t = e.target; if (t.id === 'sz-cm') { const s = sn(S.one), cm = num(t.value); if (s && cm && cm !== cmOf(s)) setTimeout(() => measure(s, { cm }, s.name + ' 길이 ' + cm + 'cm로 적었어요'), 0); return; } if (t.dataset.z) { const s = sn(S.one), was = S.hold, x = { [t.dataset.z]: +t.value }; S.hold = null; if (!s) return; const back = { [t.dataset.z]: was?.[t.dataset.z] ?? (t.dataset.z === 'w' ? 11 : 14) }; write(() => db.doc('snakes/' + s.id).update(x), s.name + ' 몸 크기를 바꿨어요', () => write(() => db.doc('snakes/' + s.id).update(back), '되돌렸어요')); return; } if (t.dataset.w) { W.hold = ''; return dress(); } if (t.dataset.k === 'preysel') { S.d.other = t.value === '__'; S.d.prey = t.value === '__' ? '' : t.value; box(); } else if (t.id === 'ice-n') iceSet(S.ice, parseInt(t.value, 10) || 0, true); else if (t.id.startsWith('f-')) commit(t.id); });
addEventListener('hashchange', route);
document.addEventListener('visibilitychange', () => { if (document.hidden) Object.keys(iceWait).forEach(iceSave); else draw(true); });

/* ---------- start ---------- */
const LOGS = 1e5;
const note = (t) => { $('net').hidden = !t; $('net').textContent = t || ''; };
async function start(saved) {
  if (saved && saved.S) { S = { ...S, ...saved.S }; }
  route();
  const wait = setTimeout(() => note('저장소 응답이 늦어요. 인터넷 연결을 확인해 주세요. 연결되면 기록이 저절로 나타나요.'), 10000);
  db = LOCAL.db; LOCAL.onlost = () => note('이 브라우저에는 저장할 수 없어요. 사생활 보호 모드라면 일반 창에서 열어 주세요. 이대로 닫으면 기록이 사라져요.'); if (!LOCAL.ok) LOCAL.onlost();
  const seen = {}, lost = () => { clearTimeout(wait); note('저장소와 연결이 끊겼어요. 페이지를 새로 열어 주세요.'); };
  const got = (k, snap) => { if (!snap.metadata.fromCache) seen[k] = 1; if (seen.s && seen.l) { clearTimeout(wait);
    if (!ready) { ready = true; if (!saved?.S && S.who && !S.d.id) fresh(); } } draw(true); };
  const rows = (snap) => snap.docs.map((d) => ({ ...d.data(), id: d.id }));
  db.collection('snakes').onSnapshot((snap) => { snakes = rows(snap).filter((s) => NAMES[s.species]).sort((a, b) => (a.order || 99) - (b.order || 99)); got('s', snap); }, lost);
  db.collection('deco').onSnapshot((snap) => { if (!E) { deco = Object.fromEntries(rows(snap).map((d) => [d.id, { items: Array.isArray(d.items) ? d.items : [], note: String(d.note || '') }])); if (S.view === 'report') draw(true); } }, () => {});
  db.collection('palette').onSnapshot((snap) => { const p = rows(snap).find((x) => x.id === 'mine'); mine = [...new Set((Array.isArray(p?.colors) ? p.colors : []).map((c) => DRESS.hex(c, '')).filter(Boolean))].slice(0, 40); if (S.view === 'dress') dress(); }, () => {});
  db.collection('stock').onSnapshot((snap) => { stock = keepIce(rows(snap).filter((k) => k.prey && k.n >= 0)); foodToo(); }, () => {});
  db.collection('logs').orderBy('at', 'desc').limit(LOGS).onSnapshot((snap) => { logs = rows(snap).filter((l) => l.at && l.date && KINDS.includes(l.kind)).map((l) => ({ ...l, data: l.data || {} })).sort((a, b) => a.at < b.at ? 1 : -1); got('l', snap); }, lost);
}
start({});
}
