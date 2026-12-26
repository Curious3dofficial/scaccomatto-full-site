/* A small flat chess board used by the demos on this site.
   It knows how pieces move and what checkmate is. It leaves out castling and en passant. */
const Chess = (() => {
  const N = i => 'abcdefgh'[i % 8] + (8 - (i >> 3));
  const I = n => 'abcdefgh'.indexOf(n[0]) + (8 - n[1]) * 8;
  const white = c => c < 'a';
  function parse(fen) {
    const b = [];
    for (const c of fen.split(' ')[0]) { if (c === '/') continue; if (c >= '1' && c <= '8') for (let k = 0; k < +c; k++) b.push('.'); else b.push(c); }
    return b;
  }
  const DIAG = [[1, 1], [1, -1], [-1, 1], [-1, -1]], STR = [[1, 0], [-1, 0], [0, 1], [0, -1]];
  const HOP = [[1, 2], [2, 1], [-1, 2], [-2, 1], [1, -2], [2, -1], [-1, -2], [-2, -1]];
  function reach(b, s) {
    const p = b[s], o = []; if (p === '.' || p === 'D') return o;
    const w = white(p), t = p.toLowerCase(), x = s % 8, y = s >> 3;
    const on = (a, c) => a >= 0 && a < 8 && c >= 0 && c < 8;
    if (t === 'p') {
      const d = w ? -1 : 1;
      if (on(x, y + d) && b[(y + d) * 8 + x] === '.') { o.push((y + d) * 8 + x); if (y === (w ? 6 : 1) && b[(y + 2 * d) * 8 + x] === '.') o.push((y + 2 * d) * 8 + x); }
      for (const dx of [1, -1]) if (on(x + dx, y + d)) { const c = b[(y + d) * 8 + x + dx]; if (c !== '.' && c !== 'D' && white(c) !== w) o.push((y + d) * 8 + x + dx); }
      return o;
    }
    const dirs = t === 'n' ? HOP : t === 'b' ? DIAG : t === 'r' ? STR : DIAG.concat(STR), slide = 'brq'.includes(t);
    for (const [dx, dy] of dirs) {
      let a = x + dx, c = y + dy;
      while (on(a, c)) { const q = b[c * 8 + a]; if (q === 'D') break; if (q !== '.') { if (white(q) !== w) o.push(c * 8 + a); break; } o.push(c * 8 + a); if (!slide) break; a += dx; c += dy; }
    }
    return o;
  }
  const after = (b, f, t) => { const n = b.slice(); n[t] = n[f]; n[f] = '.'; if (n[t] === 'P' && t < 8) n[t] = 'Q'; if (n[t] === 'p' && t > 55) n[t] = 'q'; return n; };
  function inCheck(b, w) { const k = b.indexOf(w ? 'K' : 'k'); return b.some((p, i) => p !== '.' && p !== 'D' && white(p) !== w && reach(b, i).includes(k)); }
  const legal = (b, s) => reach(b, s).filter(t => !inCheck(after(b, s, t), white(b[s])));
  function all(b, w) { const o = []; b.forEach((p, i) => { if (p !== '.' && p !== 'D' && white(p) === w) legal(b, i).forEach(t => o.push([i, t])); }); return o; }
  return { N, I, parse, reach, after, inCheck, legal, all, white };
})();

const START = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR';
const NAMES = { p: 'pawn', n: 'knight', b: 'bishop', r: 'rook', q: 'queen', k: 'king' };

