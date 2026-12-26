const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const root = document.documentElement;
let calm = matchMedia('(prefers-reduced-motion: reduce)').matches || root.classList.contains('still');
const wait = ms => new Promise(r => setTimeout(r, ms));

/* A text box that never changes size: it is always as big as its longest message,
   so a new message can't push the page around. Returns the function that writes to it. */
function steady(el, all) {
  if (el.classList.contains('steady')) { const l = el.firstElementChild; return t => { l.textContent = t; }; } // already sized when the page was built
  const live = document.createElement('span'); live.textContent = el.textContent; el.textContent = ''; el.classList.add('steady'); el.append(live);
  [...new Set(all)].forEach(m => { const g = document.createElement('i'); g.dataset.g = m; g.setAttribute('aria-hidden', true); el.append(g); });
  return t => { live.textContent = t; };
}
/* little reactions used all over the place */
const hopEl = e => { if (!calm && e) e.animate([{ transform: 'none' }, { transform: 'translateY(-14%) scale(1.06)' }, { transform: 'none' }], { duration: 260, easing: 'ease-out' }); };
const nod = e => { if (!calm && e) e.animate([{ transform: 'none' }, { transform: 'translateY(-10px) rotate(-3deg)' }, { transform: 'none' }], { duration: 360, easing: 'ease-out' }); };
const shake = e => { if (!calm && e) e.animate([0, -9, 8, -6, 4, 0].map(x => ({ transform: `translate(${x}px,${-x / 2}px)` })), { duration: 380 }); };
function burst(el) {
  if (calm) return;
  const r = el.getBoundingClientRect(), box = document.createElement('div'); box.className = 'burst'; box.style.left = r.left + r.width / 2 + 'px'; box.style.top = r.top + r.height / 2 + 'px'; document.body.append(box);
  for (let i = 0; i < 26; i++) {
    const s = document.createElement('i'), a = Math.random() * 6.28, d = Math.max(110, r.width * .5) * (.5 + Math.random() * .8), x = Math.cos(a) * d, y = Math.sin(a) * d; s.style.background = ['#ffc531', '#fff', '#5279a9', '#e5484d', '#19b5a5'][i % 5]; box.append(s);
    s.animate([{ transform: 'scale(.3)' }, { transform: `translate(${x}px,${y - 60}px) rotate(${Math.random() * 500 - 250}deg)`, offset: .5, easing: 'ease-in' }, { transform: `translate(${x * 1.1}px,${y + 190}px) rotate(${Math.random() * 700 - 350}deg) scale(.2)` }], { duration: 1000 + Math.random() * 400, easing: 'cubic-bezier(.1,.8,.4,1)', fill: 'forwards' });
  }
  setTimeout(() => box.remove(), 1500);
}

/* a short note that floats over the page instead of pushing it */
let toastTimer; function toast(html) { let t = $('.toast'); if (!t) { t = document.createElement('p'); t.className = 'toast'; t.setAttribute('role', 'status'); document.body.append(t); } t.innerHTML = html; t.classList.remove('out'); void t.offsetWidth; clearTimeout(toastTimer); toastTimer = setTimeout(() => t.classList.add('out'), 6500); }

/* ---------- menu ---------- */
const burger = $('.burger');
burger.addEventListener('click', () => { const o = document.body.classList.toggle('menu'); burger.setAttribute('aria-expanded', o); });
addEventListener('keydown', e => { if (e.key === 'Escape') { document.body.classList.remove('menu'); burger.setAttribute('aria-expanded', false); } });

/* ================= everything that belongs to one page =================
   start() brings the page on screen to life, stop() puts it to rest before the next one takes its place. */
