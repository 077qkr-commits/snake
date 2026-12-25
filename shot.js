/* The monthly page as one picture. Every piece is measured on the page itself with its tilt taken off,
   then painted on a canvas at the same place with the tilt put back. Nothing is uploaded anywhere. */
const SHOT = (() => {
  let g, P, S; // canvas context, the page's corner on screen, pixels per CSS pixel
  const css = (e, k) => getComputedStyle(e).getPropertyValue(k), num = (v) => parseFloat(v) || 0;
  const probe = document.createElement('i'); probe.hidden = true;
  const col = (e, v) => { probe.style.color = ''; probe.style.color = v; e.append(probe); const c = getComputedStyle(probe).color; probe.remove(); return c; }; // resolves var() and color-mix()
  const at = (r) => ({ x: r.left - P.left, y: r.top - P.top, w: r.width, h: r.height });
  const tilt = (e) => { const m = /matrix\(([^)]+)\)/.exec(e.dataset ? e.dataset.tilt || '' : ''); if (!m) return 0; const [a, b] = m[1].split(',').map(Number); return Math.atan2(b, a); };
  const poly = (r, pts) => { g.beginPath(); pts.forEach(([x, y, dx = 0, dy = 0], i) => g[i ? 'lineTo' : 'moveTo'](r.x + r.w * x + dx, r.y + r.h * y + dy)); g.closePath(); };
  function shape(e, r, grow = 0) { // the box with its four corner radii
    const c = ['top-left', 'top-right', 'bottom-right', 'bottom-left'].map((k) => { const [a, b = a] = css(e, 'border-' + k + '-radius').split(' '); const v = (s, n) => s.endsWith('%') ? num(s) / 100 * n : num(s); return [v(a, r.w), v(b, r.h)]; });
    const f = Math.min(1, r.w / Math.max(1, c[0][0] + c[1][0], c[3][0] + c[2][0]), r.h / Math.max(1, c[0][1] + c[3][1], c[1][1] + c[2][1])), q = c.map(([a, b]) => a ? [a * f + grow, b * f + grow] : [0, 0]), x = r.x - grow, y = r.y - grow, w = r.w + grow * 2, h = r.h + grow * 2, H = Math.PI / 2;
    g.beginPath(); g.moveTo(x + q[0][0], y); g.lineTo(x + w - q[1][0], y); if (q[1][0]) g.ellipse(x + w - q[1][0], y + q[1][1], q[1][0], q[1][1], 0, -H, 0); g.lineTo(x + w, y + h - q[2][1]); if (q[2][0]) g.ellipse(x + w - q[2][0], y + h - q[2][1], q[2][0], q[2][1], 0, 0, H); g.lineTo(x + q[3][0], y + h); if (q[3][0]) g.ellipse(x + q[3][0], y + h - q[3][1], q[3][0], q[3][1], 0, H, 2 * H); g.lineTo(x, y + q[0][1]); if (q[0][0]) g.ellipse(x + q[0][0], y + q[0][1], q[0][0], q[0][1], 0, 2 * H, 3 * H); g.closePath();
  }
  function plain(e, r) { // flat shadows, colour, simple borders
    const sh = css(e, 'box-shadow'); if (sh && sh !== 'none') [...sh.matchAll(/((?:rgba?|color)\([^)]*\)) (-?[\d.]+)px (-?[\d.]+)px (-?[\d.]+)px (-?[\d.]+)px/g)].reverse().forEach((m) => { g.fillStyle = m[1]; shape(e, { ...r, x: r.x + +m[2], y: r.y + +m[3] }, +m[5]); g.fill(); });
    const bg = css(e, 'background-color'); if (bg && !/, 0\)$|\/ 0\)$/.test(bg) && bg !== 'transparent') { g.fillStyle = bg; shape(e, r); g.fill(); }
  }
  const stripes = (r, deg, a, b, wa, wb) => { g.save(); g.clip(); g.translate(r.x + r.w / 2, r.y + r.h / 2); g.rotate((deg - 90) * Math.PI / 180); const d = Math.hypot(r.w, r.h); g.fillStyle = b; g.fillRect(-d, -d, d * 2, d * 2); g.fillStyle = a; for (let x = -d; x < d; x += wa + wb) g.fillRect(x, -d, wa, d * 2); g.restore(); };
  const dots = (r, c, rad, sx, sy) => { g.save(); g.clip(); g.fillStyle = c; for (let y = r.y + sy / 2; y < r.y + r.h + sy; y += sy) for (let x = r.x + sx / 2; x < r.x + r.w + sx; x += sx) { g.beginPath(); g.arc(x, y, rad, 0, 7); g.fill(); } g.restore(); };
  /* ---- the few boxes that are more than a flat colour ---- */
  const TORN = [[0, 0], [1, 0], [1, 1, 0, -6], [0.94, 1], [0.87, 1, 0, -7], [0.8, 1], [0.72, 1, 0, -5], [0.64, 1], [0.56, 1, 0, -8], [0.48, 1], [0.4, 1, 0, -5], [0.31, 1], [0.23, 1, 0, -7], [0.15, 1], [0.07, 1, 0, -5], [0, 1]];
  const EDGE = [[0, 0], [1, 0], [0.97, 0.25], [1, 0.5], [0.97, 0.75], [1, 1], [0, 1], [0.03, 0.75], [0, 0.5], [0.03, 0.25]];
  function paper(e, r) {
    const m = e.parentElement, kind = /m(\d)/.exec(m.className)[1], c = col(m, 'var(--c)'), p = col(m, 'var(--p)');
    if (kind === '0') { poly(r, [[0, 0], [1, 0], [1, 1, 0, -26], [1, 1, -26, 0], [0, 1]]); g.fillStyle = p; g.fill(); poly({ x: r.x + r.w - 26, y: r.y + r.h - 26, w: 26, h: 26 }, [[0, 0], [1, 0], [0, 1]]); g.fillStyle = col(m, 'color-mix(in srgb,var(--c) 85%,#fff)'); g.fill(); }
    else if (kind === '3') { poly(r, TORN); g.fillStyle = p; g.fill(); dots(r, '#fff9', 3, 20, 20); }
    else {
      g.fillStyle = '#0002'; g.fillRect(r.x + 2, r.y + 3, r.w, r.h); g.fillStyle = kind === '1' ? '#fff' : '#fffefb'; g.fillRect(r.x, r.y, r.w, r.h);
      if (kind === '1') { g.fillStyle = col(m, 'color-mix(in srgb,var(--c) 60%,#fff)'); for (let y = r.y + 25; y < r.y + r.h; y += 26) g.fillRect(r.x, y, r.w, 1); g.fillStyle = p; const n = Math.round(r.h / 24); for (let i = 0; i < n; i++) { g.beginPath(); g.arc(r.x + 6, r.y + (i + 0.5) * r.h / n, 6, 0, 7); g.fill(); } }
      else { g.beginPath(); g.rect(r.x, r.y, r.w, r.h); g.rect(r.x + 11, r.y + 11, r.w - 22, r.h - 22); g.save(); g.clip('evenodd'); g.beginPath(); g.rect(r.x, r.y, r.w, r.h); stripes(r, 45, c, '#fff', 8, 8); g.restore(); }
    }
  }
  function tape(e, r) {
    const kind = /m(\d)/.exec(e.parentElement.className)[1]; g.globalAlpha = 0.88; poly(r, EDGE);
    if (kind === '0') stripes(r, 115, '#ff9fb0', '#ffd3da', 9, 7); else if (kind === '1') stripes(r, 90, '#ffd04d', '#fff0b8', 8, 6); else if (kind === '3') stripes(r, 0, '#7fbfe8', '#cfe8f7', 5, 4); else { g.fillStyle = '#a9d08a'; g.fill(); dots(r, '#fff', 3, 14, 12); } g.globalAlpha = 1;
  }
  /* ---- drawings: pixel art goes through a small sharp canvas first, so tilted pixels leave no seams ---- */
  const inks = new Map();
  function ink(c, n, box) { // path, circle, g
    if (n.nodeName === 'g' || n.nodeName === 'svg') { c.save(); if (n.nodeName === 'g') { const t = /translate\(([-\d.]+)[ ,]+([-\d.]+)\)/.exec(n.getAttribute('transform') || ''); if (t) c.translate(+t[1], +t[2]); c.globalAlpha *= n.getAttribute('opacity') || 1; } [...n.children].forEach((k) => ink(c, k)); c.restore(); return; }
    c.save(); c.globalAlpha *= n.getAttribute('opacity') || 1; const t = /translate\(([-\d.]+)[ ,]+([-\d.]+)\)/.exec(n.getAttribute('transform') || ''); if (t) c.translate(+t[1], +t[2]); c.fillStyle = n.getAttribute('fill') || '#000';
    if (n.nodeName === 'path') c.fill(new Path2D(n.getAttribute('d')), n.getAttribute('fill-rule') || 'nonzero'); else if (n.nodeName === 'circle') { c.beginPath(); c.arc(+n.getAttribute('cx'), +n.getAttribute('cy'), +n.getAttribute('r'), 0, 7); c.fill(); } c.restore();
  }
  function draw(svg, r) {
    const [vx, vy, vw, vh] = svg.getAttribute('viewBox').split(/[ ,]+/).map(Number), k = Math.min(r.w / vw, r.h / vh), x = r.x + (r.w - vw * k) / 2, y = r.y + (r.h - vh * k) / 2;
    if (svg.getAttribute('shape-rendering') !== 'crispEdges') { g.save(); g.translate(x, y); g.scale(k, k); g.translate(-vx, -vy); ink(g, svg); g.restore(); return; }
    let c = inks.get(svg.outerHTML); if (!c) { const n = 10; c = document.createElement('canvas'); c.width = Math.ceil(vw * n); c.height = Math.ceil(vh * n); const q = c.getContext('2d'); q.scale(n, n); q.translate(-vx, -vy); ink(q, svg); inks.set(svg.outerHTML, c); }
    g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high'; g.drawImage(c, x, y, vw * k, vh * k);
  }
  function words(t) { // a text node, line by line
    if (!t.data.trim()) return; const e = t.parentElement, s = getComputedStyle(e), q = document.createRange(), put = (str, r) => { if (!str.trim() || !r) return; g.font = s.fontWeight + ' ' + s.fontSize + ' ' + s.fontFamily; g.fillStyle = s.color; g.textBaseline = 'alphabetic'; const m = g.measureText(str), a = m.fontBoundingBoxAscent, d = m.fontBoundingBoxDescent, b = at(r); g.fillText(str, b.x, b.y + (b.h - a - d) / 2 + a); };
    q.selectNodeContents(t); if (q.getClientRects().length < 2) return put(t.data, q.getClientRects()[0]);
    let run = '', box = null; for (let i = 0; i < t.length; i++) { q.setStart(t, i); q.setEnd(t, i + 1); const r = q.getClientRects()[0]; if (!r) continue; if (box && Math.abs(r.top - box.top) > 4) { put(run, box); run = ''; box = null; } run += t.data[i]; box ||= r; } put(run, box);
  }
  function walk(e) {
    if (e.nodeType === 3) return words(e); if (e.nodeType !== 1 || e.hidden) return;
    const r = at(e.getBoundingClientRect()), a = tilt(e); if (e.nodeName === 'svg') return draw(e, r); if (!r.w && !r.h) return;
    g.save(); if (a) { g.translate(r.x + r.w / 2, r.y + r.h / 2); g.rotate(a); g.translate(-r.x - r.w / 2, -r.y - r.h / 2); }
    if (e.matches('.memo .in')) paper(e, r); else if (e.matches('.tape')) tape(e, r);
    else if (e.nodeName === 'MARK') { const c = col(e, 'var(--hi,#ffe07a)'); [...e.getClientRects()].map(at).forEach((q) => { g.fillStyle = c; g.fillRect(q.x, q.y + q.h * 0.58, q.w, q.h * 0.34); }); }
    else if (e.matches('.sheet b')) { poly(r, [[0, 0], [1, 0], [0.95, 0.5], [1, 1], [0, 1], [0.05, 0.5]]); g.fillStyle = css(e, 'background-color'); g.fill(); }
    else { plain(e, r); if (e.matches('.sheet')) { g.strokeStyle = '#b9cde0'; g.lineWidth = 3; g.setLineDash([8, 6]); shape(e, { x: r.x + 1.5, y: r.y + 1.5, w: r.w - 3, h: r.h - 3 }); g.stroke(); g.setLineDash([]); } if (e.matches('.roll>div')) { g.strokeStyle = '#b9cde0'; g.lineWidth = 2; g.lineCap = 'round'; g.setLineDash([0, 4]); g.beginPath(); g.moveTo(r.x, r.y + 1); g.lineTo(r.x + r.w, r.y + 1); g.stroke(); g.setLineDash([]); g.lineCap = 'butt'; } }
    [...e.childNodes].sort((x, y) => (x.className === 'tape') - (y.className === 'tape')).forEach(walk);
    if (e.matches('.mice .off')) { g.translate(r.x + r.w / 2, r.y + r.h * 0.45 + 2); g.rotate(-35 * Math.PI / 180); g.fillStyle = '#d8432f'; g.fillRect(-r.w / 2, -2, r.w, 4); }
    g.restore();
  }
  function lines(text, w) { const out = []; text.split('\n').forEach((para) => { let l = ''; [...para].forEach((ch) => { if (g.measureText(l + ch).width > w && l) { const i = l.lastIndexOf(' '); if (i > 0 && ch !== ' ') { out.push(l.slice(0, i)); l = l.slice(i + 1) + ch; } else { out.push(l); l = ch.trim(); } } else l += ch; }); out.push(l); }); return out; }
  async function take(page, titleFile, foot) {
    const note = page.querySelector('textarea'), nb = page.querySelector('#note-box'), text = note.value.trim(), deco = page.querySelector('#deco'), all = [...page.querySelectorAll('*')].filter((e) => !(e instanceof SVGElement) || e.nodeName === 'svg');
    let title = null; try { title = new DOMParser().parseFromString(await (await fetch(titleFile)).text(), 'image/svg+xml').documentElement; } catch { /* the picture goes without its title */ }
    try { await document.fonts.load('15px Jua', foot); await document.fonts.load('700 20px Gaegu', text || '가'); } catch { /* fallback font */ }
    all.forEach((e) => { const t = getComputedStyle(e).transform; if (t !== 'none') e.dataset.tilt = t; }); page.classList.add('flat');
    try {
      P = page.getBoundingClientRect(); const W = P.width, M = 18, top = 92, kids = [...deco.children].map((e) => ({ e, r: at(e.getBoundingClientRect()), a: tilt(e) }));
      const c = document.createElement('canvas'); g = c.getContext('2d'); g.font = '700 20px Gaegu, Jua, sans-serif'; const nr = at(note.getBoundingClientRect()), ls = text ? lines(text, nr.w) : [], more = Math.max(0, ls.length - 4) * 26;
      const low = Math.max(0, ...kids.map((k) => k.r.y + k.r.h / 2)), H = text ? P.height + more : Math.max(at(nb.getBoundingClientRect()).y + 6, low + 12), full = [W + M * 2, top + H + 50];
      S = Math.min(3, Math.sqrt(15e6 / (full[0] * full[1])), 16000 / full[1]); c.width = Math.round(full[0] * S); c.height = Math.round(full[1] * S); g = c.getContext('2d'); g.scale(S, S);
      g.fillStyle = '#2b5c8f'; g.fillRect(0, 0, ...full); if (title) { const [, , vw, vh] = title.getAttribute('viewBox').split(' ').map(Number); draw(title, { x: M, y: 8, w: vw * 0.0535, h: vh * 0.0535 }); }
      g.translate(M, top); g.fillStyle = '#1d426a'; g.fillRect(4, 5, W, H); g.fillStyle = '#fffefb'; g.fillRect(0, 0, W, H); g.fillStyle = '#dfeaf4'; for (let y = 0; y < H; y += 18) g.fillRect(0, y, W, 1); for (let x = 0; x < W; x += 18) g.fillRect(x, 0, 1, H);
      for (let x = 8; x + 26 <= W - 6; x += 26) { g.fillStyle = '#2b5c8f'; g.beginPath(); g.arc(x + 13, 15, 4.5, 0, 7); g.fill(); g.fillStyle = '#f2f6fa'; g.fillRect(x + 10, -13, 3, 27); g.fillStyle = '#9fb2c4'; g.fillRect(x + 13, -13, 3, 27); }
      [...page.querySelector('#rep').childNodes].forEach(walk);
      if (text) { const r = at(nb.getBoundingClientRect()); r.h += more; const a = tilt(nb); g.save(); g.translate(r.x + r.w / 2, r.y + r.h / 2); g.rotate(a); g.translate(-r.x - r.w / 2, -r.y - r.h / 2); g.fillStyle = '#0002'; g.fillRect(r.x + 2, r.y + 3, r.w, r.h); g.fillStyle = '#fff2b0'; g.fillRect(r.x, r.y, r.w, r.h); words(nb.firstChild); g.fillStyle = '#e6cf74'; for (let i = 0; i < Math.max(4, ls.length); i++) g.fillRect(nr.x, nr.y + i * 26 + 25, nr.w, 1); g.fillStyle = '#2a2b38'; g.font = '700 20px Gaegu, Jua, sans-serif'; g.textBaseline = 'alphabetic'; ls.forEach((l, i) => g.fillText(l, nr.x, nr.y + i * 26 + 19)); g.restore(); }
      kids.forEach(({ e, r, a }) => { const s = e.querySelector('svg'), q = at(s.getBoundingClientRect()); g.save(); g.translate(r.x, r.y); g.rotate(a); draw(s, { x: -q.w / 2, y: -q.h / 2, w: q.w, h: q.h }); g.restore(); });
      g.fillStyle = '#d3e4f5'; g.font = '15px Jua, sans-serif'; g.textAlign = 'right'; g.fillText(foot, W, H + 32); g.textAlign = 'left';
      return await new Promise((ok, no) => c.toBlob((b) => b ? ok(b) : no(new Error('no picture')), 'image/png'));
    } finally { page.classList.remove('flat'); all.forEach((e) => { delete e.dataset.tilt; }); inks.clear(); }
  }
  return { take };
})();
