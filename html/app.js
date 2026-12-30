/* SLOP BOY: the console on the player's screen. Lua sends {action:'open'|'close'|'pad'}; the page answers with 'closed', 'playing',
   'stopped' and 'centre'. Opened outside FiveM it runs by itself (?lang=he, ?at=<id> stand on a game, ?game=<id> start it, ?quick, ?all). */
(() => {
  const $ = (id) => document.getElementById(id), body = document.body, root = document.documentElement, cls = (c, v) => body.classList.toggle(c, v);
  const INGAME = typeof window.GetParentResourceName === 'function';
  const RES = INGAME ? window.GetParentResourceName() : '';
  const Q = new URLSearchParams(location.search);
  const post = (name, data = {}) => (INGAME ? fetch(`https://${RES}/${name}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) }).catch(() => {}) : Promise.resolve());
  const keep = (k, v) => { try { if (v === undefined) return localStorage.getItem('slopboy-' + k); localStorage.setItem('slopboy-' + k, v); } catch { /* no storage */ } return null; };
  const later = (() => { let set = new Set(); return { go(f, ms) { const t = setTimeout(() => { set.delete(t); f(); }, ms); set.add(t); return t; }, clear() { set.forEach(clearTimeout); set = new Set(); } }; })();

  const ICON = {
    on: '<svg viewBox="0 0 24 24"><path d="M4 9.5v5h3.5L12 18.5v-13L7.500 9.5zM15.5 9a4 4 0 0 1 0 6M18 6.5a8 8 0 0 1 0 11"/></svg>',
    off: '<svg viewBox="0 0 24 24"><path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5zM16 9.5l5 5M21 9.5l-5 5"/></svg>',
    who: '<svg viewBox="0 0 24 24"><circle cx="12" cy="8" r="3.6"/><path d="M5 20c.6-4 3.4-6 7-6s6.4 2 7 6"/></svg>',
    cup: '<svg viewBox="0 0 24 24"><path d="M7 4h10v5a5 5 0 0 1-10 0zM7 6H3.5c0 3 1.500 5 4 5M17 6h3.500c0 3-1.500 5-4 5M12 14v4M8 20h8"/></svg>',
    mic: '<svg viewBox="0 0 24 24"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.5 11.5a6.5 6.5 0 0 0 13 0M12 18v3"/></svg>',
  };

  // ---------- words ----------
  let T = window.SLOP_TEXT.en, heb = 0; // heb: which half of a game's [English, Hebrew]
  const say = (x) => (Array.isArray(x) ? x[heb] || x[0] : x || '');
  function speak(lang) {
    const k = window.SLOP_TEXT[lang] ? lang : 'en'; T = window.SLOP_TEXT[k]; heb = k === 'he' ? 1 : 0; root.lang = k; root.dir = T.dir;
    document.querySelectorAll('[data-t]').forEach((e) => { e.textContent = T[e.dataset.t]; });
    document.querySelectorAll('[data-l]').forEach((e) => e.setAttribute('aria-label', T[e.dataset.l]));
  }
  const rtl = () => T.dir === 'rtl';

  // ---------- the console's own small sounds ----------
  let ctx = null, sfx = keep('sfx') !== '0';
  function beep(notes, type = 'square', vol = .045) {
    if (!sfx) return;
    try {
      ctx = ctx || new AudioContext(); if (ctx.state === 'suspended') ctx.resume();
      let t = ctx.currentTime + .01;
      for (const [f, d, slide] of notes) {
        if (f) {
          const o = ctx.createOscillator(), g = ctx.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); if (slide) o.frequency.exponentialRampToValueAtTime(slide, t + d);
          g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0008, t + d); o.connect(g).connect(ctx.destination); o.start(t); o.stop(t + d + .02);
        }
        t += d * .82;
      }
    } catch { /* no sound */ }
  }
  const S = {
    move: () => beep([[620, .05]]), boot: () => beep([[196, .11], [0, .05], [294, .1], [392, .1], [587, .32]], 'triangle', .13),
    pick: () => beep([[440, .06], [660, .06], [990, .14]]), clunk: () => beep([[120, .09, 50]], 'square', .12), back: () => beep([[520, .06], [330, .1]]), off: () => beep([[392, .08], [262, .14]], 'triangle', .1),
  };
  function paintSfx() {
    const w = sfx ? T.soundOn : T.soundOff; $('mute').innerHTML = $('boot-sound').innerHTML = sfx ? ICON.on : ICON.off;
    $('boot-sound').append(Object.assign(document.createElement('span'), { textContent: w })); $('mute').setAttribute('aria-label', w);
  }
  function flipSfx() { sfx = !sfx; keep('sfx', sfx ? '1' : '0'); paintSfx(); S.move(); screen.focus(); }

  // ---------- which games ----------
  const screen = $('screen');
  let state = 'off', games = [], at = 0, game = null, frame = null, holdMs = 700, small = false, booted = false; // small: in the corner while the character walks
  let shelves = [[], []], shelf = 0; const tops = {}; // shelf 0: the SLOP games, 1: the retro games. tops: each retro game's record on this server
  function choose(cfg, retro) {
    const all = retro ? (cfg.retro === false ? [] : window.SLOP_RETRO) : window.SLOP_GAMES.concat(cfg.extra || []), has = (l, id) => Array.isArray(l) && l.includes(id);
    const list = all.filter((g) => (!g.off || has(cfg.force, g.id)) && !has(cfg.deny, g.id) && (!(cfg.allow || []).length || has(cfg.allow, g.id)));
    const order = Array.isArray(cfg.order) ? cfg.order : [], place = (g) => { const i = order.indexOf(g.id); return i < 0 ? 999 : i; };
    return list.sort((a, b) => place(a) - place(b));
  }
  const cover = (g) => `url("${g.cover || `img/covers/${g.id}.webp`}")`;

  function stand(n, quiet) { // in front of the other shelf
    if (!shelves[n].length) { if (shelves[1 - n].length && n !== 1 - n && !shelves[shelf].length) n = 1 - n; else if (shelves[shelf].length) return; }
    shelf = n; games = shelves[n]; at = 0; [...$('shelves').children].forEach((b, k) => b.classList.toggle('on', k === n)); $('shelves').hidden = $('tip-shelf').hidden = !(shelves[0].length && shelves[1].length);
    if (!quiet) S.back(); draw();
  }
  function draw() {
    $('row').replaceChildren(...games.map((g, i) => {
      const b = document.createElement('button'), art = document.createElement('i');
      b.className = 'tile'; b.tabIndex = -1; b.setAttribute('aria-label', say(g.name)); art.style.backgroundImage = cover(g); b.append(art);
      b.onclick = () => (i === at ? launch() : select(i));
      return b;
    }));
    $('go').hidden = !games.length; if (!games.length) { $('name').textContent = T.none; $('line').textContent = ''; $('facts').replaceChildren(); return; }
    select(Math.max(0, games.findIndex((g) => g.id === (Q.get('at') || keep(shelf ? 'lastretro' : 'last')))), true);
  }
  function select(i, quiet) {
    if (!games.length) return;
    const n = (i + games.length) % games.length; if (n === at && !quiet) return;
    at = n; const g = games[at]; if (!quiet) S.move();
    $('art').style.backgroundImage = cover(g); $('name').textContent = say(g.name); $('line').textContent = say(g.line);
    const facts = [[ICON.who, say(g.who), '']];
    if (g.mic === 'need') facts.push([ICON.mic, T.micNeed, 'warn']); else if (g.mic === 'type') facts.push([ICON.mic, T.micType, 'warn']); else if (g.mic === 'nice') facts.push([ICON.mic, T.micNice, '']);
    if (g.retro) { const r = tops[g.id]; facts.splice(0, 1, [ICON.cup, r ? T.record.replace('{0}', r.s.toLocaleString('en')).replace('{1}', r.n) : T.noRecord, '']); }
    if (g.age) facts.push(['', g.age, 'warn']);
    $('facts').replaceChildren(...facts.filter((f) => f[1]).map(([icon, t, c]) => { const li = document.createElement('li'); li.className = c; li.innerHTML = icon; li.append(t); return li; }));
    [...$('row').children].forEach((b, k) => b.classList.toggle('on', k === at));
    // the chosen cartridge stays in sight, with its neighbours on both sides
    const row = $('row'), tile = row.children[at], W = screen.clientWidth, start = rtl() ? row.offsetWidth - tile.offsetLeft - tile.offsetWidth : tile.offsetLeft;
    const x = Math.max(0, Math.min(row.offsetWidth - W, start - W * .42 + tile.offsetWidth / 2));
    row.style.transform = `translateX(${rtl() ? x : -x}px)`;
  }

  // ---------- open and close ----------
  function open(cfg = {}) {
    if (state !== 'off') return;
    later.clear(); state = 'boot'; wanted = cfg.join || null; speak(cfg.locale || 'en'); shelves = [choose(cfg), choose(cfg, true)]; holdMs = cfg.holdMs || 700;
    root.style.setProperty('--holdms', holdMs + 'ms'); root.style.setProperty('--maxratio', cfg.maxRatio || 2.5);
    body.className = INGAME ? '' : 'dev'; $('cart').className = ''; stand(shelves[1].some((g) => g.id === (Q.get('at') || Q.get('game'))) ? 1 : 0, true); records(); paintSfx(); paintVol(); void body.offsetWidth;
    paintSite(cfg.site); small = !!cfg.small; invites = cfg.invites !== false; SlopShow.allow(cfg.shows !== false);  cls('small', small); cls('left', cfg.side === 'left'); cls('up', true); cls('booting', true); screen.focus();
    const quick = cfg.quick || cfg.join || booted || Q.has('quick') || Q.has('game');
    booted = small; // the start-up screen once, not every time it comes out of the pocket
    if (!quick) later.go(S.boot, 700);
    later.go(ready, quick ? 60 : 2300);
  }
  let wanted = null;
  function ready() {
    if (state !== 'boot') return;
    state = 'pick'; cls('ready', true); screen.focus(); select(at, true); if (wanted) { const w = wanted; wanted = null; join(w.game, w.code); return; }
    if (!INGAME && Q.get('game')) { const i = games.findIndex((g) => g.id === Q.get('game')); if (i >= 0) { select(i, true); launch(); } }
  }
  function close(told) { // told = Lua already knows
    if (state === 'off') return;
    drop1(false); drop(); goTo = ''; later.clear(); hold(false); S.off(); state = 'off'; game = null; $('play').setAttribute('aria-hidden', 'true');
    SlopShow.game(null, T); for (const c of ['up', 'playing', 'zoom', 'loaded', 'inside', 'insert']) cls(c, false); cls('down', true);
    if (!told) post('closed');
    later.go(() => { body.className = INGAME ? 'hidden' : 'dev hidden'; }, 430);
  }

  // ---------- the full site, in the player's own browser ----------
  let site = '', siteT = 0;
  function paintSite(url) { // an https address or nothing
    try { const u = new URL(url); site = u.protocol === 'https:' ? u.href : ''; } catch { site = ''; }
    const name = site && new URL(site).hostname; for (const id of ['site', 'wait-site', 'tip-site']) $(id).hidden = !site;
    $('tip-site').textContent = $('wait-site').querySelector('b').textContent = name; $('site').title = name;
  }
  function goSite() {
    if (!site) return; S.pick();
    if (!INGAME) window.open(site, '_blank', 'noopener'); else if (window.invokeNative) window.invokeNative('openUrl', site);
    const w = $('site').firstElementChild; clearTimeout(siteT); w.textContent = T.siteOpen; siteT = setTimeout(() => { w.textContent = T.site; }, 4000); focusGame();
  }
  $('site').onclick = $('wait-site').onclick = goSite;

  // ---------- a room, and who is invited to it ----------
  let code = '', goTo = ''; // code: the room I am in. goTo: the room somebody invited me to
  const CODE = /^[A-Za-z0-9-]{3,12}$/;
  const linkOf = (g, c) => g.url + g.room + encodeURIComponent(c);
  function found(text, bare) { // the room code out of a link to this very game, or as its server says it
    if (!game || !game.room) return '';
    let c = bare ? String(bare) : '';
    if (!bare) {
      try { const u = new URL((text.match(/https?:\/\/\S+/) || [''])[0]), k = game.room.match(/^\?(\w+)=$/); if (u.hostname !== new URL(game.url).hostname) return ''; c = k ? u.searchParams.get(k[1]) || '' : (u.pathname.match(/^\/r\/([^/]+)/) || [])[1] || ''; } catch { return ''; }
    }
    if (!CODE.test(c)) return '';
    c = c.toUpperCase(); if (c !== code) { code = c; paintRoom(); } return c;
  }
  function paintRoom() { SlopShow.game(state === 'play' && game, T); $('invite').hidden = !(game && game.room && invites); $('invite').classList.toggle('live', !!code); $('drop').classList.toggle('known', !!code); }
  setInterval(() => { if (state === 'play' && game && game.room) found(SlopBridge.href()); }, 700);
  let invites = true;
  const dropping = () => $('drop').classList.contains('on');
  async function drop1(v) { // the sheet
    if (v === dropping()) return; $('drop').classList.toggle('on', v); $('drop').setAttribute('aria-hidden', String(!v));
    if (!v) { focusGame(); return; }
    paintRoom(); const box = $('near'), note = (t) => { const p = document.createElement('p'); p.textContent = t; box.replaceChildren(p); }; note(T.looking);
    if (!code) $('code').focus();
    let list = []; try { const r = await post('near'); list = r ? (await r.json()).list || [] : INGAME ? [] : DEMO; } catch { /* nobody */ }
    if (!list.length) return note(T.nobody);
    box.replaceChildren(...list.map((p) => {
      const row = document.createElement('div'), name = document.createElement('b'), b = document.createElement('button'); row.className = 'mate'; name.textContent = p.name; name.dir = 'auto';
      b.textContent = p.has ? T.send : T.noConsole; b.disabled = !p.has;
      b.onclick = async () => {
        const c = code || $('code').value.trim().toUpperCase(); if (!CODE.test(c)) { $('code').focus(); return; }
        b.disabled = true; const r = await post('invite', { to: p.id, game: game.id, code: c }); let ok = !INGAME; try { if (r) ok = (await r.json()).ok; } catch { /* no answer */ }
        b.textContent = ok ? T.sent : T.inviteFail; if (ok) S.pick(); setTimeout(() => { b.textContent = T.send; b.disabled = false; }, 6000);
      };
      row.append(name, b); return row;
    }));
  }
  const DEMO = [{ id: 2, name: 'Dana Cole', has: true }, { id: 3, name: 'Rick Alvarez', has: true }, { id: 4, name: 'Mo', has: false }];
  $('invite').onclick = () => drop1(!dropping()); $('drop-x').onclick = () => drop1(false); $('drop-code').onsubmit = (e) => e.preventDefault();
  $('drop').addEventListener('keydown', (e) => { if (e.code === 'Escape') { e.stopPropagation(); drop1(false); } });

  let callT = 0, call = null;
  function ring(m) {
    const g = window.SLOP_GAMES.concat(m.extra || []).find((x) => x.id === m.game); if (!g || !g.room || !CODE.test(m.code)) return;
    if (state === 'off') speak(m.locale || 'en');
    clearTimeout(callT); call = m; $('call').classList.remove('on'); void $('call').offsetWidth;
    $('call-art').style.backgroundImage = cover(g); $('call-who').textContent = T.invites.replace('{0}', m.from); $('call-game').textContent = say(g.name); $('call-key').textContent = state === 'play' ? '' : m.key || '';
    $('call').style.setProperty('--ttl', (m.ttl || 25) + 's'); $('call').classList.add('on'); S.pick(); callT = setTimeout(hush, (m.ttl || 25) * 1000);
  }
  function hush() { clearTimeout(callT); call = null; $('call').classList.remove('on'); }
  $('call-go').onclick = () => { if (!call) return; const m = call; hush(); post('answered'); join(m.game, m.code); };
  function join(id, c) { // into the room: from the menu, or out of another game
    const i = shelves[0].findIndex((g) => g.id === id && g.room); if (i < 0 || !CODE.test(c)) return; if (shelf) stand(0, true);
    goTo = c; if (state === 'play') { game = games[i]; keep('last', id); at = i; $('title').textContent = $('wait-name').textContent = say(game.name); $('wait-art').style.backgroundImage = cover(game); mount(); post('playing', { id }); } else if (state === 'pick') { select(i, true); launch(); }
  }

  // ---------- a game ----------
  function launch() {
    if (state !== 'pick' || !games.length) return;
    state = 'play'; game = games[at]; keep(game.retro ? 'lastretro' : 'last', game.id); S.pick();
    const rise = small ? 420 : 0; cls('small', false); // out of the corner to the middle first
    const c = $('cart'); $('cart-label').style.backgroundImage = cover(game); c.className = ''; later.go(() => { c.className = 'in'; cls('insert', true); }, rise); later.go(S.clunk, 400 + rise);
    $('title').textContent = $('wait-name').textContent = say(game.name); $('wait-art').style.backgroundImage = cover(game);
    mount(); // the game starts loading while its cartridge drops
    later.go(() => { const s = screen.getBoundingClientRect(); $('device').style.setProperty('--z', Math.max(innerWidth / s.width, innerHeight / s.height) * 1.02); cls('zoom', true); }, 780 + rise);
    later.go(() => { cls('playing', true); $('play').setAttribute('aria-hidden', 'false'); focusGame(); }, 1230 + rise);
    post('playing', { id: game.id });
  }
  let loadT = 0;
  const broken = () => $('wait').classList.contains('failed');
  function mount() {
    drop(); cls('loaded', false); cls('inside', false); $('wait').classList.remove('failed'); $('wait-text').textContent = T.loading;
    const f = document.createElement('iframe');
    f.name = 'slop_gameboy'; // FiveM remembers the microphone answer by this name
    f.allow = 'microphone *; autoplay *; gamepad *; clipboard-read *; clipboard-write *; fullscreen *; screen-wake-lock *';
    f.src = goTo && game.room ? linkOf(game, goTo) : game.retro ? game.url + '&lang=' + root.lang : game.url; code = goTo; goTo = ''; drop1(false); paintRoom();
    f.addEventListener('load', () => { if (frame !== f || broken()) return; clearTimeout(loadT); SlopBridge.styles(); later.go(SlopBridge.styles, 2500); cls('loaded', true); cls('inside', SlopBridge.inside); focusGame(); });
    f.addEventListener('mouseenter', focusGame);
    frame = f; $('frame').append(f);
    loadT = setTimeout(() => { if (frame === f && !body.classList.contains('loaded')) $('wait-text').textContent = T.slow; }, 12000);
    SlopBridge.watch(f, {
      esc: (down, again) => (down ? again || hold(true) : hold(false)),
      failed: () => { clearTimeout(loadT); cls('loaded', false); $('wait').classList.add('failed'); $('wait-text').textContent = T.failed; },
      page(href) { // a link inside one game may lead to another
        cls('inside', true); SlopBridge.setVolume(level());
        try { const h = new URL(href).hostname, o = window.SLOP_GAMES.find((g) => new URL(g.url).hostname === h); if (o) $('title').textContent = say(o.name); } catch { /* keep the title */ }
      },
      room: found, copied: () => drop1(true), // the game's own "copy link" button: here it opens the list of people
      lock: (v) => cls('lock', v),
      centre: () => post('centre'),
      middle: () => { const r = f.getBoundingClientRect(); return { x: innerWidth / 2 - r.left, y: innerHeight / 2 - r.top }; },
    });
  }
  function drop() { code = ''; SlopBridge.stop(); clearTimeout(loadT); if (frame) { const f = frame; frame = null; f.src = 'about:blank'; f.remove(); } cls('lock', false); }
  function focusGame() { if (state !== 'play' || !frame || broken() || dropping()) return; frame.focus(); try { frame.contentWindow.focus(); } catch { /* fine */ } }
  // the keyboard always goes back to the game: after a press on the bar, and when something else took it
  setInterval(() => { if (state === 'play' && body.classList.contains('loaded') && document.activeElement !== frame && !document.querySelector('#bar:hover')) focusGame(); }, 500);

  function toConsole() {
    if (state !== 'play') return;
    later.clear(); hold(false); drop1(false); drop(); game = null; state = 'pick'; $('play').setAttribute('aria-hidden', 'true');
    SlopShow.game(null, T); for (const c of ['loaded', 'playing', 'insert', 'zoom', 'inside']) cls(c, false); $('cart').className = ''; cls('small', small); S.back(); screen.focus(); post('stopped'); later.go(() => select(at, true), 60);
  }

  // ---------- ESC, held ----------
  let holdT = 0, holding = false;
  function hold(v) {
    if (v === holding || (v && state !== 'play')) return; holding = v; clearTimeout(holdT);
    if (!v) { $('hold').classList.remove('on'); return; }
    // a short press belongs to the game alone; the ring shows only when the key stays down
    holdT = setTimeout(() => { $('hold').classList.add('on'); holdT = setTimeout(toConsole, holdMs); }, 220);
  }

  // ---------- volume of the game ----------
  let vol = keep('vol') === null ? 80 : +keep('vol'), muted = false;
  const level = () => (muted ? 0 : (vol / 100) ** 1.6);
  function paintVol() { const v = muted ? 0 : vol; $('volume').value = v; $('volume').style.setProperty('--v', v + '%'); $('volbtn').innerHTML = v ? ICON.on : ICON.off; }
  $('volume').oninput = (e) => { vol = +e.target.value; muted = false; keep('vol', vol); paintVol(); SlopBridge.setVolume(level()); };
  SlopShow.start({ post, INGAME, focusGame: () => focusGame() });
  $('volume').onchange = focusGame;
  $('volbtn').onclick = (e) => { e.preventDefault(); muted = !muted && vol > 0; if (!muted && !vol) vol = 60; paintVol(); SlopBridge.setVolume(level()); focusGame(); };

  // ---------- the retro games' scores: the game's page asks, the server answers ----------
  const DEMOTOPS = { philip: { n: 'Dana Cole', s: 1350 }, stack: { n: 'Rick Alvarez', s: 3600 } };
  const made = [['Dana Cole', 1350], ['Rick Alvarez', 1050], ['Mo', 825], ['שרה כהן', 600], ['Tino', 300]].map(([n, s]) => ({ n, s })); // outside FiveM
  function demoTable(m) { if (m.arcade === 'score') { made.push({ n: m.name, s: m.score, me: true }); made.sort((a, b) => b.s - a.s); } return { list: made, mine: (made.find((r) => r.me) || { s: 0 }).s, name: 'Philip' }; }
  async function records() { let r = null; try { const a = await post('tops'); r = a ? await a.json() : DEMOTOPS; } catch { /* no answer */ } for (const k in tops) delete tops[k]; Object.assign(tops, r); if (shelf && state !== 'play' && games.length) select(at, true); }
  async function arcade(m, from) {
    if (!game || !game.retro || !['scores', 'run', 'score'].includes(m.arcade)) return;
    let data = null; try { const r = await post(m.arcade, { game: game.id, score: m.score, name: m.name }); data = r ? await r.json() : demoTable(m); } catch { /* no answer */ }
    if (m.arcade === 'score') records(); try { from.postMessage({ answer: m.n, data }, '*'); } catch { /* it is gone */ }
  }
  let recT = 0;
  function record(m) {
    const g = window.SLOP_RETRO.find((x) => x.id === m.game); if (!g) return; if (state === 'off') speak(m.locale || 'en');
    const b = $('record'); b.children[0].style.backgroundImage = cover(g); const [t, who, was] = b.children[1].children; t.textContent = T.recordSet + ' · ' + say(g.name); who.replaceChildren(Object.assign(document.createElement('bdi'), { textContent: m.name }), ' ', Object.assign(document.createElement('bdi'), { textContent: (+m.score).toLocaleString('en') }));
    was.textContent = m.old ? T.recordBefore.replace('{0}', m.old).replace('{1}', (+m.was).toLocaleString('en')) : ''; b.classList.add('on'); clearTimeout(recT); recT = setTimeout(() => b.classList.remove('on'), 7000);
    if (sfx) try { const a = new Audio('arcade/snd/highscore.ogg'); a.volume = .35; a.play().catch(() => {}); } catch { /* no sound */ }
  }

  // ---------- buttons, keys, pad ----------
  const tap = (id) => { const b = $(id); b.classList.add('tap'); setTimeout(() => b.classList.remove('tap'), 110); };
  function press(k) {
    if (state === 'boot') { if (k === 'ok') { later.clear(); ready(); } else if (k === 'close') close(); return; }
    if (state === 'play') { if (k === 'exit') toConsole(); else if (game && game.retro && frame) frame.contentWindow.postMessage({ pad: k }, '*'); return; }
    if (state !== 'pick') return;
    if (k === 'right') { tap('k-right'); select(at + (rtl() ? -1 : 1)); } else if (k === 'left') { tap('k-left'); select(at + (rtl() ? 1 : -1)); }
    else if (k === 'up') { tap('k-up'); stand(1 - shelf); } else if (k === 'down') { tap('k-down'); stand(1 - shelf); }
    else if (k === 'ok') { tap('k-a'); launch(); } else if (k === 'close') { tap('k-b'); close(); }
  }
  const KEYS = { ArrowRight: 'right', ArrowLeft: 'left', ArrowUp: 'up', ArrowDown: 'down', KeyD: 'right', KeyA: 'left', KeyW: 'up', KeyS: 'down', Enter: 'ok', NumpadEnter: 'ok', Space: 'ok', Escape: 'close', Backspace: 'close' };
  addEventListener('keydown', (e) => {
    if (state === 'off') return;
    if (state === 'play') { if (e.code === 'Escape' && !e.repeat) hold(true); return; }
    if (e.code === 'KeyM') { if (!e.repeat) flipSfx(); return; }
    const k = KEYS[e.code]; if (!k) return; e.preventDefault(); if (e.repeat && (k === 'ok' || k === 'close')) return; press(k);
  });
  addEventListener('keyup', (e) => { if (e.code === 'Escape') hold(false); });
  screen.addEventListener('wheel', (e) => { if (state === 'pick') select(Math.max(0, Math.min(games.length - 1, at + Math.sign(e.deltaY || e.deltaX)))); }, { passive: true });
  for (const [id, k] of [['k-up', 'up'], ['k-down', 'down'], ['k-left', 'left'], ['k-right', 'right'], ['k-a', 'ok'], ['k-b', 'close']]) $(id).onclick = () => { press(k); if (state !== 'play') screen.focus(); };
  [...$('shelves').children].forEach((b, k) => { b.onclick = () => { if (k !== shelf) stand(k); screen.focus(); }; });
  $('go').onclick = () => press('ok'); $('putaway').onclick = () => close(); $('mute').onclick = flipSfx; $('boot-sound').onclick = (e) => { e.stopPropagation(); flipSfx(); }; $('boot').onclick = () => press('ok');
  $('back').onclick = toConsole; $('giveup').onclick = toConsole; $('quit').onclick = () => close(); $('reload').onclick = mount; $('again').onclick = mount;
  addEventListener('contextmenu', (e) => e.preventDefault());

  // a gamepad: the browser's own reading when it has one, else what Lua reads from GTA (both together would press twice)
  let padSeen = -1e9; const was = {}, since = {};
  setInterval(() => {
    if (state === 'off' || (small && state !== 'play')) return; // walking: Lua reads the pad, the sticks move the character
    let p = null; try { p = [...navigator.getGamepads()].find((x) => x && x.connected); } catch { /* not allowed here */ }
    if (!p) return;
    const t = performance.now(), b = (i) => !!(p.buttons[i] && p.buttons[i].pressed), x = p.axes[0] || 0, y = p.axes[1] || 0; padSeen = t;
    const now = { right: b(15) || x > .6, left: b(14) || x < -.6, up: b(12) || y < -.75, down: b(13) || y > .75, ok: b(0), close: b(1), exit: b(8) };
    for (const k in now) {
      if (now[k] && !was[k]) { since[k] = t; if (k !== 'exit') press(k); }
      else if (now[k] && (k === 'left' || k === 'right') && t - since[k] > 380) { since[k] = t - 270; press(k); }
      if (k === 'exit' && now[k] && since[k] && t - since[k] > holdMs) { since[k] = 0; press('exit'); }
      was[k] = now[k];
    }
  }, 30);

  addEventListener('message', (e) => {
    const m = e.data; if (m && m.arcade && frame && e.source === frame.contentWindow) return arcade(m, e.source);
    if (!m || typeof m !== 'object' || (frame && e.source === frame.contentWindow)) return; // (never from the game's own frame)
    if (SlopShow.hear(m)) return;
    if (m.action === 'open') open(m.config || {});
    else if (m.action === 'close') close(true);
    else if (m.action === 'invite') ring(m);
    else if (m.action === 'join') { hush(); join(m.game, m.code); }
    else if (m.action === 'hush') hush();
    else if (m.action === 'record') record(m);
    else if (m.action === 'hide') cls('away', !!m.on);
    else if (m.action === 'step') cls('step', !!m.on);
    else if (m.action === 'pad' && (m.sure || performance.now() - padSeen > 1000)) press(m.key);
  });
  addEventListener('resize', () => { if (state === 'pick') select(at, true); });

  if (INGAME) (function hello() { post('ready').then((r) => { if (!r || !r.ok) setTimeout(hello, 1000); }); })(); // until Lua is up
  else {
    body.className = 'dev hidden'; addEventListener('keydown', (e) => { if (state === 'off' && e.code === 'KeyG') open(dev); });
    const dev = { site: 'https://slop.grapeseedstudios.com/', locale: Q.get('lang') || 'en', small: Q.has('small'), side: Q.get('side'), force: Q.has('all') ? ['seedwars', 'elementa', 'bars'] : [] };
    window.SLOPBOY = { record, ring, join, get code() { return code; }, open, close, launch, toConsole, select, get state() { return state; } };
    document.fonts.ready.then(() => open(dev));
  }
})();