let atRest = [];
const stop = () => { atRest.forEach(f => f()); atRest = []; };
function start() {
const setInterval = (f, t) => { const i = window.setInterval(f, t); atRest.push(() => clearInterval(i)); return i; };
const addEventListener = (t, f) => { window.addEventListener(t, f); atRest.push(() => window.removeEventListener(t, f)); };

/* ---------- downloads ----------
   The links in the pages point at version 1.3.0 and work by themselves.
   This asks GitHub for the newest release and moves every link and number to it. */
const REPO = 'Curious3dofficial/scaccomatto-full-site';
const os = root.dataset.os; // worked out in the page's head, before anything is drawn
$$('.dl-main').forEach(box => { const mine = $(`[data-dl="${os === 'lin' ? 'deb' : 'exe'}"]`, box); if (mine) { box.prepend(mine); if (os === 'win' || os === 'lin') mine.classList.add('gold'), $$('.btn', box).forEach(b => b !== mine && b.classList.remove('gold')); } });
if (os === 'phone' || os === 'other') $$('.dl-note').forEach(n => n.textContent = 'Scaccomatto runs on Windows and Linux computers. Open this page on one of those to install it.');
function newest(rel) {
  if (!rel || !rel.assets) return;
  const find = { exe: /setup.*\.exe$/i, deb: /\.deb$/i, zip: /portable.*\.zip$/i };
  for (const k in find) { const a = rel.assets.find(x => find[k].test(x.name)); if (!a) continue; $$(`[data-dl="${k}"]`).forEach(l => l.href = a.browser_download_url); $$(`[data-size="${k}"]`).forEach(l => l.textContent = Math.round(a.size / 1048576) + ' MB'); if (k === 'deb') $$('.debname').forEach(l => l.textContent = a.name); }
  const v = (rel.tag_name || '').replace(/^v/, '').split('.').slice(0, 3).join('.'); if (v) $$('.ver').forEach(l => l.textContent = v);
}
(async () => {
  let rel; try { rel = JSON.parse(sessionStorage.getItem('release')); } catch {}
  if (!rel) try { const r = await fetch(`https://api.github.com/repos/${REPO}/releases/latest`); if (r.ok) { const d = await r.json(); rel = { tag_name: d.tag_name, assets: (d.assets || []).map(a => ({ name: a.name, size: a.size, browser_download_url: a.browser_download_url })) }; try { sessionStorage.setItem('release', JSON.stringify(rel)); } catch {} } } catch {}
  if (rel) newest(rel);
})();
$$('[data-copy]').forEach(b => { const label = steady(b, ['Copy', 'Copied']), first = b.firstElementChild.textContent; b.addEventListener('click', async () => { try { await navigator.clipboard.writeText($(b.dataset.copy).textContent); label('Copied'); } catch { getSelection().selectAllChildren($(b.dataset.copy)); toast('The text is selected. Press Ctrl+C to copy it.'); } setTimeout(() => label(first), 1800); }); });

/* ---------- the cast on the wall ---------- */
$$('.cast button').forEach(b => b.addEventListener('click', () => { $$('.cast button').forEach(x => x !== b && x.classList.remove('talk')); b.classList.toggle('talk'); }));
const wd = $('.wallduck'); if (wd) wd.addEventListener('click', () => { wd.classList.add('talk'); hopEl($('img', wd)); setTimeout(() => wd.classList.remove('talk'), 1400); });

/* ---------- find the checkmate ---------- */
const mate = $('#mate');
if (mate) {
  const P = [
    ['6k1/5ppp/8/8/8/8/5PPP/3R2K1', 'His own pawns are blocking the way out. One move ends it.'],
    ['6rk/6pp/7N/8/8/8/5PPP/6K1', 'The king is boxed in by his own army. The horse can finish it.'],
    ['r1bqkb1r/pppp1ppp/2n2n2/4p2Q/2B1P3/8/PPPP1PPP/RNB1K1NR', 'Your queen and bishop are both looking at the same square.']];
  let n = 0, busy = false; const bd = new Board(mate, P[0][0]), kings = () => [[bd.b.indexOf('K'), 'win'], [bd.b.indexOf('k'), 'mate']], sayEl = $('#mate-say'), next = $('#mate-next'), won = $('#mate-won'), pips = $$('.pips i');
  const DONE = ['Clean. He never had a square to run to.', 'A knight and nothing else. Lovely.', 'That one has caught nearly everybody at least once.'], SOFT = 'That lets him breathe. Look for a check he can\'t answer.', BLOCK = 'Check, but Black can still answer it. Try again.', RUN = 'Check, but the king slips away to ';
  const say = steady(sayEl, [...P.map(p => p[1]), ...DONE, SOFT, BLOCK, RUN + 'h8. Try again.']), label = steady(next, ['Next one', 'Start again']), gone = g => { next.classList.toggle('gone', g); next.disabled = g; };
  const show = k => { n = k; won.hidden = true; gone(true); bd.load(P[k][0]); say(P[k][1]); busy = false; pips.forEach((p, i) => p.className = i < k ? 'done' : i === k ? 'now' : ''); };
  bd.playable(async (f, t) => {
    if (busy) return; busy = true; const old = bd.b.slice(); bd.move(f, t); await wait(320);
    const chk = Chess.inCheck(bd.b, false), out = Chess.all(bd.b, false);
    if (chk && !out.length) { won.hidden = false; bd.fx.end(kings()); burst(mate); nod($('.coach img')); pips[n].className = 'done'; say(DONE[n]); gone(false); label(n < 2 ? 'Next one' : 'Start again'); next.focus({ preventScroll: true }); return; }
    const k = bd.b.indexOf('k'), run = out.find(m => m[0] === k);
    nod($('.coach img')); say(chk ? (run ? `${RUN}${Chess.N(run[1])}. Try again.` : BLOCK) : SOFT);
    bd.sq[t].classList.add('bad'); await wait(700); bd.load(old); busy = false;
  });
  next.addEventListener('click', () => show((n + 1) % 3)); show(0);
}

/* ---------- pick your opponent ---------- */
const pick = $('#pick');
if (pick) $$('[role=tab]', pick).forEach((b, i, all) => {
  const go = () => { all.forEach(x => { x.setAttribute('aria-selected', x === b); x.tabIndex = x === b ? 0 : -1; }); $$('.fighter', pick).forEach(f => { const off = f.id !== b.getAttribute('aria-controls'); f.classList.toggle('off', off); f.inert = off; }); pick.classList.add('cheer'); clearTimeout(pick.t); pick.t = setTimeout(() => pick.classList.remove('cheer'), 1600); };
  b.addEventListener('click', go);
  b.addEventListener('keydown', e => { const d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0; if (d) { const x = all[(i + d + all.length) % all.length]; x.click(); x.focus(); } });
});

/* ---------- six letters ---------- */
const code = $('#code');
if (code) {
  // six birds carry the code from Henry to Miguel, his laptop fills in, and both screens turn into the game
  const post = $('.sixmail'), fliers = $$('.flier', code), cards = $$('b', code), typed = $$('.ct', post), hosted = $$('.ht', post), boxes = $$('.slotbox', post), btn = $('#newcode'), label = steady(btn, ['Send the code', 'Make another code']), A = 'ABCDEFGHJKLMNPQRSTUVWXYZ'; let sent = false, busy = false;
  const arc = (el, dx, dy, lift, o) => el.animate(Array.from({ length: 13 }, (_, i) => { const t = i / 12, k = t * t * (3 - 2 * t); return { transform: `translate(${dx * k}px,${dy * k - lift * Math.sin(Math.PI * t)}px) scale(${1 - .45 * k})` }; }), { fill: 'forwards', ...o });
  const send = async () => {
    busy = true; const to = $('.writer.miguel .slotbox', post).getBoundingClientRect(); post.classList.add('sending');
    await Promise.all(fliers.map(async (f, i) => {
      if (!calm) { const n = 5 - i, r = f.getBoundingClientRect(), b = boxes[i].getBoundingClientRect(); await wait(n * 190); const a = arc(f, b.left + b.width / 2 - r.left - r.width / 2, b.top - r.top - r.height * .5, 90, { duration: 850 }); await a.finished.catch(() => {}); a.cancel(); f.classList.add('empty'); f.animate([{ transform: `translate(${b.left - r.left - r.width / 2}px,${b.top - r.top - r.height * .5}px) scale(.55)`, opacity: 1 }, { transform: `translate(${innerWidth - r.left + 200}px,-160px) scale(.8)`, opacity: 1 }], { duration: 800, easing: 'ease-in' }); }
      else f.classList.add('empty');
      typed[i].textContent = cards[i].textContent; boxes[i].setAttribute('fill', '#ffcf3f'); f.classList.add('away');
    }));
    await wait(calm ? 0 : 450); post.classList.add('playing'); post.classList.remove('sending'); if (!calm) burst($('.writer.miguel', post)); sent = true; busy = false; label('Make another code');
  };
  const fresh = () => {
    sent = false; post.classList.remove('playing'); label('Send the code');
    fliers.forEach((f, i) => { const c = A[Math.random() * A.length | 0]; cards[i].textContent = hosted[i].textContent = c; typed[i].textContent = ''; boxes[i].setAttribute('fill', '#34333b'); f.classList.remove('empty', 'away'); if (!calm) { const r = f.getBoundingClientRect(), h = $('.writer.henry', post).getBoundingClientRect(); f.animate([{ transform: `translate(${h.left + h.width / 2 - r.left}px,${h.top + 60 - r.top}px) scale(.3)`, opacity: 0 }, { opacity: 1, offset: .25 }, { transform: 'none' }], { duration: 750, delay: (5 - i) * 90, easing: 'cubic-bezier(.3,.7,.3,1.1)', fill: 'backwards' }); } });
  };
  btn.addEventListener('click', () => { if (!busy) sent ? fresh() : send(); });
}

/* ---------- game review ---------- */
const rev = $('#review-board');
if (rev) {
  const G = [['e2e4', 'e4', 'book', 'Book'], ['e7e5', 'e5', 'book', 'Book'], ['g1f3', 'Nf3', 'book', 'Book'], ['d7d6', 'd6', 'book', 'Book'], ['f1c4', 'Bc4', 'book', 'Book'], ['c8g4', 'Bg4', 'inaccuracy', 'Inaccuracy'], ['b1c3', 'Nc3', 'excellent', 'Excellent'], ['g7g6', 'g6', 'mistake', 'Mistake'], ['f3e5', 'Nxe5', 'brilliant', 'Brilliant'], ['g4d1', 'Bxd1', 'blunder', 'Blunder'], ['c4f7', 'Bxf7+', 'best', 'Best'], ['e8e7', 'Ke7', 'forced', 'Forced'], ['c3d5', 'Nd5#', 'best', 'Best']];
  const bd = new Board(rev), strip = $('#stamps'), st = document.createElement('img'), name = $('#rev-name'), btn = $('#rev-play'), label = steady(btn, ['Play the game', 'Pause']); let n = 0, timer;
  st.className = 'stamp'; st.alt = ''; st.hidden = true; rev.append(st);
  G.forEach((m, i) => { const li = document.createElement('li'); li.innerHTML = `<button type="button"><img src="art/stamps/${m[2]}.webp" alt="" width="44" height="44"><span>${m[1]}</span></button>`; li.firstChild.setAttribute('aria-label', `Move ${m[1]}, ${m[3]}`); li.firstChild.addEventListener('click', () => { stop(); go(i + 1); }); strip.append(li); });
  const one = i => { const [a, b] = [Chess.I(G[i][0].slice(0, 2)), Chess.I(G[i][0].slice(2))]; bd.move(a, b); return b; };
  function go(k) {
    let to; if (k === n + 1) to = one(n); else { bd.load(START); for (let i = 0; i < k; i++) to = one(i); } n = k;
    $$('li', strip).forEach((l, i) => { l.classList.toggle('on', i < k); l.classList.toggle('cur', i === k - 1); }); const c = $('.cur', strip); if (c) strip.scrollTo({ left: c.offsetLeft - strip.clientWidth / 2 + 30, behavior: calm ? 'auto' : 'smooth' });
    st.hidden = !k; if (k) { st.src = `art/stamps/${G[k - 1][2]}.webp`; st.style.left = (to % 8 + .92) * 12.5 + '%'; st.style.top = ((to >> 3) + .085) * 12.5 + '%'; if (!calm) st.animate([{ transform: 'scale(.7)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 160, easing: 'cubic-bezier(.2,.7,.3,1)' }); const rs = rev.closest('.review'); rs.classList.remove('thump'); void rev.offsetWidth; rs.classList.add('thump'); name.innerHTML = `${G[k - 1][1]} <b data-s="${G[k - 1][2]}">${G[k - 1][3]}</b>`; } else name.textContent = 'Press play';
  }
  const stop = () => { clearInterval(timer); timer = null; label('Play the game'); rev.closest('.review').classList.remove('running'); };
  const play = () => { if (n === G.length) go(0); label('Pause'); rev.closest('.review').classList.add('running'); timer = setInterval(() => { if (n === G.length) return stop(); go(n + 1); }, 1150); };
  btn.addEventListener('click', () => timer ? stop() : play()); go(0);
  if (!calm) new IntersectionObserver((e, o) => { if (e[0].isIntersecting) { o.disconnect(); play(); } }, { threshold: .6 }).observe(rev);
}

/* ---------- the seven arenas ---------- */
const demo = {
  classic(bd, say) {
    let first = true, busy = false, game = 0; const start = () => { game++; bd.load(START); say('You are White. Gary replies.'); first = true; busy = false; };
    bd.playable(async (f, t) => {
      if (busy) return; busy = true; const g = game; bd.move(f, t); await wait(550); if (g !== game) return; const ms = Chess.all(bd.b, false);
      if (!ms.length) { const won = Chess.inCheck(bd.b, false); if (won) bd.fx.end([[bd.b.indexOf('K'), 'win'], [bd.b.indexOf('k'), 'mate']]); return say(won ? 'Checkmate. Gary says well played.' : 'Stalemate. Gary calls it a win.'); }
      const edge = ms.find(m => m[0] === 15 && m[1] === 31), grab = ms.filter(m => bd.b[m[1]] !== '.'); let m = first && edge ? edge : grab.length ? grab[Math.random() * grab.length | 0] : ms[Math.random() * ms.length | 0];
      const took = bd.b[m[1]] !== '.'; bd.move(...m); say(first ? '"It\'s the one on the end."' : took ? 'Gary takes it. Gary takes everything.' : Chess.inCheck(bd.b, true) ? 'Check, apparently on purpose.' : ['Gary nods at his own move.', 'Gary has a plan. Probably.', 'Gary checks the grill.'][Math.random() * 3 | 0]); first = false; busy = false;
      if (!Chess.all(bd.b, true).length) { if (Chess.inCheck(bd.b, true)) bd.fx.end([[bd.b.indexOf('k'), 'win'], [bd.b.indexOf('K'), 'mate']]); say('Gary has beaten you. He is telling everyone.'); }
    }); return start;
  },
  chess960(bd, say, box) {
    const go = () => {
      if (!calm) { $$('.roll', box).forEach((e, i) => e.animate([{ transform: 'translateY(0)' }, { transform: 'translateY(-360px)' }], { duration: 260, iterations: 3 + i })); $('.lever', box).animate([{ transform: 'none' }, { transform: 'translateY(34px) scaleY(.6)' }, { transform: 'none' }], { duration: 420, easing: 'ease-out' }); }
      const r = Array(8), any = a => a[Math.random() * a.length | 0], free = () => [...Array(8).keys()].filter(i => !r[i]);
      r[any([0, 2, 4, 6])] = 'B'; r[any([1, 3, 5, 7])] = 'B'; r[any(free())] = 'Q'; r[any(free())] = 'N'; r[any(free())] = 'N'; const f = free(); r[f[0]] = 'R'; r[f[1]] = 'K'; r[f[2]] = 'R';
      const pool = {}; [...Array(8).keys()].forEach(i => { [[i, 0], [56 + i, 1]].forEach(([s]) => (pool[bd.b[s]] ||= []).push(bd.pc[s])); });
      r.forEach((p, i) => { [[i, p.toLowerCase()], [56 + i, p]].forEach(([s, q]) => { const e = pool[q].pop(); bd.pc[s] = e; bd.b[s] = q; bd.place(e, s); }); }); bd.b.forEach((_, i) => bd.label(i));
      say(r.join('') === 'RNBQKBNR' ? 'That\'s the normal one. One in 960.' : 'Both sides get the same shuffle. The king always starts between his rooks.');
    }; say('Both sides get the same shuffle. The king always starts between his rooks.'); return go;
  },
  king_of_the_hill(bd, say) {
    const hill = [27, 28, 35, 36], start = () => { bd.load('r3k2r/ppp2ppp/8/8/8/4K3/PPP2PPP/R6R'); bd.on = true; bd.tag(hill, 'hill'); say('Move your king onto one of the four middle squares.'); };
    bd.playable((f, t) => { bd.move(f, t); if (hill.includes(t)) { bd.on = false; bd.fx.end([[t, 'win'], [bd.b.indexOf('k'), 'hill']]); say('King on the hill. You win.'); } }, i => bd.b[i] === 'K'); return start;
  },
  three_check(bd, say, box) {
    const S = [['d1e2', 'e8f7'], ['e2f3', 'f7g6'], ['f3g3']]; let k = 0, busy = false; const lamps = $$('.lamps i', box);
    let game = 0; const reset = () => { game++; k = 0; busy = false; box.label && box.label(0); box.dataset.k = 0; bd.load('4k3/8/8/8/8/8/5PPP/3Q2K1'); lamps.forEach(l => l.className = ''); say('Three checks and the game is yours.'); bd.fx.ring(4, 0); };
    const mv = m => bd.move(Chess.I(m.slice(0, 2)), Chess.I(m.slice(2)));
    reset(); return async () => { if (k === 3) return reset(); if (busy) return; busy = true; const g = game; mv(S[k][0]); lamps[k].className = 'lit'; k++; box.dataset.k = k; say(['First check.', 'Second check. He\'s getting nervous.', 'Third check. White wins.'][k - 1]);
      const K = bd.b.indexOf('k'); if (k === 3) { box.label(1); bd.fx.ring(null); await wait(420); if (g === game) bd.fx.shatter(K, 'k', () => { if (g === game) bd.fx.end([[bd.b.indexOf('K'), 'win'], [K, 'three']]); }); return; }
      bd.fx.ring(K, k); await wait(900); if (g !== game) return; mv(S[k - 1][1]); bd.fx.ring(bd.b.indexOf('k'), k); busy = false; };
  },
  atomic(bd, say, box) {
    const F = 'r1bqkb1r/pppp1ppp/2n2n2/4p2Q/2B1P3/8/PPPP1PPP/RNB1K1NR'; let done = false;
    const reset = () => { done = false; box.label && box.label(0); bd.load(F); bd.sq[13].classList.add('bad'); say('White\'s queen can take the pawn on f7. Go on.'); };
    let game = 0; const boom = async () => { if (done) { game++; return reset(); } done = true; const g = ++game; bd.quiet = true; bd.move(31, 13); bd.quiet = false; box.label(1); await wait(185); if (g !== game) return; bd.fx.explode(13); await wait(calm ? 0 : 60); if (g !== game) return; const gone = []; for (let a = -1; a < 2; a++) for (let c = -1; c < 2; c++) { const q = (1 + c) * 8 + 5 + a; if (bd.b[q].toLowerCase() !== 'p') { if (bd.b[q] !== '.') gone.push(q); bd.drop(q); } } bd.drop(13); say('The queen, the bishop, the knight and the king are gone. White wins.'); await wait(calm ? 0 : 1500); if (g === game) bd.fx.end([[bd.b.indexOf('K'), 'win'], [4, 'blast']]); };
    bd.playable((f, t) => t === 13 && bd.b[f] === 'Q' ? boom() : (bd.mark(), say('Aim for f7.'))); return boom.reset = boom;
  },
  fog_of_war(bd, say, box) {
    let on = true; const F = 'r1bqk2r/ppp2ppp/2np1n2/2b1p3/2B1P3/2NP1N2/PPP2PPP/R1BQK2R'; bd.fog(true); say('Move a white piece and watch the fog shift.');
    bd.playable((f, t) => { bd.move(f, t); bd.fog(on); say(on ? 'You see what your pieces can reach. Nothing more.' : 'This is what was hiding.'); });
    return () => { on = !on; box.label(on ? 0 : 1); bd.fog(on); say(on ? 'Back in the dark.' : 'This is what was hiding.'); };
  },
  duck_chess(bd, say) {
    let d = 28; bd.add(d, 'D'); const T = ['Rude. Good, but rude.', 'Nobody can move through it. Nobody can take it.', 'The duck has no opinion about this.', 'Someone\'s bishop is very upset.'];
    let n = 0; const to = i => { if (bd.b[i] !== '.') return say(bd.b[i] === 'D' ? 'It has to move somewhere new.' : 'That square is taken.'); const e = bd.pc[d], from = d; delete bd.pc[d]; bd.b[d] = '.'; bd.label(d); d = i; bd.pc[i] = e; bd.b[i] = 'D'; bd.fx.throwDuck(e, from, i); bd.place(e, i); bd.label(i); dots(); say(T[n++ % 4]); }, dots = () => { bd.mark(bd.b.map((p, i) => p === '.' ? i : -1).filter(i => i >= 0), 'dot'); bd.tag([d], 'held'); };
    dots(); bd.onSquare = to; bd.el.classList.add('live'); bd.sq.forEach(s => s.tabIndex = 0); say('Click any empty square to put the duck there.');
    return () => { const e = bd.b.map((p, i) => p === '.' ? i : -1).filter(i => i >= 0); to(e[Math.random() * e.length | 0]); };
  }
};
/* everything the boards can say, so each box can be sized for its longest line */
const SAYS = {"mate": ["His own pawns are blocking the way out. One move ends it.", "The king is boxed in by his own army. The horse can finish it.", "Your queen and bishop are both looking at the same square.", "Clean. He never had a square to run to.", "A knight and nothing else. Lovely.", "That one has caught nearly everybody at least once.", "That lets him breathe. Look for a check he can't answer.", "Check, but Black can still answer it. Try again.", "Check, but the king slips away to h8. Try again."], "classic": ["You are White. Gary replies.", "Checkmate. Gary says well played.", "Stalemate. Gary calls it a win.", "\"It's the one on the end.\"", "Gary takes it. Gary takes everything.", "Check, apparently on purpose.", "Gary has beaten you. He is telling everyone."], "chess960": ["That's the normal one. One in 960.", "Both sides get the same shuffle. The king always starts between his rooks."], "king_of_the_hill": ["Move your king onto one of the four middle squares.", "King on the hill. You win."], "three_check": ["Three checks and the game is yours.", "Second check. He's getting nervous.", "Third check. White wins."], "atomic": ["White's queen can take the pawn on f7. Go on.", "The queen, the bishop, the knight and the king are gone. White wins.", "Aim for f7."], "fog_of_war": ["Move a white piece and watch the fog shift.", "You see what your pieces can reach. Nothing more.", "This is what was hiding."], "duck_chess": ["Click any empty square to put the duck there.", "Nobody can move through it. Nobody can take it.", "It has to move somewhere new.", "The duck has no opinion about this."]};
const LABELS = {"classic": ["Start over"], "chess960": ["Pull the lever"], "king_of_the_hill": ["Put him back"], "three_check": ["Give check", "Start again"], "atomic": ["Set it off", "Put it back"], "fog_of_war": ["Lift the fog", "Bring it back"], "duck_chess": ["Let the duck decide"]};
const FEN = { king_of_the_hill: 'r3k2r/ppp2ppp/8/8/8/4K3/PPP2PPP/R6R', atomic: 'r1bqkb1r/pppp1ppp/2n2n2/4p2Q/2B1P3/8/PPPP1PPP/RNB1K1NR', fog_of_war: 'r1bqk2r/ppp2ppp/2np1n2/2b1p3/2B1P3/2NP1N2/PPP2PPP/R1BQK2R', duck_chess: 'r1bqkbnr/pppp1ppp/2n5/8/2B1P3/5N2/PPPP1PPP/RNBQK2R' };
$$('.arena').forEach(a => { const k = a.id, el = $('.demo', a); if (!el) return; const bd = new Board(el, FEN[k]), out = steady($('.say', a), SAYS[k]), btn = $('.act', a), label = steady(btn, LABELS[k]); a.label = i => label(LABELS[k][i]); const act = demo[k](bd, out, a); if (k === 'king_of_the_hill' || k === 'classic') act(); if (k === 'atomic') { bd.sq[13].classList.add('bad'); out('White\'s queen can take the pawn on f7. Go on.'); } btn.addEventListener('click', act); });

/* ---------- board room wheel ---------- */
const rooms = $$('.wheel button'), roomName = rooms.length && steady($('#room-name'), rooms.map(b => b.dataset.n)), roomText = rooms.length && steady($('#room-text'), rooms.map(b => b.dataset.t));
$$('.wheel button').forEach(b => { const go = () => { $$('.wheel button').forEach(x => x.setAttribute('aria-pressed', x === b)); roomName(b.dataset.n); roomText(b.dataset.t); const w = b.parentNode, i = $$('.wheel button').indexOf(b); let d = i * 60 - (w.at || 0); d -= Math.round(d / 360) * 360; w.at = (w.at || 0) + d; $('.token').style.setProperty('--at', w.at - 90 + 'deg'); }; b.addEventListener('click', go); });

/* ---------- Argus watches the pointer ---------- */
const eyes = $('.eyes');
if (eyes && !calm && matchMedia('(hover:hover)').matches) { const P = $$('.pupil', eyes); let q; addEventListener('pointermove', e => { if (q) return; q = requestAnimationFrame(() => { q = 0; const r = eyes.getBoundingClientRect(); if (r.bottom < 0 || r.top > innerHeight) return; P.forEach(p => { const b = p.parentNode.getBoundingClientRect(), x = e.clientX - b.left - b.width / 2, y = e.clientY - b.top - b.height / 2, d = Math.hypot(x, y) || 1, m = Math.min(1, d / 160); p.setAttribute('transform', `translate(${(x / d * 24 * m).toFixed(1)} ${(y / d * 11 * m).toFixed(1)})`); }); }); }); }

/* ---------- workshop ---------- */
const shop = $('#shop');
const ripple = f => { for (let i = 0; i < 64; i++) setTimeout(() => f(i), calm ? 0 : (i % 8 + (7 - (i >> 3))) * 28); };
if (shop) { const bd = new Board(shop, 'r1bqk2r/ppp2ppp/2np1n2/2b1p3/2B1P3/2NP1N2/PPP2PPP/R1BQK2R', 'neo'); $$('[data-set]').forEach(b => b.addEventListener('click', () => { bd.set = b.dataset.set; ripple(i => { if (bd.pc[i]) { bd.pc[i].src = bd.src(bd.b[i]); hopEl(bd.pc[i]); } }); $$('[data-set]').forEach(x => x.setAttribute('aria-pressed', x === b)); })); $$('[data-col]').forEach(b => b.addEventListener('click', () => { const [l, d] = b.dataset.col.split(','); ripple(i => { bd.sq[i].style.setProperty('--l', l); bd.sq[i].style.setProperty('--d', d); }); $$('[data-col]').forEach(x => x.setAttribute('aria-pressed', x === b)); })); }

/* ---------- help search ---------- */
const find = $('#find');
if (find) find.addEventListener('input', () => { const q = find.value.trim().toLowerCase(); let n = 0; $$('.qa').forEach(d => { const hit = !q || q.split(/\s+/).every(w => d.textContent.toLowerCase().includes(w)); d.hidden = !hit; if (hit) n++; if (d.auto) { d.open = false; d.auto = false; } if (q && hit && n === 1 && !d.open) { d.auto = true; d.open = true; } }); $$('.qgroup').forEach(g => g.hidden = !$$('.qa', g).some(d => !d.hidden)); $('#none').hidden = !!n; });

/* ---------- picture viewer ---------- */
const box = $('#view');
if (box) { $$('.frame').forEach(f => f.addEventListener('click', () => { $('img', box).src = $('img', f).src; $('img', box).alt = $('img', f).alt; box.showModal(); })); box.addEventListener('click', () => box.close()); }

/* ---------- each section only moves while it is on screen ---------- */
const seen = new IntersectionObserver(es => es.forEach(e => { e.target.classList.toggle('on', e.isIntersecting); if (e.isIntersecting) e.target.classList.add('met'); }), { rootMargin: '-12% 0px -12% 0px' });
$$('main > section, .foot').forEach(s => seen.observe(s)); atRest.push(() => seen.disconnect());
const on = s => { const e = $(s); return e && e.classList.contains('on') && !calm && !document.hidden; };

/* the cast leans towards the pointer, and somebody always has something to say */
const hero = $('.hero');
if (hero) {
  hero.addEventListener('pointermove', e => { if (calm || e.pointerType === 'touch') return; hero.style.setProperty('--mx', (e.clientX / innerWidth - .5).toFixed(3)); hero.style.setProperty('--my', (e.clientY / innerHeight - .5).toFixed(3)); });
  $('.moai').addEventListener('click', () => { if (!calm) $('.moai').animate([0, -3, 3, -2, 1, 0].map(d => ({ transform: `rotate(${d}deg)` })), { duration: 600 }); });
  let last = -1; setInterval(() => { const c = $$('.cast button').filter(b => { const r = b.getBoundingClientRect(); return r.left > 0 && r.right < innerWidth; }); if (!on('.hero') || c.length < 2 || $('.cast .talk') || $('.cast button:hover')) return; let i; do i = Math.random() * c.length | 0; while (i === last); last = i; c[i].classList.add('talk'); setTimeout(() => c[i].classList.remove('talk'), 2600); }, 6000);
}

/* somebody keeps looking over the wall at the bottom of every page */
const peek = $('.peek'), PK = ['pieces/neo/wp', 'pieces/neo/bn', 'duck', 'cast/gary', 'pieces/neo/wq', 'cast/dex', 'pieces/neo/bp', 'cast/margot', 'cast/theo', 'pieces/neo/wn'];
let pk = Math.random() * PK.length | 0;
setInterval(() => { if (!on('.foot')) return; const i = document.createElement('img'); i.alt = ''; i.src = `art/${PK[pk++ % PK.length]}.webp`; i.style.left = 5 + Math.random() * 82 + '%'; peek.append(i); setTimeout(() => i.remove(), 3000); }, 2600);

/* Theo is still watching */
const hour = $('.hour'); if (hour) { let h = 37; setInterval(() => { if (on('#theo')) hour.textContent = 'Hour ' + (h = h >= 40 ? 37 : h + 1); }, 4000); }

/* the lights go down when a film starts, and only one film plays at a time */
$$('video').forEach(v => { v.addEventListener('play', () => { $$('video').forEach(o => o !== v && o.pause()); v.closest('section').classList.add('showing'); }); ['pause', 'ended'].forEach(k => v.addEventListener(k, () => v.closest('section').classList.remove('showing'))); });
  // film night on the press page: a tape goes in the player and the room changes with it
  const films = $('.films');
  if (films) {
    const tapes = [...films.querySelectorAll('.tape')], vids = [...films.querySelectorAll('.screen video')], snow = films.querySelector('.snow'), mouth = films.querySelector('.vcr'); let at = 0, wait;
    tapes.forEach((tape, i) => tape.addEventListener('click', ev => {
      if (ev.ctrlKey || ev.metaKey || ev.shiftKey) return;
      ev.preventDefault(); ev.stopPropagation(); clearTimeout(wait);
      if (i !== at) {
        if (!calm) { const a = tape.getBoundingClientRect(), z = mouth.getBoundingClientRect(), f = tape.cloneNode(true); f.className += ' flying'; f.setAttribute('aria-hidden', 'true'); f.tabIndex = -1; Object.assign(f.style, { left: a.left + 'px', top: a.top + 'px', width: a.width + 'px', height: a.height + 'px' }); document.body.append(f);
          f.animate([{ transform: 'none' }, { transform: `translate(${(z.left + 125 - a.left - a.width / 2) * .6}px,${z.top - a.top - 60}px) rotate(-7deg)`, offset: .55 }, { transform: `translate(${z.left + 125 - a.left - a.width / 2}px,${z.top + z.height / 2 - a.top - a.height / 2}px) scale(.8,.12)` }], { duration: 620, easing: 'ease-in-out' }).onfinish = () => f.remove(); }
        at = i; vids.forEach(v => v.pause()); tapes.forEach((t, n) => n === i ? t.setAttribute('aria-current', 'true') : t.removeAttribute('aria-current'));
        films.dataset.film = i; films.querySelectorAll('[data-f]').forEach(x => x.classList.toggle('now', x.dataset.f.split(' ').includes('' + i)));
        if (!calm) snow.classList.add('on2');
      }
      const r = films.querySelector('.telly').getBoundingClientRect(), above = Math.max(0, Math.min(innerWidth > 1100 ? 230 : innerWidth > 620 ? 250 : 200, innerHeight - r.height - 110)); // room for whoever is sitting above the set
      if (r.top - above < 80 || r.bottom > innerHeight) scrollBy({ top: r.top - above - 90, behavior: calm ? 'auto' : 'smooth' });
      wait = setTimeout(() => { snow.classList.remove('on2'); vids[i].play().catch(() => {}); }, calm ? 0 : 750);
    }));
  }

/* say something when a download starts */
$$('[data-dl]').forEach(l => l.addEventListener('click', () => { toast(document.body.classList.contains('p-download') ? 'Your download is starting. The steps are further down.' : 'Your download is starting. <a href="download.html#steps">How to install it</a>'); burst(l); }));

/* help: the answer gets typed */
$$('.qa').forEach(d => d.addEventListener('toggle', () => { if (!d.open || calm || d.auto) return; const a = $('.ans', d); a.classList.add('typing'); setTimeout(() => a.classList.remove('typing'), 650); }));

/* the duck on the missing page does not want to be touched */
const lost = $('.lost img'); if (lost) { let x = 0; lost.addEventListener('pointerenter', () => { if (calm) return; const m = Math.min(190, innerWidth / 2 - 130); x = x > 0 ? -m : m; lost.style.translate = x + 'px 0'; }); }

/* mugshots */
const row = $('.lineup'); if (row) $$('.row a', row).forEach(a => a.addEventListener('pointerenter', () => { if (calm) return; row.classList.remove('snap'); void row.offsetWidth; row.classList.add('snap'); }));

}

/* ---------- pause button for all of it ---------- */
const mo = $('#motion'), moLabel = steady(mo, ['Pause the animations', 'Play the animations']); const showMo = () => { const s = root.classList.contains('still'); mo.setAttribute('aria-pressed', s); moLabel(s ? 'Play the animations' : 'Pause the animations'); }; showMo();
mo.addEventListener('click', () => { const s = root.classList.toggle('still'); calm = s || matchMedia('(prefers-reduced-motion: reduce)').matches; try { s ? localStorage.setItem('still', 1) : localStorage.removeItem('still'); } catch {} showMo(); });

/* ---------- moving between pages ----------
   A browser wipes the screen for an instant whenever it opens a new page, and no animation can hide that.
   So the site never opens one: the board covers the screen, the next page's content is swapped in underneath,
   and the board clears. The content of every page is in js/pages, made by _source/build.py.
   Each page has its own two colours and its own piece. */
const LOOK = { index: ['#8fd0fa', '#4a78b8', 'moai'], play: ['#57b7f0', '#ffffff', 'duck'], bots: ['#e5484d', '#ffc531', 'cast/gary'], features: ['#8b5cf6', '#2a1a4a', 'pieces/neo/wq'], download: ['#ffc531', '#ffffff', 'crown'], news: ['#b9763c', '#fffdf4', 'pieces/neo/wr'], help: ['#19b5a5', '#ffffff', 'cast/margot'], press: ['#e5484d', '#ffffff', 'pieces/neo/wn'], other: ['#57b7f0', '#ffffff', 'pieces/neo/wp'] };
const HOLD = 650; // how long the full board stays, in thousandths of a second
const PAGES = window.PAGES = {}, asked = {}, onDisk = location.protocol === 'file:';
let here = document.body.className.match(/p-(\w+)/)[1];
const load = name => asked[name] ||= new Promise((ok, no) => { if (PAGES[name]) return ok(PAGES[name]); const s = document.createElement('script'); s.src = `js/pages/${name}.js`; s.onload = () => PAGES[name] ? ok(PAGES[name]) : no(); s.onerror = no; document.head.append(s); }).catch(e => { delete asked[name]; throw e; });
const picture = src => { const i = new Image(); i.src = src; return i.decode().catch(() => {}); };
/* opened straight from a folder, a browser won't let the address change to another file, so it goes after a # */
const address = (name, hash) => onDisk ? `#/${name}${hash.replace('#', '/')}` : (name === 'index' ? './' : name + '.html') + hash;

/* Every size is a share of the window, never a fixed number of pixels, so zoom can't change the picture. */
function cover(name, x, y) {
  const [a, b, piece] = LOOK[name] || LOOK.other, box = document.createElement('div'), m = document.createElement('img'), q = []; box.className = 'wipe'; document.body.append(box);
  const { width: W, height: H } = box.getBoundingClientRect(), r = W / H, n = r > 1.2 ? 10 : r > .8 ? 8 : 5, rows = Math.ceil(H / (W / n)) + 1, C = 'translate(-50%,-50%)';
  if (x == null) { x = W / 2; y = H / 2; }
  for (let i = 0; i < rows * n; i++) { const e = document.createElement('i'), c = i % n, w = i / n | 0; e.style.cssText = `left:${c * 100 / n}vw;top:${w * 100 / n}vw;width:calc(${100 / n}vw + 1px);height:calc(${100 / n}vw + 1px);background:${(w + c) % 2 ? a : b}`; e.at = [(c + .5) * W / n, (w + .5) * W / n]; box.append(e); q.push(e); }
  m.alt = ''; m.decoding = 'sync'; m.src = `art/${piece}.webp`; box.append(m);
  const sweep = (X, Y, from, to, o) => { const far = Math.hypot(Math.max(X, W - X), Math.max(Y, H - Y)); return q.map(e => e.animate([from, to], { duration: 260, fill: 'both', ...o, delay: Math.hypot(e.at[0] - X, e.at[1] - Y) / far * 260 + (o.delay || 0) }).finished); };
  const full = { transform: 'none', borderRadius: '0%' }, gone = d => ({ transform: `scale(0) rotate(${d}deg)`, borderRadius: '30%' });
  const covered = Promise.all([...sweep(x, y, gone(-45), full, { easing: 'cubic-bezier(.2,.9,.4,1)' }), m.animate([{ transform: C + ' scale(0) rotate(-20deg)' }, { transform: 'translate(-50%,-56%) scale(1.15) rotate(4deg)', offset: .7 }, { transform: C }], { duration: 360, delay: 130, easing: 'ease-out', fill: 'both' }).finished]);
  const clear = () => Promise.all([...sweep(W / 2, H / 2, full, gone(45), { easing: 'ease-in', delay: 120 }), m.animate([{ transform: C }, { transform: 'translate(-50%,-60%) scale(1.12)', offset: .35 }, { transform: C + ' scale(0)' }], { duration: 320, easing: 'ease-out', fill: 'both' }).finished]).then(() => box.remove());
  return { covered, clear };
}

/* ---------- one of its own for each of the seven ways to play ----------
   Each is drawn on a sheet whose short side is always 1000, so window size and zoom can't break it.
   A wipe gives back its drawing, how it comes in (which must end with the screen covered) and how it leaves. */
const INK = '#121212', tag = (n, o, s = '') => `<${n} ${Object.entries(o).map(([k, v]) => `${k}="${v}"`).join(' ')}>${s}</${n}>`;
const pic = (src, x, y, s, cls = '') => `<image class="${cls}" href="art/${src}.webp" x="${x - s / 2}" y="${y - s / 2}" width="${s}" height="${s}"/>`;
const move = (el, frames, duration, o = {}) => el ? el.animate(frames, { duration, fill: 'both', ...o }).finished.catch(() => {}) : null;
const T = (x, y, more = '') => ({ transform: `translate(${x}px,${y}px) ${more}` }), BACK = 'cubic-bezier(.2,1.5,.4,1)', OUT = 'cubic-bezier(.2,.8,.3,1)', IN = 'cubic-bezier(.6,0,.9,.4)';
const jolt = (el, d, delay) => move(el, [T(0, 0), T(d, -d / 2), T(-d, d / 2), T(d / 2, d / 3), T(0, 0)], 200, { delay, fill: 'none' });
const wavy = (w, h, y, a, n) => { let d = `M${-w * .1} ${y}`; const s = w * 1.2 / n; for (let i = 0; i < n; i++) d += `q${s / 4} ${-a} ${s / 2} 0t${s / 2} 0`; return d + `V${h}H${-w * .1}z`; };
const WIPES = {
  /* the castle gates slam, and the bar drops across them */
  classic(w, h) {
    const m = w / 2, door = s => { let o = tag('rect', { x: s ? m - 5 : -20, y: -20, width: m + 25, height: h + 40, fill: '#8a5a34' }); for (let x = 125; x < m; x += 125) o += tag('path', { d: `M${s ? m + x : m - x} -20V${h + 20}`, 'stroke-width': 8 }) + tag('path', { d: `M${s ? m + x - 60 : m - x + 60} ${h * .3}v90M${s ? m + x - 40 : m - x + 40} ${h * .62}v60`, stroke: '#6b4224', 'stroke-width': 7 });
      for (const y of [h * .16, h * .84]) { o += tag('rect', { x: s ? m - 5 : -20, y: y - 45, width: m + 25, height: 90, fill: '#5a6270' }); for (let x = 70; x < m; x += 150) o += tag('circle', { cx: s ? m + x : m - x, cy: y, r: 15, fill: '#cfd6e0' }); } return o + tag('path', { d: `M${m} -20V${h + 20}`, 'stroke-width': 12 }); };
    return { art: `<g class="dl">${door(0)}</g><g class="dr">${door(1)}</g><g class="beam9">${tag('rect', { x: m - 430, y: h / 2 - 60, width: 860, height: 120, rx: 16, fill: '#c98a4e' })}${tag('path', { d: `M${m - 330} ${h / 2 - 10}h180M${m + 170} ${h / 2 + 22}h150`, stroke: '#9a6534', 'stroke-width': 8 })}${tag('path', { d: `M${m - 170} ${h / 2 - 210}h340v210c0 120-80 190-170 230c-90-40-170-110-170-230z`, fill: '#e5484d' })}${tag('path', { d: `M${m - 135} ${h / 2 - 175}h270v175c0 95-62 150-135 185c-73-35-135-90-135-185z`, fill: '#fff', 'stroke-width': 8 })}${pic('wipe/wk', m, h / 2 - 25, 250)}</g>`,
      come: (q, all) => [move(q('.dl'), [T(-m - 40, 0), T(0, 0)], 360, { easing: 'cubic-bezier(.6,0,.8,.7)' }), move(q('.dr'), [T(m + 40, 0), T(0, 0)], 360, { easing: 'cubic-bezier(.6,0,.8,.7)' }), jolt(all, 14, 350), move(q('.beam9'), [T(0, -h), T(0, 0)], 300, { delay: 330, easing: 'cubic-bezier(.4,0,.6,1.4)' }), jolt(all, 9, 610)],
      go: q => [move(q('.beam9'), [T(0, 0), T(0, 40), T(0, -h)], 330, { easing: 'ease-in' }), move(q('.dl'), [T(0, 0), T(-m - 40, 0)], 460, { delay: 220, easing: 'cubic-bezier(.6,0,.4,1)' }), move(q('.dr'), [T(0, 0), T(m + 40, 0)], 460, { delay: 220, easing: 'cubic-bezier(.6,0,.4,1)' })] };
  },
  /* the shuffling machine: the reels drop, spin, and stop one after another */
  chess960(w, h) {
    const n = w > h ? 5 : 3, c = w / n, P = ['wn', 'wk', 'wr', 'wb', 'wq'], s = Math.min(c * .86, 330), step = s * 1.25, reel = i => `<g class="reel r${i}">${tag('rect', { x: i * c, y: -h * 3, width: c + 1, height: h * 4 + 30, fill: i % 2 ? '#fff' : '#fff1cf' })}<g class="spin">${Array.from({ length: 9 }, (_, k) => pic('wipe/' + P[(i * 2 + k * 3) % 5], (i + .5) * c, h / 2 - (k - 1) * step, s)).join('')}</g></g>`;
    const bulbs = y => Array.from({ length: Math.ceil(w / 110) }, (_, i) => tag('circle', { class: 'blink', cx: 55 + i * 110, cy: y, r: 20, fill: i % 2 ? '#ffcf3f' : '#fff' })).join('');
    return { art: `${Array.from({ length: n }, (_, i) => reel(i)).join('')}<g class="top1">${tag('rect', { x: -20, y: -40, width: w + 40, height: 190, fill: '#e5484d' })}${bulbs(75)}</g><g class="bot1">${tag('rect', { x: -20, y: h - 150, width: w + 40, height: 190, fill: '#e5484d' })}${bulbs(h - 75)}</g>${tag('path', { class: 'mark', d: `M-10 ${h / 2 - 50}l70 50-70 50zM${w + 10} ${h / 2 - 50}l-70 50 70 50z`, fill: '#e5484d' })}`,
      come: (q, all, qs) => { qs('.spin').forEach((e, i) => move(e, [T(0, step * 6), T(0, -14), T(0, 0)], 640 + i * 110, { delay: 60, easing: 'cubic-bezier(.2,.5,.3,1)' })); return [...qs('.reel').map((e, i) => move(e, [T(0, -h - 60), T(0, 0)], 300, { delay: i * 55, easing: OUT })), move(q('.top1'), [T(0, -200), T(0, 0)], 260, { delay: 180, easing: BACK }), move(q('.bot1'), [T(0, 200), T(0, 0)], 260, { delay: 180, easing: BACK }), move(q('.mark'), [{ opacity: 0 }, { opacity: 1 }], 100, { delay: 380 })]; },
      go: (q, all, qs) => [move(q('.mark'), [{ opacity: 1 }, { opacity: 0 }], 80), move(q('.top1'), [T(0, 0), T(0, -220)], 240, { easing: IN }), move(q('.bot1'), [T(0, 0), T(0, 220)], 240, { easing: IN }), ...qs('.reel').map((e, i) => move(e, [T(0, 0), T(0, h + 60)], 380, { delay: 100 + i * 70, easing: IN }))] };
  },
  /* the sun comes up, the hill rises, and the king lands on top */
  king_of_the_hill(w, h, X, Y) {
    const m = w / 2, top = h * .56, R = Math.hypot(w, h) * 1.05;
    return { art: `<g class="drop"><circle class="sun" cx="${X}" cy="${Y}" r="${R}" fill="#ffcf3f"/><g class="rays">${Array.from({ length: 12 }, (_, i) => { const a = i * Math.PI / 6; return tag('path', { d: `M${m} ${top}L${m + Math.cos(a) * R * 1.3} ${top + Math.sin(a) * R * 1.3}L${m + Math.cos(a + .26) * R * 1.3} ${top + Math.sin(a + .26) * R * 1.3}z`, fill: '#ffe58a', stroke: 'none' }); }).join('')}</g>
      <g class="h1">${tag('path', { d: `M${-w * .1} ${h + 40}C${w * .05} ${h * .7} ${w * .2} ${h * .66} ${w * .34} ${h + 40}zM${w * 1.1} ${h + 40}C${w * .95} ${h * .66} ${w * .78} ${h * .7} ${w * .64} ${h + 40}z`, fill: '#4f9e45' })}</g><g class="h2">${tag('path', { d: `M${m - 720} ${h + 40}C${m - 360} ${h * .92} ${m - 300} ${top + 10} ${m - 170} ${top}H${m + 170}C${m + 300} ${top + 10} ${m + 360} ${h * .92} ${m + 720} ${h + 40}z`, fill: '#7cc65c' })}${tag('path', { d: `M${m - 60} ${h + 40}C${m - 190} ${h * .86} ${m + 150} ${h * .8} ${m + 20} ${top + 60}h-50C${m + 50} ${h * .78} ${m - 340} ${h * .84} ${m - 230} ${h + 40}z`, fill: '#fbe6b2', 'stroke-width': 8 })}${[0, 1, 2, 3].map(i => tag('rect', { x: m - 180 + i * 90, y: top - 24, width: 90, height: 48, fill: i % 2 ? '#fff' : '#5b8a3c' })).join('')}</g>${pic('wipe/wk', m, top - 190, 380, 'kg')}</g>`,
      come: (q, all) => [move(q('.sun'), [{ transform: 'scale(0)' }, { transform: 'scale(1)' }], 380, { easing: OUT }), move(q('.rays'), [{ opacity: 0, transform: 'rotate(-14deg)' }, { opacity: 1, transform: 'none' }], 1300, { delay: 200, easing: OUT }) && null, move(q('.h1'), [T(0, h * .6), T(0, 0)], 380, { delay: 120, easing: BACK }), move(q('.h2'), [T(0, h * .7), T(0, 0)], 400, { delay: 200, easing: BACK }), move(q('.kg'), [T(0, -h), T(0, 0, 'scale(1.08,.86)'), T(0, -46), T(0, 0)], 520, { delay: 380, easing: 'ease-in' }), jolt(q('.h2'), 8, 610)],
      go: q => [move(q('.kg'), [T(0, 0), T(0, -110), T(0, 0)], 300, { easing: 'ease-in-out' }), move(q('.drop'), [T(0, 0), T(0, h * 1.15)], 460, { delay: 250, easing: IN })] };
  },
  /* three hits, and each one lights a lamp */
  three_check(w, h) {
    const wide = w > h, F = ['#e5484d', '#fffdf4', '#4b73ab'], a = (wide ? w : h) / 3, slab = i => { const x = wide ? i * a : 0, y = wide ? 0 : i * a, W = wide ? a : w, H = wide ? h : a, cx = x + W / 2, cy = y + H / 2, star = Array.from({ length: 24 }, (_, k) => { const t = k * Math.PI / 12, r = k % 2 ? 175 : 255; return `${cx + Math.cos(t) * r},${cy + Math.sin(t) * r}`; }).join(' ');
      return `<g class="slab s${i}">${tag('rect', { x: x - 2, y: y - 2, width: W + 4, height: H + 4, fill: F[i] })}<g class="pw">${tag('polygon', { points: star, fill: i === 1 ? '#e5484d' : '#ffe58a' })}${tag('circle', { cx, cy, r: 125, fill: '#ffcf3f' })}${tag('path', { d: `M${cx} ${cy - 66}v72M${cx} ${cy + 56}v.1`, 'stroke-width': 34 })}</g></g>`; };
    const from = wide ? [T(-a - 60, 0), T(0, -h - 60), T(a + 60, 0)] : [T(-w - 60, 0), T(w + 60, 0), T(0, a + 60)];
    return { art: slab(0) + slab(1) + slab(2), come: (q, all, qs) => [...qs('.slab').map((e, i) => move(e, [from[i], T(0, 0)], 150, { delay: i * 190, easing: 'cubic-bezier(.7,0,1,.8)' })), ...qs('.pw').map((e, i) => move(e, [{ transform: 'scale(0) rotate(-30deg)' }, { transform: 'scale(1.2) rotate(6deg)', offset: .6 }, { transform: 'none' }], 240, { delay: 130 + i * 190, easing: 'ease-out' })), ...[0, 1, 2].map(i => jolt(all, 16 + i * 5, 150 + i * 190))],
      go: (q, all, qs) => qs('.slab').map((e, i) => move(e, [T(0, 0), T(0, -30, `rotate(${[-3, 2, 3][i]}deg)`), T([-90, 0, 90][i], h * 1.25, `rotate(${[-16, 9, 16][i]}deg)`)], 480, { delay: i * 90, easing: IN })) };
  },
  /* it goes off where you clicked, and the smoke covers everything */
  atomic(w, h, X, Y) {
    const R = Math.hypot(w, h) * 1.3, blast = (f, r, n) => tag('polygon', { class: 'bl', points: Array.from({ length: n * 2 }, (_, k) => { const t = k * Math.PI / n, q = r * (k % 2 ? .74 : 1 - (k % 4) * .04); return `${X + Math.cos(t) * q},${Y + Math.sin(t) * q}`; }).join(' '), fill: f }), puffs = [], g = 200, S = ['#5b4a55', '#4a3c46', '#6d5b66', '#40333c'];
    for (let y = 0; y <= h + g / 2; y += g) for (let x = 0; x <= w + g / 2; x += g) puffs.push([x + Math.random() * 40 - 20, y + Math.random() * 40 - 20, 195 + Math.random() * 40]);
    puffs.sort(() => Math.random() - .5); const m = w / 2, c = h / 2, leaf = [0, 120, 240].map(d => tag('path', { d: 'M0-26L-34-92a98 98 0 0 1 68 0z', fill: INK, stroke: 'none', transform: `translate(${m} ${c + 50}) rotate(${d})` })).join('');
    return { art: blast('#fff', R, 14) + blast('#ffcf3f', R, 13) + blast('#ff9a3d', R, 12) + blast('#e5484d', R, 11) + puffs.map(([x, y, r], i) => `<g class="pf">${tag('circle', { cx: x, cy: y, r, fill: S[i % 4] })}${tag('path', { d: `M${x - r * .5} ${y - r * .25}a${r * .55} ${r * .55} 0 0 1 ${r * .5}-${r * .4}`, stroke: '#8b7784', 'stroke-width': 9 })}</g>`).join('') + `<g class="sg">${tag('path', { d: `M${m} ${c - 235}L${m + 265} ${c + 205}H${m - 265}z`, fill: '#ffcf3f', 'stroke-width': 24 })}${leaf}${tag('circle', { cx: m, cy: c + 50, r: 17, fill: INK, stroke: 'none' })}</g>`,
      come: (q, all, qs) => { const far = Math.hypot(Math.max(X, w - X), Math.max(Y, h - Y)); qs('.pf').forEach((e, i) => e.style.transformOrigin = `${puffs[i][0]}px ${puffs[i][1]}px`); return [...qs('.bl').map((e, i) => move(e, [{ transform: 'scale(0)' }, { transform: 'scale(1)' }], 420, { delay: i * 75, easing: 'cubic-bezier(.2,.6,.4,1)' })), jolt(all, 26, 90), jolt(all, 20, 280), ...qs('.pf').map((e, i) => move(e, [{ transform: 'scale(0)' }, { transform: 'scale(1)' }], 300, { delay: 300 + Math.hypot(puffs[i][0] - X, puffs[i][1] - Y) / far * 260, easing: BACK })), move(q('.sg'), [{ transform: 'scale(0) rotate(-20deg)' }, { transform: 'scale(1.15) rotate(5deg)', offset: .7 }, { transform: 'none' }], 320, { delay: 560, easing: 'ease-out' })]; },
      go: (q, all, qs) => { qs('.bl').forEach(e => e.remove()); return [move(q('.sg'), [{ transform: 'none' }, { transform: 'scale(1.12)' }, { transform: 'scale(0)' }], 260), ...qs('.pf').map((e, i) => move(e, [{ transform: 'none' }, { transform: `translate(${(puffs[i][0] - w / 2) * .15}px,-150px) scale(0)` }], 380, { delay: 120 + i % 9 * 38, easing: 'ease-in' }))]; } };
  },
  /* fog rolls in from both sides, with a lighthouse somewhere in it */
  fog_of_war(w, h) {
    const m = w / 2, rows = 5, bank = (x, y, s, f) => `<path d="M-330 90a90 90 0 0 1 10-178a130 130 0 0 1 210-60a170 170 0 0 1 290 10a120 120 0 0 1 180 80a78 78 0 0 1 10 148z" transform="translate(${x} ${y}) scale(${s})" fill="${f}" stroke-width="${10 / s}"/>`, F = ['#c3cede', '#dfe7f2', '#eef4fb', '#d3dcea', '#fff'];
    const layer = i => { let o = ''; for (let k = -1; k * 520 < w + 700; k++) o += bank(k * 520 + (i % 2) * 260, h * (i + .55) / rows + 20, 1.05 + (i % 3) * .1, F[(i + k + 5) % 5]); return `<g class="bk">${o}</g>`; };
    const house = `<path class="ray" d="M${m} ${h * .3}L${m - w} ${h * .3 - 330}V${h * .3 + 330}zM${m} ${h * .3}L${m + w} ${h * .3 - 330}V${h * .3 + 330}z" fill="#ffe58a" stroke="none" opacity=".8"/>${tag('path', { d: `M${m - 95} ${h}L${m - 55} ${h * .36}H${m + 55}L${m + 95} ${h}z`, fill: '#fff' })}${[.44, .62].map(k => tag('path', { d: `M${m - 62 - (k - .36) * 60} ${h * k}h${124 + (k - .36) * 120}l7 ${h * .08}h-${138 + (k - .36) * 120}z`, fill: '#e5484d' })).join('')}${tag('rect', { x: m - 52, y: h * .3 - 52, width: 104, height: 110, fill: '#ffe58a' })}${tag('rect', { x: m - 85, y: h * .3 + 52, width: 170, height: 34, rx: 8, fill: '#5a6270' })}${tag('path', { d: `M${m - 78} ${h * .3 - 50}L${m} ${h * .3 - 150}L${m + 78} ${h * .3 - 50}z`, fill: '#4b73ab' })}`;
    return { art: `<rect class="grey" x="-50" y="-50" width="${w + 100}" height="${h + 100}" fill="#8193b4" stroke="none"/><g class="lh">${house}</g>${[0, 1, 2, 3, 4].map(layer).join('')}`,
      come: (q, all, qs) => { const L = qs('.bk'); q('.ray').style.transformOrigin = `${m}px ${h * .3}px`; move(q('.ray'), [{ transform: 'rotate(-24deg)' }, { transform: 'rotate(20deg)' }], 2600, { easing: 'ease-in-out' }); L[1].after(q('.lh')); return [move(q('.grey'), [{ opacity: 0 }, { opacity: 1 }], 420, { delay: 60 }), move(q('.lh'), [{ opacity: 0 }, { opacity: 1 }], 200, { delay: 400 }), ...L.map((e, i) => move(e, [T((i % 2 ? 1 : -1) * (w + 900), 0), T(i > 1 ? (i % 2 ? 60 : -60) : 0, i > 1 ? h * .1 : 0)], 560, { delay: i * 45, easing: OUT }))]; },
      go: (q, all, qs) => [move(q('.lh'), [{ opacity: 1 }, { opacity: 0 }], 220), move(q('.grey'), [{ opacity: 1 }, { opacity: 0 }], 420, { delay: 120 }), ...qs('.bk').map((e, i) => move(e, [T(0, 0), T((i % 2 ? -1 : 1) * (w + 900), 0)], 620, { delay: i * 35, easing: 'cubic-bezier(.6,0,.6,1)' }))] };
  },
  /* the pond floods the screen with the duck riding on top, then the plug is pulled */
  duck_chess(w, h) {
    const m = w / 2, c = h / 2, D = 430;
    return { art: `<g class="w1">${tag('path', { d: wavy(w, h * 1.4, 0, 46, 6), fill: '#8fd8f7' })}</g><g class="w2">${tag('path', { d: wavy(w, h * 1.4, 0, 60, 5), fill: '#57b7f0' })}</g><g class="dk">${pic('duck', m, c - 60, D)}</g><g class="w3">${tag('path', { d: wavy(w, h * 1.4, 0, 40, 7), fill: '#3f9fe0' })}${Array.from({ length: 14 }, (_, i) => tag('path', { d: `M${(i * 263 + 90) % w} ${110 + i * 53 % (h * .4)}h${60 + i % 3 * 30}`, stroke: '#a5dcfb', 'stroke-width': 9 })).join('')}</g>`,
      come: q => { move(q('.dk'), [T(0, 0, 'rotate(0deg)'), T(0, -16, 'rotate(-4deg)'), T(0, 0, 'rotate(0deg)'), T(0, -16, 'rotate(4deg)'), T(0, 0, 'rotate(0deg)')], 1800, { delay: 760 }); return [move(q('.w1'), [T(0, h + 80), T(-40, -90)], 460, { easing: 'cubic-bezier(.3,.3,.4,1)' }), move(q('.w2'), [T(0, h + 80), T(40, -80)], 480, { delay: 90, easing: 'cubic-bezier(.3,.3,.4,1)' }), move(q('.w3'), [T(0, h + 120), T(0, c + 75)], 460, { delay: 210, easing: BACK }), move(q('.dk'), [T(-m * .7, h, 'rotate(-20deg)'), T(-60, -60, 'rotate(9deg)'), T(0, 0)], 560, { delay: 180, easing: 'ease-out' })]; },
      go: q => [move(q('.dk'), [T(0, 0), T(30, -90, 'rotate(8deg)'), T(m * .5, h, 'rotate(40deg)')], 520, { easing: 'ease-in' }), move(q('.w3'), [T(0, c + 75), T(0, h + 160)], 320, { delay: 80, easing: IN }), move(q('.w2'), [T(40, -80), T(0, h + 140)], 460, { delay: 130, easing: IN }), move(q('.w1'), [T(-40, -90), T(0, h + 140)], 460, { delay: 220, easing: IN })] };
  }
};
Object.assign(WIPES.classic, { art: ['wipe/wk'] }); Object.assign(WIPES.chess960, { art: ['wipe/wn', 'wipe/wk', 'wipe/wr', 'wipe/wb', 'wipe/wq'] }); Object.assign(WIPES.king_of_the_hill, { art: ['wipe/wk'] }); Object.assign(WIPES.duck_chess, { art: ['duck'] });
function variantWipe(kind, x, y) {
  const box = document.createElement('div'); box.className = `wipe own w-${kind}`; document.body.append(box); const { width: W, height: H } = box.getBoundingClientRect(), k = 1000 / Math.min(W, H), w = W * k, h = H * k, v = WIPES[kind](w, h, (x ?? W / 2) * k, (y ?? H / 2) * k);
  box.innerHTML = `<svg viewBox="0 0 ${w} ${h}" fill="none" stroke="${INK}" stroke-width="11" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true"><g class="all">${v.art}</g></svg>`;
  const q = s => box.querySelector(s), qs = s => [...box.querySelectorAll(s)], mid = `${w / 2}px ${h / 2}px`; for (const [s, o] of [['.sg', mid], ['.kg', `${w / 2}px ${h * .56}px`], ['.sun', `${(x ?? W / 2) * k}px ${(y ?? H / 2) * k}px`], ['.bl', `${(x ?? W / 2) * k}px ${(y ?? H / 2) * k}px`], ['.rays', `${w / 2}px ${h * .56}px`], ['.dk', mid]]) qs(s).forEach(e => e.style.transformOrigin = o);
  if (kind === 'three_check') { const wide = w > h, a = (wide ? w : h) / 3; qs('.pw,.slab').forEach(e => { const i = +e.closest('.slab').classList[1][1]; e.style.transformOrigin = wide ? `${(i + .5) * a}px ${h / 2}px` : `${w / 2}px ${(i + .5) * a}px`; }); }
  return { covered: Promise.all(v.come(q, q('.all'), qs)), clear: () => Promise.all(v.go(q, q('.all'), qs)).then(() => box.remove()) };
}

function show(name, page, hash, y) {
  stop(); here = name; document.title = page.title; const d = $('meta[name=description]'); if (d) d.content = page.desc;
  document.body.className = `p-${name}`; burger.setAttribute('aria-expanded', false);
  const main = $('main'); main.innerHTML = page.html;
  $$('.bar nav a, .bar .get').forEach(a => a.getAttribute('href') === name + '.html' ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'));
  const t = hash && document.getElementById(hash.slice(1)); start();
  t ? t.scrollIntoView({ behavior: 'instant' }) : scrollTo({ top: y || 0, behavior: 'instant' });
  main.tabIndex = -1; main.focus({ preventScroll: true });
}

let turning = false;
async function visit(name, hash, { x, y, top, push = true } = {}) {
  if (turning) return; turning = true;
  const keep = () => { history.replaceState({ ...history.state, y: scrollY }, ''); };
  let board;
  try {
    if (push) keep();
    if (!calm) { board = (WIPES[hash.slice(1)] && name === 'play' ? variantWipe(hash.slice(1), x, y) : cover(name, x, y)); await board.covered; }
    const since = performance.now(), page = await load(name);
    if (push) history.pushState({ name, y: 0 }, '', address(name, hash));
    show(name, page, hash, top);
    if (board) { const first = $$('main > section:first-child img').slice(0, 8).map(i => picture(i.src)); await Promise.race([Promise.all(first), wait(900)]); await wait(Math.max(0, HOLD - (performance.now() - since))); await board.clear(); }
  } catch (e) { location.href = name + '.html' + hash; return; } // the page's content didn't arrive: open it the ordinary way
  turning = false;
}

document.addEventListener('click', e => {
  const a = e.target.closest && e.target.closest('a[href]'); if (!a || e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || a.getAttribute('target') || a.hasAttribute('download') || a.classList.contains('skip')) return;
  const m = a.getAttribute('href').match(/^(?:([\w-]+)\.html)?(#.*)?$/); if (!m || !(m[1] || m[2])) return;
  e.preventDefault(); const name = m[1] || here, hash = m[2] || '';
  if (name === here) { const t = hash && document.getElementById(hash.slice(1)), how = calm ? 'instant' : 'smooth'; t ? t.scrollIntoView({ behavior: how }) : scrollTo({ top: 0, behavior: how }); document.body.classList.remove('menu'); burger.setAttribute('aria-expanded', false); return; }
  const r = a.getBoundingClientRect(); visit(name, hash, { x: e.clientX || r.left + r.width / 2, y: e.clientY || r.top + r.height / 2 });
});
/* the browser's own Back and Forward buttons */
history.scrollRestoration = 'manual'; history.replaceState({ name: here, y: scrollY }, '');
const settle = async () => { while (turning) await wait(60); };
addEventListener('popstate', async e => { await settle(); const s = history.state; if (s && s.name && s.name !== here) visit(s.name, '', { top: s.y, push: false }); });
let remember; addEventListener('scroll', () => { clearTimeout(remember); remember = setTimeout(() => { if (!turning && history.state) history.replaceState({ ...history.state, y: scrollY }, ''); }, 200); }, { passive: true });
addEventListener('pagehide', () => { try { sessionStorage.setItem('y', JSON.stringify([location.href, scrollY])); } catch {} });
try { const [u, y] = JSON.parse(sessionStorage.getItem('y')) || []; const nav = performance.getEntriesByType('navigation')[0]; if (u === location.href && nav && nav.type !== 'navigate') scrollTo({ top: y, behavior: 'instant' }); } catch {}
/* fetch a page and its piece early, when the pointer reaches its link */
document.addEventListener('pointerover', e => { const a = e.target.closest && e.target.closest('a[href]'), m = a && a.getAttribute('href').match(/^([\w-]+)\.html(?:#(\w+))?/); if (m && m[1] !== here) { if (m[2] && WIPES[m[2]] && !asked['pic#' + m[2]]) asked['pic#' + m[2]] = Promise.all((WIPES[m[2]].art || []).map(s => picture(`art/${s}.webp`))); load(m[1]).catch(() => {}); if (!asked['pic' + m[1]]) asked['pic' + m[1]] = picture(`art/${(LOOK[m[1]] || LOOK.other)[2]}.webp`); } });

start();
