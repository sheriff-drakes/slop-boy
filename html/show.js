/* Shows. On stage: reads the round out of Freestyle King's own page and hands it to Lua. In the crowd: the beat, the words over the head
   of whoever is on stage, and the cheers. Everything that comes from another player is written as plain text. */
window.SlopShow = (() => {
  const $ = (id) => document.getElementById(id), HOME = ['https://slop-assets.grapeseed.workers.dev/freestyle/', 'https://freestyle.grapeseedstudios.com/']; // where the beats are, and where else
  let T = window.SLOP_TEXT.en, post = null, INGAME = false, focusGame = () => {};

  // ---------- on stage ----------
  // what the round looks like right now, from the game's page: window.engine keeps the beat, and the words are the rows on the screen
  const ROUND = `(() => { const box = document.querySelector('.gridwin .rows'), e = window.engine, b = e && e.beat; if (!box || !b || !e.spb) return '';
    const all = box.children, n = all.length - e.countIn, p = e.pos(), at = Math.max(0, Math.floor(p / 4) - e.countIn), from = Math.floor(at / 48) * 48, rows = [];
    let inf = false; try { inf = JSON.parse(localStorage.getItem('rhyme-he-v1')).bars === 'inf' && !/ מתוך /.test((document.querySelector('.barinfo') || {}).textContent || ''); } catch {}
    const hex = (c) => '#' + ((c.match(/\\d+/g) || [243, 236, 250]).slice(0, 3).map((x) => (+x).toString(16).padStart(2, '0')).join(''));
    for (let i = from; i < Math.min(n, from + 72); i++) { const w = all[i + e.countIn].querySelector('.word'); rows.push(w ? [w.textContent, hex(w.style.backgroundColor || w.style.borderColor)] : ['', '#f3ecfa']); }
    return JSON.stringify({ t: box.__slop || (box.__slop = Date.now()), name: b.name || '', audio: b.make || b.up ? '' : b.audio || '', bpm: b.bpm, bars: b.bars || 0, pos: p, countIn: e.countIn, total: inf ? 0 : n, paused: !!e.held, over: !inf && p >= (e.countIn + n) * 4, from, rows }) })()`;
  let allowed = true, here = false, on = false, sent = null, sentAt = 0, busy = false, noteT = 0, crowd = 0, score = 0;
  function round() { try { const r = JSON.parse(SlopBridge.ask(ROUND) || 'null'); return r && r.t && r.pos >= 0 ? r : null; } catch { return null; } }
  function paint() {
    const b = $('golive'); b.hidden = !(here && allowed); b.classList.toggle('on', on); b.setAttribute('aria-pressed', String(on));
    $('golive-text').textContent = on ? T.live : T.goLive; $('golive-n').hidden = !on; $('golive-s').hidden = !(on && sent); $('golive-n').lastElementChild.textContent = crowd; $('golive-s').lastElementChild.textContent = score;
  }
  function note(text) { clearTimeout(noteT); $('live-note').textContent = text; $('live-note').classList.add('on'); noteT = setTimeout(() => $('live-note').classList.remove('on'), 6000); }
  async function tell(d) {
    busy = true; let r = null;
    try { const a = await post('show', d); r = a && await a.json(); } catch { /* next time */ }
    busy = false; if (r) { crowd = r.crowd || 0; if (d && !r.ok) sent = null; } paint();
  }
  function off() { if (sent) { sent = null; tell({}); } }
  function look() {
    if (!on || !here || busy) return;
    const now = performance.now(), r = round();
    if (!r) { // the round is gone. It was one if at least four lines were said, else it was only opened and left
      if (!sent || sent.over) return; if (sent.paused || (now - sent.zero) * sent.bpm / 240000 - sent.countIn < 4) return off();
      sent = { ...sent, over: true, rows: [] }; sentAt = now; return tell(pack(sent, now - sent.zero));
    }
    if ((!sent || sent.t !== r.t || sent.over) && r.over) return;
    const zero = now - r.pos * 60000 / r.bpm; // when the round began, on this clock
    const same = sent && sent.t === r.t && sent.paused === r.paused && sent.over === r.over && sent.from === r.from && (sent.rows.length === r.rows.length || (!r.total && sent.from + sent.rows.length > Math.floor(r.pos / 4) - r.countIn + 4));
    if (same && (r.paused || r.over || Math.abs(zero - sent.zero) < 70)) return;
    if (now - sentAt < 350) return;
    if (sent && r.over) r.rows = [];
    if (!sent || sent.t !== r.t) score = 0;
    sent = { ...r, zero }; sentAt = now;
    tell(pack(r, Math.max(0, r.pos) * 60000 / r.bpm));
  }
  function pack(r, ms) {
    return { round: r.t, name: r.name.slice(0, 40), audio: (/audio\/[\w-]+\.mp3$/.exec(r.audio) || [''])[0], bpm: r.bpm, bars: r.bars, countIn: r.countIn, total: r.total, paused: r.paused, over: r.over, from: r.from, rows: r.rows, ms };
  }

  // ---------- in the crowd ----------
  let ctx = null, gain = null, src = null, bufs = new Map(), s = null, zero = 0, want = 0, raf = 0, last = '', url = '', started = 0;
  const OK = /^audio\/[\w-]+\.mp3$/, HEX = /^#[0-9a-f]{6}$/i;
  function ready() { if (!ctx) { ctx = new AudioContext(); gain = ctx.createGain(); gain.gain.value = 0; gain.connect(ctx.destination); } if (ctx.state === 'suspended') ctx.resume(); }
  function load(u) {
    if (!bufs.has(u)) { bufs.set(u, fetch(HOME[0] + u).then((r) => (r.ok ? r : Promise.reject())).catch(() => fetch(HOME[1] + u)).then((r) => r.arrayBuffer()).then((b) => ctx.decodeAudioData(b)).catch(() => { bufs.delete(u); return null; })); if (bufs.size > 2) bufs.delete(bufs.keys().next().value); }
    return bufs.get(u);
  }
  function hush() { if (src) { try { src.stop(); } catch { /* not begun */ } src.disconnect(); src = null; } url = ''; }
  const secs = () => (performance.now() - zero) / 1000;
  async function sound() {
    if (!s || s.paused || s.over || !OK.test(s.audio || '')) return hush();
    ready(); const u = s.audio, buf = await load(u); if (!buf || !s || s.audio !== u || s.paused || s.over) return;
    if (src && url === u && Math.abs(secs() - (ctx.currentTime - started)) < .05) return; // still together
    hush(); const bar = 240 / s.bpm, bars = s.bars || Math.round(buf.duration / bar), end = bars > 0 ? Math.min(buf.duration, bars * bar) : buf.duration, at = secs();
    src = ctx.createBufferSource(); src.buffer = buf; src.loop = true; src.loopStart = 0; src.loopEnd = end; src.connect(gain); url = u; started = ctx.currentTime - at;
    if (at < 0) src.start(ctx.currentTime - at); else src.start(0, at % end);
  }
  const fill = (t, ...a) => a.reduce((x, v, i) => x.replace(`{${i}}`, v), t);
  function stage(m) {
    if (m.locale) T = window.SLOP_TEXT[m.locale] || T;
    const box = $('show'); if (!m.s) { s = null; hush(); cancelAnimationFrame(raf); raf = 0; box.classList.remove('on'); return; }
    const fresh = !s || s.id !== m.id || s.round !== m.s.round; s = { ...m.s, id: m.id, rows: Array.isArray(m.s.rows) ? m.s.rows : [] }; zero = performance.now() - m.ms;
    box.dir = T.dir; $('show-who').textContent = s.who; $('show-beat').textContent = s.name; $('show-key').firstElementChild.textContent = m.key || ''; $('show-key').lastElementChild.textContent = T.cheer;
    $('show-vs').textContent = s.vs ? fill(T.toBeat, s.vs.who, s.vs.score) : ''; points(s.score || 0, fresh); last = '';
    box.classList.toggle('over', !!s.over); box.classList.add('on'); sound(); if (!raf) raf = requestAnimationFrame(tick);
  }
  function points(n, quiet) { const e = $('show-score'); if (s) s.score = n; e.lastElementChild.textContent = n; if (!quiet) { e.classList.remove('hit'); void e.offsetWidth; e.classList.add('hit'); } }
  function tick() {
    raf = 0; if (!s) return; raf = requestAnimationFrame(tick);
    const beat = Math.floor(secs() * s.bpm / 60), bar = Math.floor(beat / 4), step = ((beat % 4) + 4) % 4, line = bar - s.countIn, k = s.over ? 'over' : s.paused ? 'paused' : beat;
    if (k === last) return; last = k;
    const w = $('show-word'), nx = $('show-next'), row = (i) => s.rows[i - s.from] || null, tint = (r) => (r && HEX.test(r[1]) ? r[1] : '#f3ecfa');
    let text = '', color = '#f3ecfa', after = '', big = false;
    if (s.over) { const v = s.vs; text = v ? (s.score === v.score ? T.tie : fill(T.wins, s.score > v.score ? s.who : v.who)) : T.over; color = '#d8f244'; }
    else if (s.paused) text = T.paused;
    else if (line < 0) { const left = s.countIn * 4 - beat; text = left <= 8 ? String(left) : T.listen; big = left <= 8; const r = row(0); after = r ? r[0] : ''; }
    else if (!s.total || line < s.total) { const r = row(line), n = row(line + 1); text = r ? r[0] || '· · ·' : ''; color = tint(r); after = n && (!s.total || line + 1 < s.total) ? n[0] : ''; big = true; }
    w.textContent = text; w.style.color = color; w.classList.toggle('big', big); w.classList.toggle('hit', line >= 0 && step === 3 && !s.over && !s.paused); nx.textContent = after;
    [...$('show-dots').children].forEach((d, i) => { d.style.background = i <= step && !s.over && !s.paused && beat >= 0 ? (i === 3 && line >= 0 ? color : '#f3ecfa') : ''; });
    if (step === 0) sound(); // once in a bar: still with the words?
  }
  function place(m) {
    const b = $('show'), pin = !(m.x >= 0); b.classList.toggle('pin', pin);
    b.style.transform = pin ? '' : `translate(${(m.x * innerWidth).toFixed(1)}px,${(m.y * innerHeight).toFixed(1)}px) scale(${m.near.toFixed(3)})`;
    if (gain && Math.abs(m.vol - want) > .005) gain.gain.setTargetAtTime(m.vol, ctx.currentTime, .08); want = m.vol;
  }

  return {
    start(o) {
      post = o.post; INGAME = o.INGAME; focusGame = o.focusGame;
      $('golive').onclick = () => { on = !on; if (!on) off(); note(on ? T.liveNote : T.liveOff); paint(); focusGame(); };
      setInterval(look, 200);
      setInterval(async () => { if (on && here) { try { const r = await post('crowd'); if (r) crowd = (await r.json()).crowd || 0; } catch { /* later */ } paint(); } }, 3000);
    },
    allow(v) { allowed = v; },
    game(g, words) { // which game is open. Only Freestyle King has shows
      T = words; const now = !!g && g.id === 'freestyle'; if (here && !now) { off(); on = false; $('live-note').classList.remove('on'); } here = now; paint();
    },
    hear(m) {
      if (m.action === 'stage') stage(m); else if (m.action === 'stageAt') place(m);
      else if (m.action === 'cheer') { if (m.mine) { score = m.score; paint(); const b = $('golive'); b.classList.remove('hit'); void b.offsetWidth; b.classList.add('hit'); } else if (s && s.id === m.id) points(m.score); }
      else return false; return true;
    },
    get debug() { return { sent, on, s, secs: secs(), src: !!src, drift: src ? secs() - (ctx.currentTime - started) : null, gain: gain && gain.gain.value }; },
  };
})();