class Board {
  constructor(el, fen, set = 'classic') {
    this.el = el; this.set = set; el.classList.add('bd'); el.innerHTML = '';
    this.sq = [];
    for (let i = 0; i < 64; i++) { const d = document.createElement('button'); d.type = 'button'; d.className = 'sq' + ((i % 8 + (i >> 3)) % 2 ? ' dk' : ''); d.tabIndex = -1; d.addEventListener('click', () => this.click(i)); el.append(d); this.sq.push(d); }
    this.layer = document.createElement('div'); this.layer.className = 'pcs'; el.append(this.layer); this.fx = new BoardFx(this);
    const co = document.createElement('div'); co.className = 'coords'; co.setAttribute('aria-hidden', 'true'); for (let i = 0; i < 8; i++) co.innerHTML += `<i class="r${i % 2}" style="left:.7%;top:${i * 12.5 + .55}%">${8 - i}</i><i class="r${(i + 1) % 2}" style="left:${i * 12.5 + 10.4}%;top:97.3%">${'abcdefgh'[i]}</i>`; el.append(co);
    this.load(fen || START);
  }
  src(p) { return p === 'D' ? 'art/pieces/classic/duck.webp' : `art/pieces/${this.set}/${Chess.white(p) ? 'w' : 'b'}${p.toLowerCase()}.webp`; }
  label(i) { const p = this.b[i]; this.sq[i].setAttribute('aria-label', Chess.N(i) + (p === '.' ? '' : p === 'D' ? ', duck' : `, ${Chess.white(p) ? 'white' : 'black'} ${NAMES[p.toLowerCase()]}`)); }
  place(e, i) { e.style.left = i % 8 * 12.5 + '%'; e.style.top = (i >> 3) * 12.5 + '%'; }
  load(fen) { this.fx.clear(); this.b = typeof fen === 'string' ? Chess.parse(fen) : fen.slice(); this.layer.innerHTML = ''; this.pc = {}; this.b.forEach((p, i) => { if (p !== '.') this.add(i, p); this.label(i); }); this.mark(); this.check(false); this.pick = null; }
  add(i, p) { const e = document.createElement('img'); e.alt = ''; e.src = this.src(p); e.draggable = false; if (p === 'D') e.className = 'dk-duck'; this.place(e, i); this.layer.append(e); this.pc[i] = e; this.b[i] = p; this.label(i); }
  drop(i) { if (this.pc[i]) { this.pc[i].remove(); delete this.pc[i]; } this.b[i] = '.'; this.label(i); }
  move(f, t) {
    if (this.pc[t]) { const x = this.pc[t]; if (this.quiet) setTimeout(() => x.remove(), 180); else this.fx.taken(x); }
    this.b = Chess.after(this.b, f, t); this.pc[t] = this.pc[f]; delete this.pc[f]; this.place(this.pc[t], t); this.pc[t].src = this.src(this.b[t]);
    this.label(f); this.label(t); this.mark([f, t], 'last'); this.check(!this.quiet && !this.b.includes('D'));
  }
  /* the king's square turns red when he is in check, blinking first, as in the game */
  check(on) {
    this.sq.forEach(s => s.classList.remove('chk')); if (!on || !this.b.includes('K') || !this.b.includes('k')) return;
    for (const w of [true, false]) if (Chess.inCheck(this.b, w)) this.sq[this.b.indexOf(w ? 'K' : 'k')].classList.add('chk');
  }
  mark(list = [], cls) { this.sq.forEach(s => s.classList.remove('last', 'dot', 'cap', 'sel', 'bad')); list.forEach(i => this.sq[i].classList.add(cls)); }
  tag(list, cls) { this.sq.forEach((s, i) => s.classList.toggle(cls, list.includes(i))); }
  restyle(set) { this.set = set; for (const i in this.pc) this.pc[i].src = this.src(this.b[i]); }
  /* let the visitor move pieces: side 'w', and a function that hears about each move */
  playable(onMove, can) { this.onMove = onMove; this.can = can || (() => true); this.on = true; this.sq.forEach(s => s.tabIndex = 0); this.el.classList.add('live'); }
  click(i) {
    if (this.onSquare) return this.onSquare(i);
    if (!this.on) return;
    const p = this.b[i];
    if (this.pick != null && this.targets.includes(i)) { const f = this.pick; this.pick = null; this.onMove(f, i); return; }
    this.mark();
    if (p !== '.' && p !== 'D' && Chess.white(p) && this.can(i)) { this.pick = i; this.targets = Chess.legal(this.b, i); this.mark(this.targets, 'dot'); this.targets.forEach(t => this.sq[t].classList.toggle('cap', this.b[t] !== '.')); this.sq[i].classList.add('sel'); } else this.pick = null;
  }
  fog(on) { const see = new Set(); this.b.forEach((p, i) => { if (p !== '.' && Chess.white(p)) { see.add(i); Chess.reach(this.b, i).forEach(t => see.add(t)); } }); this.sq.forEach((s, i) => { const f = on && !see.has(i); if (this.pc[i]) this.pc[i].style.opacity = f ? 0 : 1; if (f) s.setAttribute('aria-label', Chess.N(i) + ', hidden in fog'); else this.label(i); }); this.fx.fog(on, see); }
}

