/* Costumes. A snake's look is a stack of layers over one plain body:
   look {body:'ball'|'hog'|'corn'|'rat'|'king'|'milk'|'boa'|'sand'|'egg', build:0|1|2, base, eye, layers:[bottom..top]}
   layer {p: pattern, c:'#hex', len, wide, n, at, side, head:bool, off:bool}   or   {p:'pen', c, px:['x,y', ...]}
     len 1..100 share of the space one copy may fill, wide 5..100 share of the body's thickness, n copies,
     at 0..100 slides along the body, side -100..100 slides across it, head: also covers the head */
const DRESS = (() => {
  const hex = (v, d = '#000000') => { let s = String(v ?? '').trim().replace(/^#/, ''); if (/^[0-9a-f]{3}$/i.test(s)) s = [...s].map((c) => c + c).join(''); return /^[0-9a-f]{6}$/i.test(s) ? '#' + s.toLowerCase() : d; };
  const lim = (v, a, b, d) => Number.isFinite(+v) ? Math.min(b, Math.max(a, +v)) : d;
  // [name, does (d along -1..1, q across -1..1, r random 0..1) paint?, starting values]
  const PAT = {
    dot: ['점', (d, q) => d * d + q * q <= 1.05, { len: 45, wide: 60, n: 7 }],
    saddle: ['안장', (d, q) => Math.abs(d) <= 0.6 + 0.4 * Math.abs(q), { len: 55, wide: 80, n: 7 }],
    band: ['고리', () => true, { len: 40, wide: 100, n: 7 }],
    diamond: ['마름모', (d, q) => Math.abs(d) + Math.abs(q) <= 1.1, { len: 80, wide: 100, n: 6 }],
    ring: ['도넛', (d, q) => { const m = Math.max(Math.abs(d), Math.abs(q)); return m <= 1 && m > 0.45; }, { len: 75, wide: 100, n: 5 }],
    line: ['줄', (d, q) => true, { len: 100, wide: 30, n: 1 }],
    wave: ['물결', (d, q, r, u) => Math.abs(q * 1.5 - Math.sin(u * 1.1)) < 0.75, { len: 100, wide: 100, n: 1 }],
    grain: ['깨알', (d, q, r) => r < 0.3, { len: 100, wide: 100, n: 1 }],
    patch: ['덮개', (d, q) => true, { len: 35, wide: 100, n: 1, at: 50 }],
    belly: ['배', () => true, { len: 100, wide: 35, n: 1, side: 80 }],
    cap: ['머리', () => true, { len: 14, wide: 100, n: 1, at: 0, head: true }],
    pen: ['직접 찍기', null, {}]
  };
  const layer = (p, c, x = {}) => p === 'pen' ? { p, c, px: [], ...x } : { p, c, len: 50, wide: 60, n: 1, at: 50, side: 0, head: false, ...PAT[p][2], ...x };
  // usual clothes for each kind; the first is what a new snake wears
  const SET = {
    ball: [['노멀', '#4a3222', '#1c1410', [['ring', '#c9994f', { len: 85, n: 6 }], ['cap', '#33221a']]], ['바나나', '#e8c65a', '#5a3a2a', [['saddle', '#fff0b0', { n: 6 }], ['grain', '#8a5a2a', { wide: 80 }]]], ['파이드', '#ffffff', '#1c1410', [['patch', '#8a5a34', { len: 24, at: 38 }], ['cap', '#6b4427', { len: 20 }]]]],
    hog: [['노멀', '#d9b98a', '#1c1410', [['saddle', '#7a5230', { n: 7 }], ['cap', '#8f6238', { len: 8, at: 8 }]]], ['알비노', '#ffe3c2', '#d8433f', [['saddle', '#f0935a', { n: 7 }]]], ['예티', '#fff6f0', '#17332b', [['dot', '#f2b8bd', { n: 5 }]]]],
    corn: [['노멀', '#e8924a', '#1c1410', [['saddle', '#b5341f', { n: 8 }]]], ['아멜', '#ffb347', '#d8332f', [['saddle', '#f0562a', { n: 8 }]]], ['스노우', '#fff1ee', '#e0647a', [['saddle', '#ffd2c4', { n: 8 }]]]],
    rat: [['노멀', '#8d8a52', '#1c1410', [['line', '#4b4a2c', { wide: 22, side: 45 }], ['line', '#4b4a2c', { wide: 22, side: -45 }]]], ['검정', '#2f3338', '#d8d8c8', [['belly', '#e6e2d2']]], ['루시스틱', '#ffffff', '#3b7fd0', []]],
    king: [['띠무늬', '#2b1d18', '#d9b26a', [['band', '#fff2d2', { n: 7, len: 32 }]]], ['줄무늬', '#2b1d18', '#d9b26a', [['line', '#fff2d2', { wide: 34 }]]], ['검정', '#23232a', '#8a8a96', []]],
    milk: [['세 가지 색', '#d5382c', '#1c1410', [['band', '#1c1410', { n: 6, len: 66 }], ['band', '#fff2d2', { n: 6, len: 28 }], ['cap', '#1c1410', { len: 10 }]]], ['탠저린', '#f07a2a', '#1c1410', [['band', '#1c1410', { n: 6, len: 60 }], ['band', '#ffb25a', { n: 6, len: 26 }]]], ['알비노', '#ff8f78', '#d8332f', [['band', '#fff6ee', { n: 6, len: 45 }]]]],
    boa: [['노멀', '#c9ab86', '#1c1410', [['saddle', '#5a3a2a', { n: 6, wide: 100 }], ['patch', '#a8382c', { len: 24, at: 100 }]]], ['알비노', '#ffe9c7', '#d8433f', [['saddle', '#f2a25a', { n: 6, wide: 100 }], ['patch', '#f0693c', { len: 24, at: 100 }]]], ['하이포', '#e8b79a', '#1c1410', [['saddle', '#b8694c', { n: 6 }]]]],
    egg: [['갈색 무늬', '#c9ae86', '#1c1410', [['saddle', '#6b4a30', { n: 9, len: 50, wide: 75 }]]], ['민무늬', '#b98a5e', '#1c1410', [['belly', '#efdcc0']]], ['붉은색', '#c96f4a', '#1c1410', [['dot', '#8a3a28', { n: 8 }]]]],
    sand: [['노멀', '#e8a05a', '#1c1410', [['saddle', '#5a3524', { n: 6, wide: 90 }], ['belly', '#fff0da']]], ['알비노', '#ffc98a', '#d8332f', [['saddle', '#fff0dc', { n: 6, wide: 90 }]]], ['검정', '#33302e', '#c9c2b4', [['belly', '#d9cdb8']]]]
  };
  const preset = (kind, i = 0) => { if (kind === 'etc') return { body: 'corn', build: 1, base: '#a9c79a', eye: '#1c1410', layers: [layer('belly', '#f3efcf')] }; const k = Object.hasOwn(SET, String(kind)) ? kind : 'corn', [, base, eye, ls] = SET[k][i] || SET[k][0]; return { body: k, build: 1, base, eye, layers: ls.map(([p, c, x]) => layer(p, c, x)) }; };
  const fix = (l) => { // whatever came in, only known shapes, numbers and colours go on
    const b = typeof l?.body === 'string' && Object.hasOwn(BODY, l.body) ? l.body : 'ball';
    return { body: b, build: [0, 1, 2].includes(l?.build) ? l.build : 1, base: hex(l?.base, '#f7e29a'), eye: hex(l?.eye, '#17332b'), layers: (Array.isArray(l?.layers) ? l.layers : []).filter((q) => q && Object.hasOwn(PAT, q.p)).slice(0, 20).map((q) => q.p === 'pen' ? { p: 'pen', c: hex(q.c), px: [...new Set((Array.isArray(q.px) ? q.px : []).filter((x) => /^\d{1,2},\d{1,2}$/.test(x)))].slice(0, 400), ...(q.off ? { off: true } : {}) }
      : { p: q.p, c: hex(q.c), len: lim(q.len, 1, 100, 50), wide: lim(q.wide, 5, 100, 60), n: Math.round(lim(q.n, 1, 24, 1)), at: lim(q.at, 0, 100, 50), side: lim(q.side, -100, 100, 0), head: !!q.head, ...(q.off ? { off: true } : {}) }) };
  };
  // where every body pixel sits: u along the snake, v across it
  const maps = {};
  function map(body, build) {
    const key = body + build; if (maps[key]) return maps[key];
    const [rows, mid, hl] = BODY[body][build], L = [0]; for (let i = 1; i < mid.length; i++) L.push(L[i - 1] + Math.hypot(mid[i][0] - mid[i - 1][0], mid[i][1] - mid[i - 1][1]));
    const cells = [], T = L[L.length - 1];
    rows.forEach((r, y) => [...r].forEach((c, x) => { if (c !== 'o') return; let best = null;
      for (let i = 1; i < mid.length; i++) { const [ax, ay] = mid[i - 1], [bx, by] = mid[i], dx = bx - ax, dy = by - ay, m = dx * dx + dy * dy || 1, t = Math.min(1, Math.max(0, ((x + 0.5 - ax) * dx + (y + 0.5 - ay) * dy) / m)), px = x + 0.5 - ax - dx * t, py = y + 0.5 - ay - dy * t, d = Math.hypot(px, py); if (!best || d < best.d - 1e-6) best = { d, u: L[i - 1] + (L[i] - L[i - 1]) * t, s: dx * py - dy * px >= 0 ? 1 : -1 }; }
      cells.push({ x, y, u: best.u, v: best.d * best.s, r: ((x * 73856093 ^ y * 19349663) >>> 0) % 997 / 997 }); }));
    const ds = cells.filter((c) => c.u > hl).map((c) => Math.abs(c.v)).sort((a, b) => a - b), half = (ds[Math.floor(ds.length * 0.93)] || 1) + 0.35;
    return maps[key] = { rows, cells, T, hl, half, W: rows[0].length, H: rows.length };
  }
  const cache = new Map();
  function dressed(look, pose = '') { // -> {rows, pal}: a pixel map any of the drawing helpers can take
    const key = pose + JSON.stringify(look); if (cache.has(key)) return cache.get(key);
    const l = fix(look), home = map(l.body, l.build), m = pose ? posed(l.body, l.build, pose) : home, g = m.rows.map((r) => [...r]), pal = { '#': '#000', o: l.base, e: l.eye };
    l.layers.forEach((q, i) => { if (q.off) return; const ch = String.fromCharCode(0x4e00 + i); pal[ch] = q.c;
      if (q.p === 'pen' && pose) { // the same spot of the body, wherever the pose has taken it
        const on = new Set(q.px); home.cells.filter((c) => on.has(c.x + ',' + c.y)).forEach((c) => { const u = c.u < home.hl ? c.u / home.hl * m.hl : m.hl + (c.u - home.hl) / (home.T - home.hl) * (m.T - m.hl), v = c.v / home.half * m.half; let b = null; m.cells.forEach((z) => { const e = (z.u - u) ** 2 + (z.v - v) ** 2; if (!b || e < b.e) b = { e, z }; }); if (b && b.e < 4) g[b.z.y][b.z.x] = ch; }); return;
      }
      if (q.p === 'pen') { q.px.forEach((k) => { const [x, y] = k.split(',').map(Number); if (g[y]?.[x] && g[y][x] !== '.' && g[y][x] !== '#' && g[y][x] !== 'e') g[y][x] = ch; }); return; }
      const f = PAT[q.p][1], nth = q.p === 'grain' ? l.layers.slice(0, i).filter((z) => z.p === 'grain').length / 3 : 0, from = q.head || q.p === 'cap' ? 0 : m.hl, span = m.T - from, gap2 = span / q.n, a = Math.max(0.5, gap2 * q.len / 200), b = Math.max(0.5, m.half * q.wide / 100), c0 = q.side / 100 * m.half;
      m.cells.forEach((c) => { if (c.u < from) return; const w = c.u - from; let d;
        if (q.n > 1) { d = (w - gap2 * (0.5 + (q.at - 50) / 100)) % gap2; if (d < -gap2 / 2) d += gap2; if (d > gap2 / 2) d -= gap2; } else d = w - (a + (span - 2 * a) * q.at / 100);
        const e = c.v - c0; if (Math.abs(d) <= a && Math.abs(e) <= b && f(d / a, e / b, (c.r + nth) % 1, c.u)) g[c.y][c.x] = ch; }); });
    if (m.dead) { const b = l.layers.find((q) => q.p === 'belly' && !q.off); pal.v = b ? b.c : '#e6d3c8'; m.cells.forEach((c) => { if (Math.abs(c.v) < m.half * 0.62 || c.u < m.hl) g[c.y][c.x] = 'v'; }); } // belly up
    const out = { rows: g.map((r) => r.join('')), pal, W: m.W, H: m.H }; if (cache.size > 300) cache.clear(); cache.set(key, out); return out;
  }
  // Award poses: the line of the body from the neck to the tail, on a 28 by 22 sheet
  const POSE = {
    full: { P: [[8, 11.6], [10.4, 15], [14, 16.4], [18.6, 16.4], [22.4, 15.6], [25.4, 12]], belly: [15.4, 13.8, 4.9], happy: true, taper: 0.34 },
    tall: { P: [[9, 4], [10.6, 7], [8.8, 10], [10.6, 13], [9, 16.6], [12.6, 18.8], [17, 18]], taper: 0.3 },
    shed: { P: [[7, 9], [8.6, 12], [7, 15.4], [10, 18.2], [14, 17.4], [18.4, 18.8]], taper: 0.34, spark: true },
    bath: { P: [[11, 5], [12.8, 8], [12, 11], [13, 14.6]], taper: 0.1, hat: ['.######.', '#wwwwww#', '#wwwwww#'] },
    roll: { P: [[11, 3], [12.8, 5.6], [13, 9], [12, 14], [9, 18.8], [5.6, 18.6], [2, 19.6]], taper: 0.5 },
    heart: { P: [[13, 7.6], [10, 3.8], [5.2, 4.8], [5, 10], [9, 14.8], [13.6, 18.6], [18.4, 14.8], [22.4, 10], [22.2, 5], [18, 3.2], [15.4, 5.6]], taper: 0.22, max: 1.6 },
    flower: { P: [[10, 7.6], [12, 10.8], [10, 14], [12, 17.4], [17, 18], [21, 15.4], [25, 17]], taper: 0.34, hat: ['.p.p.', 'ppppp', '.pyp.', 'ppppp', '.p.p.'] }
  };
  const PAD = 5;
  function posed(body, build, k) {
    const key = body + build + k; if (maps[key]) return maps[key];
    const o = POSE[k], w0 = Math.min(o.max || 2.3, THICKS[body][build]), W = 28 + PAD * 2, H = 22 + PAD * 2, Q = [o.P[0], ...o.P, o.P[o.P.length - 1]], C = [];
    for (let i = 1; i < Q.length - 2; i++) { const [a, b, c, e] = Q.slice(i - 1, i + 3), n = Math.max(4, Math.round(Math.hypot(c[0] - b[0], c[1] - b[1]) / 0.25)); for (let j = 0; j < n; j++) { const t = j / n; C.push([0, 1].map((z) => PAD + 0.5 * (2 * b[z] + (c[z] - a[z]) * t + (2 * a[z] - 5 * b[z] + 4 * c[z] - e[z]) * t * t + (3 * b[z] - a[z] - 3 * c[z] + e[z]) * t ** 3))); } }
    C.push(o.P[o.P.length - 1].map((v) => v + PAD));
    let [rows, ax, ay] = HEADS[body]; if (o.dead) { rows = [...rows].reverse(); ay = rows.length - 1 - ay; }
    const hx = Math.floor(C[0][0]) - ax, hy = Math.floor(C[0][1]) - ay, L = [0]; for (let i = 1; i < C.length; i++) L.push(L[i - 1] + Math.hypot(C[i][0] - C[i - 1][0], C[i][1] - C[i - 1][1]));
    const TT = L[L.length - 1], neck = { king: 1, sand: 0.95, hog: 0.95, boa: 0.7 }[body] || 0.85, swell = body === 'egg' && !['bath', 'roll', 'full'].includes(k) ? 1.5 : 0, ey = rows.findIndex((r) => r.includes('e')), ex = rows[ey].indexOf('e'), snout = [hx + 0.5, hy + ey + 1], hl = Math.hypot(snout[0] - C[0][0], snout[1] - C[0][1]);
    const g = Array.from({ length: H }, () => Array(W).fill('.')), cells = [], line = [snout, ...C], U = [0, ...L.map((v) => v + hl)];
    const headAt = (x, y) => { const c = rows[y - hy]?.[x - hx]; return c && c !== '.' ? c : ''; };
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      let best = 1e9, at = 0, on = !!headAt(x, y); const px = x + 0.5, py = y + 0.5;
      for (let i = 0; i < line.length; i++) { const e = Math.hypot(px - line[i][0], py - line[i][1]); if (e < best) { best = e; at = i; }
        if (!on && i) { const l = L[i - 1], t = l / TT; let r = w0 * (neck + (1 - neck) * Math.min(1, l / 6)); if (t > 1 - o.taper) r *= Math.max(body === 'sand' ? 0.7 : 0.3, 1 - ((t - 1 + o.taper) / o.taper) ** 1.4 * 0.7); r += swell * Math.exp(-(((l - 5) / 1.8) ** 2)); if (e <= r) on = true; } }
      if (!on && o.belly) on = Math.hypot(px - PAD - o.belly[0], py - PAD - o.belly[1]) <= o.belly[2] + (w0 - 1.7) * 0.7;
      if (!on) continue; g[y][x] = 'o'; const i = Math.min(at, line.length - 2), dx = line[i + 1][0] - line[i][0], dy = line[i + 1][1] - line[i][1], s = dx * (py - line[i][1]) - dy * (px - line[i][0]) >= 0 ? 1 : -1;
      if (headAt(x, y) !== 'e') cells.push({ x, y, u: U[at], v: best * s, r: ((x * 73856093 ^ y * 19349663) >>> 0) % 997 / 997 });
    }
    const body2 = g.map((r) => r.map((c) => c === 'o')); body2.forEach((r, y) => r.forEach((on, x) => { if (!on) return; for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (body2[y + b] && !body2[y + b][x + a]) g[y + b][x + a] = '#'; }));
    const X = hx + ex, Y = hy + ey; if (o.happy) { for (const [a, b] of [[-1, 0], [0, -1], [1, 0]]) if (body2[Y + b]?.[X + a]) g[Y + b][X + a] = 'e'; } else g[Y][X] = 'e';
    if (o.dead) for (let i = 1; i < 4; i++) g[Y + 1 + i] && (g[Y + 1 + i][hx - 1] = 'r');
    const over = STK.award[k]; over.forEach((r, y) => [...r].forEach((c, x) => { if (c === '.') return; const back = k === 'shed' || k === 'full' || k === 'tall' || k === 'heart' || k === 'flower'; if (!back || g[y + PAD][x + PAD] === '.') g[y + PAD][x + PAD] = c; }));
    if (o.hat) { const top = g.findIndex((r, y) => y >= hy - 1 && r.slice(hx, hx + rows[0].length).some((c) => c === 'o' || c === 'e')), first = rows[0].search(/[oe]/), last = rows[0].length - [...rows[0]].reverse().findIndex((c) => c !== '.') - 1, mid = hx + Math.round((Math.max(first, last - 5) + last) / 2); o.hat.forEach((r, i) => [...r].forEach((c, j) => { if (c !== '.') { const y = top - o.hat.length + i, x = mid - (r.length >> 1) + j; if (g[y]) g[y][x] = c; } })); }
    const ys = g.map((r) => r.some((c) => c !== '.')), y0 = ys.indexOf(true), y1 = ys.lastIndexOf(true); let x0 = W, x1 = 0; g.forEach((r) => r.forEach((c, x) => { if (c !== '.') { x0 = Math.min(x0, x); x1 = Math.max(x1, x); } }));
    const ds = cells.filter((c) => c.u > hl).map((c) => Math.abs(c.v)).sort((a, b) => a - b), half = o.belly ? w0 + 0.6 : (ds[Math.floor(ds.length * 0.93)] || 1) + 0.35;
    const ok = cells.filter((c) => g[c.y][c.x] === 'o').map((c) => ({ ...c, x: c.x - x0, y: c.y - y0, v: Math.max(-half, Math.min(half, c.v)) }));
    return maps[key] = { rows: g.slice(y0, y1 + 1).map((r) => r.slice(x0, x1 + 1).join('')), cells: ok, T: U[U.length - 1], hl, half, W: x1 - x0 + 1, H: y1 - y0 + 1, dead: !!o.dead };
  }
  // one colour stands for the markings where there is only room for two (calendar, theatre poses)
  const mark = (look) => { const q = fix(look).layers.filter((x) => !x.off && !['belly', 'cap'].includes(x.p) && (x.p !== 'pen' || x.px.length)); return q.length ? q[0].c : hex(look.base); };
  const near = (look, x, y) => { let b = null; map(look.body, look.build).cells.forEach((c) => { const e = Math.hypot(c.x + 0.5 - x, c.y + 0.5 - y); if (!b || e < b.e) b = { ...c, e }; }); return b; };
  function place(look, i, x, y) { // slide layer i so that a copy sits under the point
    const q = look.layers[i], m = map(look.body, look.build), c = near(look, x, y), from = q.head || q.p === 'cap' ? 0 : m.hl, span = m.T - from, g = span / q.n, a = g * q.len / 200, w = Math.max(0, c.u - from);
    if (q.n > 1) { let t = w / g - 0.5; t -= Math.round(t); q.at = Math.round(50 + t * 100); } else if (span - 2 * a > 0.5) q.at = Math.round(Math.min(100, Math.max(0, (w - a) / (span - 2 * a) * 100)));
    if (q.wide < 75) q.side = Math.round(Math.min(100, Math.max(-100, c.v / m.half * 100)));
  }
  return { POSE, near, place, hex, PAT, SET, layer, preset, fix, map, dressed, mark };
})();
