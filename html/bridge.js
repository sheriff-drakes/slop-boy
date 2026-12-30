/* What FiveM's browser takes away from a web game, given back.
   FiveM runs its pages with web security off, so this page may reach into the game's frame (in a normal browser it may not, and then
   everything here quietly does nothing). Four things:
   1. ESC held for a moment leaves the game, although the keyboard belongs to the game's frame.
   2. Volume for the whole game (Web Audio and <audio>/<video>).
   3. Mouse look. The off-screen browser refuses pointer lock, so first person games could not turn. While a game holds the "lock" the
      cursor is hidden, its steps are handed over as movementX/Y, and the client script puts it back in the middle before it runs out. */
/* 4. The room the player is in, for the Invite button: from the game's address, its own "copy link" button, or what its server says. */
window.SlopBridge = (() => {
  const CLEAR = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACAAAAAgCAYAAABzenr0AAAAGklEQVR42u3BAQEAAACCIP+vbkhAAQAAAO8GECAAAcm1w7EAAAAASUVORK5CYII=';
  let frame = null, on = {}, volume = 1, timer = 0, wins = new WeakMap(), current = null, wasIn = false;

  function reach() { // the game's window, when it is the game's and we may touch it
    try {
      const w = frame && frame.contentWindow; if (!w) return null;
      const href = w.location.href; if (!href || href === 'about:blank') return null;
      return w.document ? w : null;
    } catch { return null; }
  }

  function sound(w, st) {
    const AN = w.AudioNode && w.AudioNode.prototype, Dest = w.AudioDestinationNode;
    st.gains = new Set();
    if (AN && Dest) {
      const connect = AN.connect, disconnect = AN.disconnect, made = new WeakMap();
      const master = (ctx) => {
        let g = made.get(ctx);
        if (!g) { g = ctx.createGain(); g.gain.value = volume; connect.call(g, ctx.destination); made.set(ctx, g); st.gains.add(g); }
        return g;
      };
      const live = (n) => n instanceof Dest && !(w.OfflineAudioContext && n.context instanceof w.OfflineAudioContext);
      AN.connect = function (to, ...r) { if (live(to) && made.get(this.context) !== this) { connect.call(this, master(this.context), ...r); return to; } return connect.call(this, to, ...r); };
      AN.disconnect = function (...a) { if (a.length && live(a[0]) && made.get(this.context)) a[0] = made.get(this.context); return disconnect.apply(this, a); };
    }
    const M = w.HTMLMediaElement && w.HTMLMediaElement.prototype, d = M && Object.getOwnPropertyDescriptor(M, 'volume');
    st.media = new Set();
    if (d) {
      const own = new WeakMap(), routed = new WeakSet(), play = M.play;
      const real = (el) => { if (!own.has(el)) own.set(el, d.get.call(el)); d.set.call(el, own.get(el) * (routed.has(el) ? 1 : volume)); };
      Object.defineProperty(M, 'volume', { configurable: true, enumerable: true, get() { return own.has(this) ? own.get(this) : d.get.call(this); }, set(v) { d.set.call(this, v); own.set(this, +v); real(this); } });
      M.play = function () { st.media.add(this); real(this); return play.call(this); };
      const AC = w.AudioContext && w.AudioContext.prototype, src = AC && AC.createMediaElementSource;
      if (src) AC.createMediaElementSource = function (el) { routed.add(el); const n = src.call(this, el); real(el); return n; };
      st.applyMedia = () => { w.document.querySelectorAll('audio,video').forEach((e) => st.media.add(e)); st.media.forEach(real); };
    }
  }

  function mouse(w, st) {
    const doc = w.document, D = w.Document.prototype, E = w.Element.prototype, P = w.MouseEvent.prototype;
    const mx = Object.getOwnPropertyDescriptor(P, 'movementX'), my = Object.getOwnPropertyDescriptor(P, 'movementY');
    if (!mx || !my) return;
    const step = new WeakMap(), last = {};
    let el = null, askedAt = 0; const due = { pointermove: false, mousemove: false }; // due: this event has not yet seen the jump back to the middle
    const tell = () => setTimeout(() => { try { doc.dispatchEvent(new w.Event('pointerlockchange')); } catch { /* the page moved on */ } }, 0);
    const style = doc.createElement('style'); style.textContent = `html.slop-lock,html.slop-lock *{cursor:url(${CLEAR}) 0 0,none!important}`;
    const set = (x) => {
      if (el === x) return; el = x;
      if (!style.isConnected) (doc.head || doc.documentElement).appendChild(style);
      doc.documentElement.classList.toggle('slop-lock', !!x);
      delete last.mousemove; delete last.pointermove; due.pointermove = due.mousemove = false;
      if (x) centre();
      on.lock && on.lock(!!x); tell();
    };
    st.unlock = () => { if (!el) return false; set(null); return true; };
    st.locked = () => !!el;
    const centre = () => { askedAt = w.performance.now(); due.pointermove = due.mousemove = true; on.centre && on.centre(); };
    E.requestPointerLock = function () { set(this); return w.Promise.resolve(); };
    D.exitPointerLock = function () { set(null); };
    Object.defineProperty(D, 'pointerLockElement', { configurable: true, get() { return el; } });
    Object.defineProperty(P, 'movementX', { configurable: true, get() { const s = step.get(this); return s ? s[0] : mx.get.call(this); } });
    Object.defineProperty(P, 'movementY', { configurable: true, get() { const s = step.get(this); return s ? s[1] : my.get.call(this); } });
    const moved = (e) => {
      if (!e.isTrusted) return;
      if (!el) return;
      if (!el.isConnected) { set(null); return; }
      const mid = on.middle(), x = e.clientX, y = e.clientY, p = last[e.type];
      const near = Math.abs(x - mid.x) < w.innerWidth * .06 && Math.abs(y - mid.y) < w.innerHeight * .06;
      let dx = 0, dy = 0;
      if (p) { dx = x - p[0]; dy = y - p[1]; }
      // the jump back to the middle is ours, not the hand's
      if (due[e.type] && near) { if (Math.hypot(dx, dy) > w.innerHeight * .1) dx = dy = 0; due[e.type] = false; }
      last[e.type] = [x, y]; step.set(e, [dx, dy]);
      if (!near && (Math.abs(x - mid.x) > w.innerWidth * .22 || Math.abs(y - mid.y) > w.innerHeight * .22) && (!due[e.type] || w.performance.now() - askedAt > 180)) centre();
    };
    w.addEventListener('pointermove', moved, true); w.addEventListener('mousemove', moved, true);
    // under a real lock every press goes to the element that holds it, whatever is drawn in the middle of the screen
    for (const t of ['pointerdown', 'pointerup', 'mousedown', 'mouseup', 'click', 'wheel']) {
      w.addEventListener(t, (e) => {
        if (!el || !e.isTrusted || el.contains(e.target)) return;
        e.stopImmediatePropagation(); if (t !== 'wheel') e.preventDefault();
        el.dispatchEvent(new e.constructor(t, e));
      }, { capture: true, passive: t === 'wheel' });
    }
  }

  function keys(w, st) {
    w.addEventListener('keydown', (e) => {
      if (e.key !== 'Escape' && e.code !== 'Escape') return;
      if (!e.repeat && st.unlock && st.unlock()) { e.stopImmediatePropagation(); e.preventDefault(); } // as a browser does: the first ESC only frees the mouse
      on.esc && on.esc(true, e.repeat);
    }, true);
    w.addEventListener('keyup', (e) => { if (e.key === 'Escape' || e.code === 'Escape') on.esc && on.esc(false); }, true);
  }

  function room(w) {
    const code = (text) => { const c = on.room && on.room(String(text || '')); return !!c; };
    const clip = w.navigator.clipboard;
    if (clip) { const write = clip.writeText && clip.writeText.bind(clip); clip.writeText = (t) => { if (code(t) && on.copied) on.copied(); return write ? write(t).catch(() => {}) : w.Promise.resolve(); }; }
    w.navigator.share = (d) => { if (d && code(d.url || d.text) && on.copied) { on.copied(); return w.Promise.resolve(); } return w.Promise.reject(new w.DOMException('no share sheet here', 'AbortError')); };
    // the server's own "you are in room X": small text messages only, read and left alone
    const WS = w.WebSocket;
    w.WebSocket = class extends WS { constructor(...a) { super(...a); this.addEventListener('message', (e) => {
      if (typeof e.data !== 'string' || e.data.length > 60000 || !/"room"/.test(e.data.slice(0, 60))) return;
      try { const m = JSON.parse(e.data), r = typeof m.room === 'object' && m.room || m; if (r.code) on.room && on.room(null, r.code); } catch { /* not ours */ }
    }); } };
  }

  // FiveM Enhanced runs Chromium 103, one version before CSS "translate: / rotate: / scale:". A game that uses them gets its signs and
  // cards out of place, so the same rules are added again as "transform:", right after each of the game's stylesheets.
  function oldCss(w) {
    if (w.CSS.supports('translate', '0')) return;
    const OWN = /(^|;)\s*(translate|rotate|scale)\s*:/, two = (v) => { let d = 0, o = ''; for (const c of v.trim()) { if (c === '(') d++; else if (c === ')') d--; o += c === ' ' && !d ? ',' : c; } return o.replace(/,+/g, ','); };
    const decl = (text) => { // the declarations of one rule -> one transform, or ''
      if (!OWN.test(text)) return '';
      const p = {}; let bang = '';
      for (const m of text.matchAll(/(?:^|;)\s*(translate|rotate|scale|transform)\s*:\s*([^;]+)/g)) { p[m[1]] = m[2].replace(/\s*!important/, () => { bang = '!important'; return ''; }).trim(); }
      const out = ['translate', 'rotate', 'scale'].filter((k) => p[k] && p[k] !== 'none').map((k) => `${k}(${k === 'rotate' ? p[k] : two(p[k])})`);
      if (p.transform && p.transform !== 'none') out.push(p.transform);
      return `transform:${out.join(' ') || 'none'}${bang}`;
    };
    // an outline drawn behind the letters (paint-order on text, Chromium 123): here it would cover them, so it becomes a ring of shadows
    const ring = (text) => {
      const m = /-webkit-text-stroke\s*:\s*([\d.]+)(\w+)\s+([^;!]+)/.exec(text); if (!m || !/paint-order\s*:\s*stroke/.test(text)) return '';
      const s = []; for (let a = 0; a < 16; a++) s.push(`${(Math.cos(a * Math.PI / 8) * m[1] / 2).toFixed(3)}${m[2]} ${(Math.sin(a * Math.PI / 8) * m[1] / 2).toFixed(3)}${m[2]} 0 ${m[3].trim()}`);
      const own = /(?:^|;)\s*text-shadow\s*:\s*([^;!]+)/.exec(text); if (own && own[1].trim() !== 'none') s.push(own[1]);
      return `-webkit-text-stroke:0;text-shadow:${s.join(',')}`;
    };
    const walk = (css, frames) => { // rule by rule; @media and the like are kept around what is inside them
      let out = '', i = 0;
      while (i < css.length) {
        const open = css.indexOf('{', i); if (open < 0) break;
        const head = css.slice(i, open).replace(/^[\s\S]*;/, '').trim(); let d = 1, j = open + 1;
        while (j < css.length && d) { const c = css[j++]; if (c === '{') d++; else if (c === '}') d--; }
        const inner = css.slice(open + 1, j - 1); i = j;
        if (/^@(-webkit-)?keyframes/.test(head)) { if (/(translate|rotate|scale)\s*:/.test(inner)) out += `${head}{${walk(inner, true)}}`; }
        else if (/^@(media|supports|layer)/.test(head)) { const x = walk(inner, false); if (x) out += `${head}{${x}}`; }
        else if (head[0] !== '@') { const t = [decl(inner), frames ? '' : ring(inner)].filter(Boolean).join(';'); if (frames) out += `${head}{${inner};${t}}`; else if (t) out += `${head}{${t}}`; }
      }
      return out;
    };
    w.document.querySelectorAll('link[rel=stylesheet],style').forEach(async (e) => {
      if (e.__slopBoy || new URL(e.href || w.location.href).hostname !== w.location.hostname) return; e.__slopBoy = 1;
      try {
        const css = (e.href ? await (await w.fetch(e.href)).text() : e.textContent).replace(/\/\*[\s\S]*?\*\//g, ''), add = walk(css, false);
        if (add) { const st = w.document.createElement('style'); st.__slopBoy = 1; st.textContent = add; e.after(st); }
      } catch { /* the game stays as it is */ }
    });
  }

  function look() {
    const w = reach();
    if (!w) { if (wasIn && frame) { wasIn = false; current = null; } return; }
    let marked = null; try { marked = w.__slopBoy; } catch { return; }
    if (marked) return;
    const st = {}; wasIn = true;
    const href = w.location.href;
    if (/^chrome-error:/.test(href)) { w.__slopBoy = st; current = st; on.failed && on.failed(); return; }
    try { w.__slopBoy = st; current = st; keys(w, st); sound(w, st); mouse(w, st); room(w); on.page && on.page(href); } catch (e) { console.warn('[slop_gameboy]', e.message); }
  }

  return {
    // asks the game's own page something: `code` runs there and gives text back. '' = no answer
    ask(code) { const w = reach(); try { return w ? String(w.eval(code) || '') : ''; } catch { return ''; } },
    href() { const w = reach(); try { return w ? w.location.href : ''; } catch { return ''; } },
    // before the game's own scripts run: the frame is watched closely until it has loaded, then now and then (a game may reload itself)
    watch(f, handlers) {
      this.stop(); frame = f; on = handlers; wasIn = false; current = null;
      const t0 = Date.now();
      const tick = () => { look(); if (current && current.applyMedia) current.applyMedia(); timer = setTimeout(tick, Date.now() - t0 < 12000 ? 8 : 250); };
      tick();
    },
    stop() { clearTimeout(timer); frame = null; current = null; on = {}; },
    get inside() { return !!current; },
    locked() { return !!(current && current.locked && current.locked()); },
    unlock() { return !!(current && current.unlock && current.unlock()); },
    styles() { try { oldCss(frame.contentWindow); } catch { /* not reachable */ } },
    setVolume(v) { volume = v; if (!current) return; (current.gains || []).forEach((g) => { g.gain.value = v; }); current.applyMedia && current.applyMedia(); },
  };
})();
