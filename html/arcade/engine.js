/* The arcade inside the SLOP BOY: one page, four small games (philip.js, stack.js, dog.js, jail.js), all of them drawn on a 640 x 480 canvas.
   This file keeps the clock (60 ticks a second), the keys, the pad, the sounds, the sparks, the cards and the server's table.
   A game: Arcade.add(id, { keys, music, make() -> { score, over, tick(), draw(alpha), press(k), release(k) } }).
   The page above (app.js) passes on {arcade:...} messages: 'scores', 'run' and 'score' go to the server, the table comes back.
   In a plain browser: arcade/index.html?g=philip&lang=he. ?bot plays by itself where a game can. */
window.Arcade = (() => {
  const $ = (q) => document.querySelector(q), Q = new URLSearchParams(location.search), he = Q.get('lang') === 'he', id = Q.get('g') || 'philip';
  const cv = $('#c'), g = cv.getContext('2d'), W = 640, H = 480; g.imageSmoothingEnabled = false;
  const T = he ? {
    top: 'השיאים של השרת', free: 'פנוי', start: 'להתחיל', again: 'שוב', over: 'נגמר', high: 'נכנסת לטבלה!', first: 'שיא חדש בשרת!', name: 'השם שלך לטבלה', save: 'לשמור', best: 'השיא שלך: {0}', none: 'עוד אין לך שיא כאן', need: 'עוד {0} והיית בטבלה', paused: 'הפסקה', go: 'להמשיך', music: 'מוזיקה', nomusic: 'בלי מוזיקה', failed: 'השיא לא נשמר. ננסה שוב במשחק הבא.',
    jump: 'קפיצה', twice: 'פעמיים: סלטה', duck: 'להתכופף', move: 'לזוז', turn: 'לסובב', drop: 'להפיל', faster: 'מהר יותר', steer: 'לפנות', serve: 'לשגר את הכדור', mouse: 'עכבר',
  } : {
    top: 'Server top 10', free: 'Free', start: 'Start', again: 'Play again', over: 'Game over', high: 'You made the top 10!', first: 'New server record!', name: 'Your name for the table', save: 'Save', best: 'Your best: {0}', none: 'You have no score here yet', need: '{0} more and you were in', paused: 'Paused', go: 'Continue', music: 'Music on', nomusic: 'Music off', failed: 'The score was not saved.',
    jump: 'Jump', twice: 'twice: somersault', duck: 'Duck', move: 'Move', turn: 'Turn', drop: 'Drop', faster: 'Faster', steer: 'Steer', serve: 'Launch the ball', mouse: 'Mouse',
  };
  const games = {}; let def, run = null, mode = 'load', table = [], mine = 0, nick = '', fresh = -1, t0 = 0;
  const num = (n) => String(Math.floor(n)).replace(/\B(?=(\d{3})+$)/g, ',');

  // ---------- pictures and sounds ----------
  const img = (src) => { const i = new Image(); i.src = `img/${src}.png`; return i; };
  const keep = (k, v) => { try { if (v === undefined) return localStorage.getItem('slopboy-' + k); localStorage.setItem('slopboy-' + k, v); } catch { /* no storage */ } return null; };
  let ctx = null, musicOn = keep('music') !== '0', track = null, playing = ''; const bufs = {};
  const load = (n) => (bufs[n] = bufs[n] || fetch(`snd/${n}.ogg`).then((r) => r.arrayBuffer()).then((b) => ctx.decodeAudioData(b)).catch(() => null));
  function wake() { try { ctx = ctx || new AudioContext(); if (ctx.state === 'suspended') ctx.resume(); } catch { ctx = null; } }
  async function sound(n, vol = .6, rate = 1) { if (!ctx) return; const b = await load(n); if (!b) return; const s = ctx.createBufferSource(), v = ctx.createGain(); s.buffer = b; s.playbackRate.value = rate; v.gain.value = vol; s.connect(v).connect(ctx.destination); s.start(); }
  function hush() { if (!track) return; const { s, v } = track; track = null; v.gain.setTargetAtTime(0, ctx.currentTime, .12); s.stop(ctx.currentTime + .7); }
  async function music(n) {
    if (!musicOn) n = ''; if (n === playing) return; playing = n; hush(); if (!n || !ctx) return;
    const b = await load('m_' + n); if (!b || playing !== n) return; hush();
    const s = ctx.createBufferSource(), v = ctx.createGain(); s.buffer = b; s.loop = true; v.gain.value = 0; v.gain.setTargetAtTime(.3, ctx.currentTime, .15); s.connect(v).connect(ctx.destination); s.start(); track = { s, v };
  }
  function blip(f, d = .07, to = f, type = 'square', vol = .05) { if (!ctx) return; const t = ctx.currentTime, o = ctx.createOscillator(), v = ctx.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(to, t + d); v.gain.setValueAtTime(vol, t); v.gain.exponentialRampToValueAtTime(.0008, t + d); o.connect(v).connect(ctx.destination); o.start(t); o.stop(t + d + .02); }
  function paintMusic() { $('#music span').textContent = musicOn ? T.music : T.nomusic; }
  function flipMusic() { musicOn = !musicOn; keep('music', musicOn ? '1' : '0'); paintMusic(); wake(); const n = want(); playing = '?'; music(n); }
  const want = () => (mode === 'play' ? (run && run.music) || def.music : mode === 'load' ? '' : 'title');

  // ---------- drawing ----------
  const rect = (x, y, w, h, c) => { g.fillStyle = c; g.fillRect(x, y, w, h); };
  const wide = (s, z) => { let w = 0; for (const c of s) w += ((PIXELS[c] || PIXELS[' ']).indexOf('/') + 1) * z; return w - z; };
  function type(s, x, y, z, c, align = 0) { // align: 0 left, .5 middle, 1 right
    s = String(s).toUpperCase(); x = Math.round(x - wide(s, z) * align); g.fillStyle = c;
    for (const ch of s) { const rows = (PIXELS[ch] || PIXELS[' ']).split('/'); rows.forEach((r, j) => { for (let i = 0; i < r.length; i++) if (r[i] === '#') { let n = 1; while (r[i + n] === '#') n++; g.fillRect(x + i * z, y + j * z, n * z, z); i += n; } }); x += (rows[0].length + 1) * z; }
  }
  const label = (s, x, y, z, c, align) => { type(s, x + z / 2, y + z / 2, z, 'rgba(0,0,0,.55)', align); type(s, x, y, z, c, align); };
  function star(x, y, a, b, c, turn = 0) { g.fillStyle = c; g.beginPath(); for (let i = 0; i < 10; i++) { const r = i % 2 ? b : a, q = i * Math.PI / 5 - Math.PI / 2 + turn; g.lineTo(x + Math.cos(q) * r, y + Math.sin(q) * r); } g.fill(); }

  // ---------- sparks, words that float up, shakes ----------
  let bits = [], pops = [], shake = 0, flash = 0, flashColor = '#fff';
  const R = Math.random, between = (a, b) => a + R() * (b - a);
  const fx = {
    burst(x, y, c, n = 10, size = 3, speed = 110) { for (let i = 0; i < n; i++) { const a = Math.PI * 2 * i / n + R() * .4, s = speed * between(.6, 1.35); bits.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 40, g: 160, l: 0, m: between(.45, .75), s: size + R() * 1.5, c, star: i % 3 === 0 }); } },
    dust(x, y, n = 8, c = '#8a7a66') { for (let i = 0; i < n; i++) bits.push({ x: x + between(-14, 14), y: y - R() * 2, vx: between(-90, 10), vy: between(-45, -10), g: 60, l: 0, m: between(.3, .55), s: between(2, 4), c }); },
    crumbs(x, y, w, h, c, n = 6) { for (let i = 0; i < n; i++) bits.push({ x: x + R() * w, y: y + R() * h, vx: between(-90, 90), vy: between(-140, -10), g: 520, l: 0, m: between(.4, .8), s: between(3, 6), c }); },
    pop(t, x, y, c, z = 2) { pops.push({ t, x, y, c, z, l: 0 }); }, shake(v) { shake = Math.max(shake, v); }, flash(v, c = '#fff') { flash = v; flashColor = c; },
  };
  function juice(d) {
    for (const p of bits) { p.l += d; p.vy += p.g * d; p.x += p.vx * d; p.y += p.vy * d; } bits = bits.filter((p) => p.l < p.m);
    for (const p of pops) { p.l += d; p.y -= 38 * d; } pops = pops.filter((p) => p.l < 1.1);
    shake = Math.max(0, shake - d * 2.2); flash = Math.max(0, flash - d * 3);
  }
  function drawJuice() {
    for (const p of bits) { g.globalAlpha = Math.min(1, (1 - p.l / p.m) * 1.5); if (p.star) star(p.x, p.y, p.s * 1.6, p.s * .6, p.c, p.l * 6); else rect(Math.round(p.x), Math.round(p.y), p.s, p.s, p.c); }
    for (const p of pops) { g.globalAlpha = Math.max(0, Math.min(1, 1.6 - p.l * 1.5)); const half = wide(String(p.t).toUpperCase(), p.z) / 2 + 6; label(p.t, Math.max(half, Math.min(W - half, p.x)), p.y, p.z, p.c, .5); }
    g.globalAlpha = 1;
  }

  // ---------- the clock ----------
  let last = 0, acc = 0, time = 0;
  function loop(now) {
    requestAnimationFrame(loop);
    const d = Math.min(.1, (now - last) / 1000 || 0); last = now;
    if (mode !== 'pause') { time += d; acc += d; juice(d); while (acc >= 1 / 60) { acc -= 1 / 60; if (run && (mode === 'play' || mode === 'start' || mode === 'fall')) step(); } }
    g.setTransform(1, 0, 0, 1, 0, 0); if (!run) return;
    if (shake) g.translate(Math.sin(time * 91) * shake * shake * 9, Math.cos(time * 77) * shake * shake * 9);
    run.draw(mode === 'pause' ? 0 : acc * 60, time); drawJuice(); g.setTransform(1, 0, 0, 1, 0, 0);
    if (flash) { g.globalAlpha = flash * flash * .55; rect(0, 0, W, H, flashColor); g.globalAlpha = 1; }
  }
  function step() {
    if (!run.over || mode === 'fall') run.tick();
    if (mode === 'play' && run.over) { mode = 'fall'; music(''); sound('gameover', .55); setTimeout(end, 1300); }
    if (mode === 'start' && run.over && ++t0 > 120) demo();
    if (mode === 'play') music(want());
  }

  // ---------- the cards ----------
  const card = $('#card'), start = $('#start');
  const keyLine = () => def.keys.map(([k, w]) => { const li = document.createElement('li'); for (const x of k.split(' ')) { const b = document.createElement('kbd'); b.textContent = x[0] === '@' ? T[x.slice(1)] : x; if (/[←-↓]/.test(x)) b.className = 'ar'; else if (x[0] === '@') b.className = 'word'; li.append(b); } li.append(T[w]); return li; });
  function show(o) {
    card.hidden = false; card.className = mode; $('#head').textContent = o.head; $('#points').hidden = o.points === undefined; if (o.points !== undefined) $('#points').textContent = num(o.points);
    $('#text').textContent = o.text || ''; $('#text').hidden = !o.text; $('#who').hidden = !o.name; start.firstElementChild.textContent = o.go; $('#keys').hidden = !o.keys;
    if (o.name) { const i = $('#nick'); i.value = nick; i.focus(); i.select(); } else { $('#nick').blur(); cv.focus(); }
  }
  function demo() { t0 = 0; run = def.make(true); }
  function title() { mode = 'start'; demo(); show({ head: he ? def.name[1] : def.name[0], text: he ? def.line[1] : def.line[0], go: T.start, keys: true }); }
  function play() { wake(); fresh = -1; paint(); bits = []; pops = []; run = def.make(false); mode = 'play'; held.clear(); card.hidden = true; $('#nick').blur(); sound('coin', .5); tell('run', { game: id }); music(want()); began = performance.now(); }
  let began = 0, points = 0;
  function end() {
    if (mode !== 'fall') return; points = Math.floor(run.score);
    const place = table.filter((r) => r.s >= points).length, better = points > mine, inTop = points > 0 && better && place < 10;
    if (inTop) { mode = 'name'; show({ head: place ? T.high : T.first, points, name: true, go: T.save }); sound('highscore', .6); fx.burst(W / 2, 120, '#ffd166', 24, 4, 220); music('title'); }
    else { const tenth = table.length >= 10 ? table[9].s : 0; over(tenth && points <= tenth ? T.need.replace('{0}', num(tenth - points + 1)) : ''); }
  }
  function over(text) { mode = 'over'; mine = Math.max(mine, points); paint(); show({ head: T.over, points, text, go: T.again }); music('title'); }
  async function save() {
    if (mode !== 'name') return; mode = 'saving'; nick = $('#nick').value.trim().slice(0, 12) || nick; const r = await tell('score', { game: id, score: points, name: nick });
    if (r && r.list) { take(r); fresh = table.findIndex((x) => x.me); } over(r && r.list ? '' : T.failed);
  }
  function pause() { if (mode === 'play') { mode = 'pause'; show({ head: T.paused, go: T.go, keys: true }); music(''); } else if (mode === 'pause') { mode = 'play'; card.hidden = true; held.clear(); music(want()); } }
  function ok() { if (mode === 'start' || (mode === 'over' && performance.now() - began > 900)) play(); else if (mode === 'pause') pause(); else if (mode === 'name') save(); }
  start.onclick = () => { ok(); start.blur(); }; $('#who').onsubmit = (e) => { e.preventDefault(); save(); };

  // ---------- the table ----------
  function take(r) { table = (Array.isArray(r.list) ? r.list : []).slice(0, 10); mine = Math.max(mine, r.mine || 0); if (r.name && !nick) nick = r.name; paint(); }
  function paint() {
    $('#top').replaceChildren(...Array.from({ length: 10 }, (_, i) => {
      const r = table[i], li = document.createElement('li'), n = document.createElement('i'), b = document.createElement('b'), s = document.createElement('em'); n.textContent = i + 1; const w = document.createElement('bdi'); w.textContent = r ? r.n : T.free; b.append(w); s.textContent = r ? num(r.s) : '';
      li.className = !r ? 'free' : i === fresh ? 'new' : r.me ? 'me' : ''; li.append(n, b, s); return li;
    }));
    $('#mine').textContent = mine ? T.best.replace('{0}', num(mine)) : T.none;
  }
  const wait = {}; let n = 0;
  function tell(what, data) {
    if (parent === window) return Promise.resolve(alone(what, data));
    return new Promise((done) => { wait[++n] = done; parent.postMessage({ arcade: what, n, ...data }, '*'); const at = n; setTimeout(() => { if (wait[at]) { delete wait[at]; done(null); } }, 5000); });
  }
  function alone(what, d) { // no console around it: a made-up table, kept in this browser
    let t; try { t = JSON.parse(keep('demo-' + id)) || null; } catch { t = null; }
    t = t || [['Dana Cole', .9], ['Rick Alvarez', .7], ['Mo', .55], ['שרה כהן', .4], ['Tino', .2]].map(([n, k]) => ({ n, s: Math.round(def.par * k) }));
    if (what === 'score') { t = t.filter((r) => !r.me).concat({ n: d.name, s: d.score, me: true }).sort((a, b) => b.s - a.s).slice(0, 10); keep('demo-' + id, JSON.stringify(t)); }
    return { list: t, mine: (t.find((r) => r.me) || {}).s || 0, name: 'Philip' };
  }

  // ---------- keys, mouse, pad ----------
  const held = new Set(), MAP = { ArrowLeft: 'left', ArrowRight: 'right', ArrowUp: 'up', ArrowDown: 'down', KeyA: 'left', KeyD: 'right', KeyW: 'up', KeyS: 'down', Space: 'a' };
  const down = (k) => { if (held.has(k)) return; held.add(k); if (mode === 'play') run.press && run.press(k); }, up = (k) => { if (!held.delete(k)) return; if (mode === 'play') run.release && run.release(k); };
  addEventListener('keydown', (e) => {
    const typing = document.activeElement === $('#nick');
    if (e.code === 'Enter' || e.code === 'NumpadEnter') { e.preventDefault(); if (!e.repeat) ok(); return; }
    if (e.code === 'Escape') { if (!e.repeat && (mode === 'play' || mode === 'pause')) pause(); return; }
    if (typing) return;
    if (e.code === 'KeyM') { if (!e.repeat) flipMusic(); return; }
    const k = MAP[e.code]; if (!k) return; e.preventDefault(); if (e.repeat) return;
    if (k === 'a' && mode !== 'play') return ok();
    down(k);
  });
  addEventListener('keyup', (e) => { const k = MAP[e.code]; if (k) up(k); });
  addEventListener('blur', () => { for (const k of [...held]) up(k); });
  $('#music').onclick = () => { flipMusic(); $('#music').blur(); };
  cv.addEventListener('pointermove', (e) => { if (mode === 'play' && run.mouse) { const r = cv.getBoundingClientRect(); run.mouse((e.clientX - r.left) / r.width * W); } });
  cv.addEventListener('pointerdown', () => { if (mode === 'play' && run.press) { run.press('a'); run.release && run.release('a'); } });
  let padAt = -1e9; const was = {};
  setInterval(() => {
    let p = null; try { p = [...navigator.getGamepads()].find((x) => x && x.connected); } catch { /* not here */ } if (!p) return; padAt = performance.now();
    const b = (i) => !!(p.buttons[i] && p.buttons[i].pressed), x = p.axes[0] || 0, y = p.axes[1] || 0, now = { left: b(14) || x < -.5, right: b(15) || x > .5, up: b(12) || y < -.6, down: b(13) || y > .6, a: b(0), start: b(9) };
    for (const k in now) { if (now[k] !== !!was[k]) { if (k === 'start') { if (now[k]) { if (mode === 'play') pause(); else ok(); } } else if (now[k]) { if (k === 'a' && mode !== 'play') ok(); else down(k); } else up(k); } was[k] = now[k]; }
  }, 16);
  addEventListener('message', (e) => {
    const m = e.data; if (e.source !== parent || !m || typeof m !== 'object') return;
    if (m.answer !== undefined) { const f = wait[m.answer]; delete wait[m.answer]; if (f) f(m.data); }
    else if (m.pad && performance.now() - padAt > 1000) { // the pad as GTA reads it: presses only, so a press is held for a moment
      const k = m.pad === 'ok' ? 'a' : m.pad; if (mode !== 'play') { if (k === 'a') ok(); return; } if (!/^(a|left|right|up|down)$/.test(k)) return; down(k); setTimeout(() => up(k), k === 'down' ? 420 : k === 'left' || k === 'right' ? 130 : 90);
    }
  });

  return {
    add(k, d) { games[k] = d; }, img, sound, blip, rect, type, label, wide, star, fx, held, W, H, get g() { return g; }, bot: Q.has('bot'),
    get dbg() { return { mode, run, table, play, end, title, set: (r) => { run = r; } }; },
    async boot() {
      document.documentElement.lang = he ? 'he' : 'en'; document.documentElement.dir = he ? 'rtl' : 'ltr'; cv.tabIndex = -1; cv.style.outline = 'none';
      def = games[id] || games.philip; $('h2').textContent = T.top; $('#who label').textContent = T.name; $('#keys').replaceChildren(...keyLine()); paintMusic(); paint();
      title(); requestAnimationFrame(loop); wake(); music('title'); focus();
      const r = await tell('scores', { game: id }); if (r) take(r);
    },
  };
})();