/* ---------- the game's own board effects, redrawn for the browser ----------
   Same numbers as the game: a square is 70 wide, and the times are the game's. */
const FXIMG = {}; const fxImage = n => FXIMG[n] ||= Object.assign(new Image(), { src: `art/fx/${n}.webp` });
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
let fogCloud; function fogTexture() { // soft grey noise, blurred, the way the game makes it
  if (fogCloud) return fogCloud; const N = 512, R = 5, W = N + 1, src = new Uint32Array(W * W), c = document.createElement('canvas'); c.width = c.height = N; const g = c.getContext('2d'), im = g.createImageData(N, N);
  for (let y = 0; y < N; y++) for (let x = 0, row = 0; x < N; x++) { row += Math.random() * 256 | 0; src[(y + 1) * W + x + 1] = src[y * W + x + 1] + row; }
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const a = Math.max(0, y - R), b = Math.min(N - 1, y + R) + 1, l = Math.max(0, x - R), r = Math.min(N - 1, x + R) + 1, v = clamp((src[b * W + r] - src[a * W + r] - src[b * W + l] + src[a * W + l]) / ((b - a) * (r - l)) | 0, 40, 185), i = (y * N + x) * 4; im.data[i] = im.data[i + 1] = im.data[i + 2] = v; im.data[i + 3] = 115 + (v - 40) * 80 / 145; }
  g.putImageData(im, 0, 0); return fogCloud = c;
}
const TINT = {}; function tinted(name, key, mul, add) { // colour a sprite: value * mul + add
  if (TINT[key]) return TINT[key]; const i = fxImage(name); if (!i.complete || !i.naturalWidth) return null;
  const c = document.createElement('canvas'); c.width = i.naturalWidth; c.height = i.naturalHeight; const g = c.getContext('2d'); g.drawImage(i, 0, 0);
  try { const d = g.getImageData(0, 0, c.width, c.height), p = d.data; for (let k = 0; k < p.length; k += 4) for (let n = 0; n < 3; n++) p[k + n] = p[k + n] * mul[n] + add[n]; g.putImageData(d, 0, 0); }
  catch (e) { g.globalCompositeOperation = 'source-atop'; g.globalAlpha = mul[0] ? .35 : 1; g.fillStyle = `rgb(${add.map((a, n) => mul[0] ? mul[n] * 170 : a)})`; g.fillRect(0, 0, c.width, c.height); } // opened as a file: the browser won't hand over pixels
  return TINT[key] = c;
}
class BoardFx {
  constructor(bd) { this.bd = bd; this.list = []; this.phase = [0, 0]; }
  get calm() { return typeof calm !== 'undefined' && calm; }
  layer(key, pad, before) { // pad: how far the drawing may spill over the board, in boards
    if (this[key]) return this[key]; const c = document.createElement('canvas'); c.className = 'fx'; c.setAttribute('aria-hidden', 'true'); c.style.inset = -pad * 100 + '%'; c.style.width = c.style.height = (1 + 2 * pad) * 100 + '%';
    before ? this.bd.el.insertBefore(c, before) : this.bd.el.append(c); c.pad = pad; return this[key] = c;
  }
  begin(c) { const w = this.bd.el.clientWidth * (1 + 2 * c.pad), px = Math.round(w * Math.min(1.5, devicePixelRatio || 1)); if (c.width !== px) c.width = c.height = px; const g = c.getContext('2d'), k = px / (560 * (1 + 2 * c.pad)); g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, px, px); g.setTransform(k, 0, 0, k, 560 * c.pad * k, 560 * c.pad * k); return g; }
  add(draw, ms, done) { this.list.push({ draw, ms, done, t0: performance.now() }); this.kick(); }
  kick() { if (!this.raf) { this.last = performance.now(); this.raf = requestAnimationFrame(t => this.frame(t)); } }
  clear() { this.list = []; this.fogOn = this.fogA = 0; this.rings = null; ['over', 'mist'].forEach(k => { const c = this[k]; if (c) c.getContext('2d').clearRect(0, 0, c.width, c.height), c.getContext('2d').setTransform(1, 0, 0, 1, 0, 0), c.width = c.width; }); }
  frame(now) {
    this.raf = 0; if (!this.bd.el.isConnected) return; const dt = Math.min(.05, (now - this.last) / 1000); this.last = now;
    const seen = !this.bd.el.closest('section') || this.bd.el.closest('section').classList.contains('on') || !document.documentElement.classList.contains('js');
    if (seen && (this.fogA > 0 || this.fogOn)) this.drawFog(dt);
    if (seen || this.list.length) { if (this.list.length || this.rings) { const g = this.begin(this.layer('over', .5)); if (this.rings) this.drawRing(g, now); for (const f of this.list.slice()) { const t = now - f.t0; g.save(); f.draw(g, Math.min(t, f.ms), now); g.restore(); if (t >= f.ms && !f.over) { f.over = true; if (!f.stay) this.list = this.list.filter(x => x !== f); if (f.done) f.done(); } } } }
    if (this.list.some(f => !f.over) || (!this.calm && (this.rings || this.fogOn)) || this.fogA > 0 && this.fogA < 1) this.kick();
  }
  /* a taken piece swells a touch, then shrinks and drifts up to the square above */
  taken(e) {
    if (this.calm) return e.remove(); this.bd.layer.prepend(e); const tilt = (Math.random() < .5 ? -1 : 1) * (6 + Math.random() * 6), sm = x => x * x * (3 - 2 * x), K = [];
    for (let i = 0; i <= 20; i++) { const t = i / 20, k = (t - .18) / .82, s = t < .18 ? 1 + .1 * (1 - (1 - t / .18) ** 3) : 1.1 * (1 - sm(k)); K.push({ transform: `translateY(${-100 * sm(t)}%) rotate(${tilt * t}deg) scale(${s})`, opacity: .55 * (t < .18 ? 1 : 1 - k * k) }); }
    e.animate(K, { duration: 520 }).onfinish = () => e.remove(); setTimeout(() => e.remove(), 900);
  }
  /* fog of war: a rolling grey cloud over every square you can't see */
  fog(on, see) { this.see = see; this.fogOn = on ? 1 : 0; if (this.calm) this.fogA = this.fogOn; else if (on && !this.fogA) this.fogA = .01; if (this.calm) { this.last = 0; this.drawFog(0); } else this.kick(); }
  drawFog(dt) {
    const g = this.begin(this.layer('mist', 0, this.bd.layer)), T = fogTexture(), m = 441; if (!this.calm) this.fogA = clamp(this.fogA + (this.fogOn ? .08 : -.08)); this.phase[0] += 20 * dt; this.phase[1] += 8.75 * dt; const [px, py] = this.phase;
    for (let i = 0; i < 64; i++) { if (this.see.has(i)) continue; const c = i % 8, r = i >> 3; g.globalAlpha = this.fogA; g.drawImage(T, (px + c * 63 + r * 37) % m | 0, (py + c * 29 + r * 61) % m | 0, 70, 70, c * 70, r * 70, 70, 70); g.globalAlpha = 1; g.fillStyle = `rgba(10,12,16,${(120 + 18 * (.5 + .5 * Math.sin((px + r * 21 + c * 17) * .04))) / 255 * this.fogA})`; g.fillRect(c * 70, r * 70, 70, 70); }
  }
  /* three-check: rings pulse from the king, faster and redder with every check */
  ring(sq, checks) { this.rings = sq == null ? null : { sq, checks, t0: performance.now() }; if (!this.calm) this.kick(); }
  drawRing(g, now) {
    const { sq, checks, t0 } = this.rings, gap = [5000, 3000, 1000][checks], col = ['170,255,85', '255,186,78', '255,80,80'][checks], dur = clamp(gap * .72, 500, 1400), t = (now - t0) % gap; if (t > dur) return; let p = t / dur; if (checks === 1) p = Math.min(1, p * 1.15);
    const band = 10 - 3 * p, r = 18.2 + p * (105 - band / 2 - 18.2), a = clamp(.72 * (1 - p) ** .95 * [1, 1.14, 1.474][checks] * 1.1), out = r + band / 2, f = Math.max(1.2, band * .45); this.halo(g, sq, r - band / 2, out, f, col, [46, 220, 160, 22].map(x => x / 255 * a));
  }
  halo(g, sq, inn, out, f, col, A) { const x = sq % 8 * 70 + 35, y = (sq >> 3) * 70 + 35, G = out + f, s = g.createRadialGradient(x, y, 0, x, y, G), S = v => clamp(v / G); [[0, 0], [S(inn - f), A[0]], [S(inn), A[1]], [S(out), A[2]], [S(out + f * .9), A[3]], [1, 0]].forEach(([o, a]) => s.addColorStop(o, `rgba(${col},${a})`)); g.fillStyle = s; g.beginPath(); g.arc(x, y, G, 0, 7); g.fill(); }
  /* atomic: the flash, the line of light, then the cloud, white to warm to grey */
  explode(sq) {
    ['smoke', 'flash'].forEach(fxImage); const cx = sq % 8 * 70 + 35, cy = (sq >> 3) * 70 + 35, base = cy - 35 + 70 * .58, el = this.bd.el;
    if (this.calm) return;
    const K = []; for (let i = 0; i <= 14; i++) { const a = 1.0 * (1 - i / 14) ** 1.8; K.push({ transform: `translate(${(Math.random() * 2 - 1) * a}%,${(Math.random() * 2 - 1) * a}%)` }); } el.animate(K, { duration: 280 });
    this.add((g, t) => {
      const ap = clamp(t / 100), lf = clamp((t - 1200) / 550), ls = clamp(t / 1750), w = 8.05 * (.6 + .4 * ap) * (1 - ls) ** .9;
      if (lf < 1 && w > .22) { const a = .96 * (.7 + .3 * ap) * (1 - lf) ** 1.15, k = 1 - (1 - lf) ** 1.75, x1 = cx * k, x2 = 560 - (560 - cx) * k; g.lineCap = 'round'; [[3.1, .16, '#ff402c'], [2.1, .28, '#ffe176'], [1, 1, '#fff']].forEach(([m, o, c]) => { g.globalAlpha = a * o; g.strokeStyle = c; g.lineWidth = w * m; g.beginPath(); g.moveTo(x1, cy); g.lineTo(x2, cy); g.stroke(); }); }
      const fl = fxImage('flash');
      if (t < 500 && fl.naturalWidth) { const o = clamp((t - 100) / 400), a = t < 100 ? .7 + .3 * ap : 1 - o, s = t < 100 ? .6 + .4 * ap : 1 - .55 * o, h = 40.39 * 8.6 * 1.5 * s, wd = h * fl.naturalWidth / fl.naturalHeight, put = (i, k, al) => { if (i) { g.globalAlpha = clamp(a * al); g.drawImage(i, cx - wd * k / 2, cy - h * k / 2, wd * k, h * k); } };
        const R = tinted('flash', 'fr', [1, .3, .22], [4, 0, 0]), Y = tinted('flash', 'fy', [1, .88, .26], [10, 8, 0]); put(R, 1.94, .08); put(R, 1.76, .13); put(R, 1.58, .2); put(Y, 1.46, .15); put(Y, 1.3, .24); put(Y, 1.18, .34); put(fl, 1.13, .36); put(fl, 1.02, 1); }
      if (t > 38 && t < 180) { const u = (t - 38) / 142, a = (1 - u) ** .72, r = 70 * (.52 + 1.18 * (1 - (1 - u) ** 3)), s = g.createRadialGradient(cx, cy, 0, cx, cy, r); [[0, 1], [.28, .93], [.68, .59], [1, 0]].forEach(([k, v]) => s.addColorStop(k, `rgba(255,252,238,${v * a})`)); g.globalAlpha = 1; g.fillStyle = s; g.beginPath(); g.arc(cx, cy, r, 0, 7); g.fill(); }
      const st = t - 100, u = clamp(st / 3200); if (st < 0 || u >= 1) return;
      const env = u < .15625 ? u / .15625 : u > .875 ? (1 - (u - .875) / .125) ** 1.45 : 1, ph = Math.min(1, u * 1.03), rise = .72 * 1.3 * 70 * ph ** .86, sc = (.28 + .09 * ph) * 1.3;
      g.translate(cx, base); g.scale(1.837, 1.837); g.translate(0, -rise); g.scale(sc, sc); const put = (i, a, k = 1) => { if (i && a > .01) { g.globalAlpha = clamp(a); g.drawImage(i, -i.width * k / 2, -i.height * k / 2, i.width * k, i.height * k); } };
      const W = tinted('smoke', 'sw', [0, 0, 0], [255, 255, 255]), Y = tinted('smoke', 'sy', [0, 0, 0], [255, 214, 46]), H = tinted('smoke', 'sh', [1.06, .92, .78], [14, 6, 0]), Q = tinted('smoke', 'sg', [.62, .62, .62], [6, 6, 6]);
      const warm = clamp((u - .3125) / .40625), grey = clamp((u - .71875) / .3125); put(Y, env * .36 * (1 - warm), 1.3 * .8 * (1.12 + .06 * Math.max(0, 1 - u / .3125)));
      if (warm < 1) { put(W, env); put(H, env * warm); } else { put(H, env); put(Q, env * grey); }
    }, 3320);
  }
  /* the third check: the king turns white hot, then shatters */
  shatter(sq, piece, done) {
    const e = this.bd.pc[sq], x = sq % 8 * 70, y = (sq >> 3) * 70; this.bd.check(false); if (this.calm || !e) return done(); const im = new Image(); im.src = this.bd.src(piece); const hot = document.createElement('canvas'); hot.width = hot.height = 70; let shards;
    im.decode().catch(() => {}).then(() => { const h = hot.getContext('2d'); h.drawImage(im, 0, 0, 70, 70); h.globalCompositeOperation = 'source-in'; h.fillStyle = '#fff'; h.fillRect(0, 0, 70, 70); e.style.opacity = 0;
      shards = []; for (let a = 0; a < 70; a += 12) for (let b = 0; b < 70; b += 12) { const dx = a + 6 - 35, dy = b + 6 - 35, l = Math.max(6, Math.hypot(dx, dy)); if (Math.abs(dx) > 26 || Math.abs(dy) > 31) continue; const v = 150 + l * 3.5, n = 3 + (Math.random() * 4 | 0); shards.push({ a, b, vx: dx / l * v, vy: dy / l * v, s: (dx >= 0 ? 1 : -1) * (.8 + l / 28), p: Array.from({ length: n }, (_, i) => { const q = 6.283 * i / n + (Math.random() - .5) * .65; return [Math.cos(q) * 15 * (.5 + Math.random() * .6), Math.sin(q) * 15 * (.5 + Math.random() * .6)]; }) }); }
      this.add((g, t) => {
        const pre = clamp(t / 2300), after = t - 2300, dark = after < 0 ? 170 * pre ** 1.35 : after < 1000 ? 170 : 170 * (1 - clamp((after - 1000) / 2200)); g.fillStyle = `rgba(0,0,0,${dark / 255})`; g.fillRect(0, 0, 560, 560); const cx = x + 35, cy = y + 35;
        if (after < 0) { const r = 70 * (1.4 + 2.4 * pre), s = g.createRadialGradient(cx, cy, 0, cx, cy, r); s.addColorStop(0, `rgba(255,245,225,${.59 * pre})`); s.addColorStop(.3, `rgba(255,200,140,${.31 * pre})`); s.addColorStop(1, 'rgba(255,180,120,0)'); g.globalAlpha = .9 * pre; g.fillStyle = s; g.beginPath(); g.rect(-60, -60, 680, 680); g.fill(); const k = .35 + 2 * pre; g.translate(cx + (Math.random() * 2 - 1) * k, cy + (Math.random() * 2 - 1) * k); g.scale(1 + .28 * pre, 1 + .28 * pre); g.globalAlpha = .96; g.drawImage(im, -35, -35, 70, 70); g.globalAlpha = .96 * pre; g.drawImage(hot, -35, -35); return; }
        const u = after / 900; if (u >= 1) return; const ph = Math.min(1, u * 3.4), band = 46 - 14 * ph, r = 38 + ph * Math.hypot(Math.max(cx, 560 - cx), Math.max(cy, 560 - cy)), A = .98 * (1 - ph) ** 1.35; if (A > .01) { g.save(); g.beginPath(); g.rect(0, 0, 560, 560); g.clip(); this.halo(g, sq, r - band / 2, r + band / 2, band * .28, '255,255,255', [16, 210, 128, 10].map(v => v / 255 * A)); g.restore(); }
        g.fillStyle = '#fff'; g.shadowColor = '#fff'; g.shadowBlur = 14; g.globalAlpha = (1 - u) ** 1.02; shards.forEach(s => { g.save(); g.translate(x + s.a + 6 + s.vx * u, y + s.b + 6 + s.vy * u); g.rotate(s.s * u); g.beginPath(); s.p.forEach(([p, q], i) => i ? g.lineTo(p, q) : g.moveTo(p, q)); g.fill(); g.restore(); });
      }, 5500); setTimeout(() => { if (e.isConnected) { e.style.opacity = 1; if (!this.calm) e.animate([{ opacity: 0, transform: 'scale(.88)' }, { opacity: 1, transform: 'none' }], { duration: 450, easing: 'ease-out' }); } done(); }, 3460);
    });
  }
  /* the end of a game: both kings' squares fill with colour, then shrink to a badge */
  end(list) {
    this.bd.check(false);
    const ease = o => o < .5 ? 2 * o * o : 1 - (-2 * o + 2) ** 2 / 2;
    const f = { t0: performance.now() - (this.calm ? 1600 : 0), ms: 1560, stay: true, draw: (g, t) => list.forEach(([sq, kind]) => {
      const [label, col] = { win: ['Winner', '98,170,64'], mate: ['Checkmate', '214,76,64'], blast: ['Exploded', '214,76,64'], three: ['3 checks', '214,76,64'], hill: ['Hill', '214,76,64'] }[kind], x = sq % 8 * 70, y = (sq >> 3) * 70, i = clamp(t / 200), o = clamp((t - 1300) / 260), I = 1 - (1 - i) ** 2, O = ease(o), sA = I * (1 - Math.min(1, o * 2.2)), pop = i >= 1 ? 1 : 1 - Math.exp(-6 * i) * Math.cos(i * 3 * Math.PI);
      if (sA > .01) { g.fillStyle = `rgba(${col},${sA})`; g.fillRect(x, y, 70, 70); }
      const cx = x + 35 + (64.4 - 35) * O, cy = y + 35 + (5.95 - 35) * O, d = 54.6 + (28 - 54.6) * O; g.save(); g.translate(cx, cy); g.scale(pop, pop); if (O > .01) { g.fillStyle = `rgba(0,0,0,${.22 * O})`; g.beginPath(); g.arc(.5, 2, d / 2, 0, 7); g.fill(); g.fillStyle = `rgba(${col},${O})`; g.beginPath(); g.arc(0, 0, d / 2, 0, 7); g.fill(); } this.glyph(g, kind, d / 28); g.restore();
      const lA = I * (1 - Math.min(1, O * 1.8)); if (lA > .01) { g.save(); g.font = '800 13.3px Baloo'; const ph = 18.9, pw = g.measureText(label).width + 17, px = clamp(x + 70 - pw * .42, 1, 559 - pw), py = Math.max(1, y - 5.7); g.globalAlpha = lA; g.translate(px + pw / 2, py + ph / 2); g.scale(pop, pop); g.fillStyle = '#fff'; g.shadowColor = 'rgba(0,0,0,.3)'; g.shadowOffsetY = 1.5; g.beginPath(); g.roundRect(-pw / 2, -ph / 2, pw, ph, ph / 2); g.fill(); g.shadowColor = 'transparent'; g.fillStyle = `rgb(${col})`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(label, 0, 1.5); g.restore(); }
    }) }; this.list.push(f); this.kick();
  }
  glyph(g, kind, u) {
    g.fillStyle = g.strokeStyle = '#fff'; g.lineWidth = 2.6 * u; g.lineCap = g.lineJoin = 'round'; const P = (a, fill = true, close = true) => { g.beginPath(); a.forEach(([x, y], i) => i ? g.lineTo(x * u, y * u) : g.moveTo(x * u, y * u)); if (close) g.closePath(); fill ? g.fill() : g.stroke(); };
    if (kind === 'win') { P([[-8, 5], [-9, -5], [-4, -1], [0, -7], [4, -1], [9, -5], [8, 5]]); g.beginPath(); g.roundRect(-8 * u, 6 * u, 16 * u, 2.6 * u, u); g.fill(); }
    else if (kind === 'mate') [[[-2.5, -7.5], [-4.5, 7.5]], [[4.5, -7.5], [2.5, 7.5]], [[-7.5, -2.8], [7.5, -2.8]], [[-8, 2.8], [7, 2.8]]].forEach(l => P(l, false, false));
    else if (kind === 'blast') P(Array.from({ length: 16 }, (_, i) => { const a = Math.PI * i / 8 - Math.PI / 2, r = i % 2 ? 4.2 : 9; return [Math.cos(a) * r, Math.sin(a) * r]; }));
    else if (kind === 'hill') { P([[-9, 7], [0, -3], [9, 7]]); g.lineWidth = 1.8 * u; P([[0, -3], [0, -9]], false, false); P([[0, -9], [5, -7.5], [0, -6]]); }
    else { g.font = `800 ${15 * u}px Baloo`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('3+', 0, 1.2 * u); }
  }
  /* the duck is thrown: up and over, leaning, landing with a squash and a hop */
  throwDuck(e, from, to) {
    const x = (to % 8 - from % 8), y = (to >> 3) - (from >> 3), len = Math.max(.01, Math.hypot(x, y)), dir = x ? Math.sign(x) : y >= 0 ? 1 : -1, bend = Math.random() < .5 ? -1 : 1, K = []; if (this.calm) return;
    for (let i = 0; i <= 40; i++) { const t = i / 40; let px, py, lift, tilt, sx = 1, sy = 1; if (t < .8) { const u = t / .8, q = u < .5 ? 2 * u * u : 1 - (-2 * u + 2) ** 2 / 2, b = .24 * Math.min(1, len / 2) * bend * Math.sin(Math.PI * q), v = Math.sin(Math.PI * q); px = x * (q - 1) - y / len * b; py = y * (q - 1) + x / len * b; lift = Math.min(1.5, .5 + .13 * len) * 4 * q * (1 - q); tilt = dir * (26 * Math.sin(2 * Math.PI * q) * (1 - .35 * q) + 7 * Math.sin(q * 5 * Math.PI) * (1 - q)); sx = 1 - .07 * v; sy = 1 + .09 * v; } else { const v = (t - .8) / .2, h = Math.max(0, 1 - v / .35); px = py = 0; lift = .15 * Math.sin(Math.PI * v) * (1 - .4 * v); sx = 1 + .2 * h; sy = 1 - .17 * h; tilt = dir * -9 * Math.sin(Math.PI * v) * (1 - v); } K.push({ transform: `translate(${px * 100}%,${(py - lift) * 100}%) rotate(${tilt}deg) scale(${sx},${sy})` }); }
    e.animate(K, { duration: 520 });
  }
}
