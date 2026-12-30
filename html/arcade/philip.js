/* PHILIP RUNS: the owner's own endless runner (philip_runs_v21.html), brought over from the arcade cabinet of Street Rivals (philip_runs.gd,
   philip_screen.gd) with the same rules, numbers and pictures. A 220 pixel strip, the feet at 204, one tick = 1/60 s. */
(() => {
  const A = Arcade, { rect, img, sound, fx, star } = A, W = 640, OY = 190, PW = 80, PH = 85, GT = 119, FEET = 204, MS = 1000 / 60, JUMP = 'jump', DUCK = 'duck', PIT = Math.PI * 2;
  const pic = {}; for (const k of ['philip', 'drakes', 'vini', 'fatman', 'boar', 'cactus_small', 'cactus_large', 'tumbleweed', 'sky', 'mesas', 'town']) pic[k] = img(k);
  const TYPES = [
    { kind: 'cactus_small', w: 17, h: 35, y: 155, many: 3, gap: 120, boxes: [[0, 7, 5, 27], [4, 0, 6, 34], [10, 4, 7, 14]] },
    { kind: 'cactus_large', w: 25, h: 50, y: 140, many: 6, gap: 120, boxes: [[0, 12, 7, 38], [8, 0, 7, 49], [13, 10, 10, 38]] },
    { kind: 'fatman', w: 35, h: 65, y: 125, many: 99, gap: 300, boxes: [[7, 2, 22, 62]] },
    { kind: 'boar', w: 58, h: 40, y: 162, many: 99, gap: 250, boxes: [[4, 4, 50, 30], [8, 28, 40, 10]] }];
  const BODY = [[26, 6, 28, 40], [29, 46, 22, 10]], LOW = [[20, 33, 42, 26], [26, 59, 30, 8]], TUM = 46, TUMY = 210;
  const hit = (a, b) => a[0] < b[0] + b[2] && a[0] + a[2] > b[0] && a[1] < b[1] + b[3] && a[1] + a[3] > b[1], any = (a, b) => a.some((x) => b.some((y) => hit(x, y)));
  const R = Math.random, int = (a, b) => a + Math.floor(R() * (b - a + 1)), mod = (a, b) => ((a % b) + b) % b;
  const stars = Array.from({ length: 70 }, () => [R() * W, R() * 230, R() < .8 ? 1 : 2, R() * PIT, 1 + R() * 2]), clouds = Array.from({ length: 7 }, () => [R() * W * 1.6, 150 + R() * 112, 60 + R() * 50]);

  function make(demo) {
    const s = { tick: 0, speed: 5.12, max: 12, dist: 0, pdist: 0, bonus: 0, mile: 0, steps: 0, x: 64, y: GT, py: GT, vy: 0, jumping: false, ducking: false, reached: false, drop: false, jumps: 0, lastJump: -100, duckHeld: false, who: 0, flip: -100, crash: -1, obs: [], tum: [], tumT: 0, tumNext: 4000, vini: null, viniIn: 5000 + R() * 7000, hats: [], hatT: -600, id: 0, dead: false, flashUntil: 0 };
    const quiet = demo, snd = (...a) => { if (!quiet) sound(...a); }, points = () => Math.floor(s.dist * .025 + .5), least = (w, b = 120) => Math.round(w * s.speed + b * .6);
    const endJump = () => { if (s.reached && s.vy < -5) s.vy = -5; };
    function press(k) {
      if (s.dead) return;
      if (k === JUMP) {
        if (!s.jumping) { s.jumping = true; s.ducking = false; s.vy = -20; s.reached = s.drop = false; s.jumps = 1; s.lastJump = s.tick; snd('jump', .5); }
        else if (s.jumps < 2 && s.tick - s.lastJump > 7) { s.jumps = 2; s.lastJump = s.tick; s.vy = -17; s.reached = s.drop = false; s.flip = s.tick; snd('jump', .5, 1.25); fx.burst(s.x + 40, s.y + 80 + OY, '#f4efe0', 6, 1.5); }
      } else { s.duckHeld = true; if (s.jumping) { s.drop = true; s.vy = 1; } else s.ducking = true; }
    }
    function release(k) { if (s.dead) return; if (k === JUMP) endJump(); else { s.duckHeld = s.drop = s.ducking = false; } }
    const room = (w) => { const l = s.obs[s.obs.length - 1]; return !l || l.x + l.w + least(w) < W; };
    function add() {
      const ty = TYPES[int(0, 3)]; let n = int(1, 3); if (n > 1 && ty.many > s.speed) n = 1; const w = ty.w * n, l = Math.round(w * s.speed + ty.gap * .6);
      s.obs.push({ ty, x: W, y: ty.y, w, h: ty.h, n, gap: int(l, Math.round(l * 1.5)), next: false, flip: ty.kind === 'boar' && R() < .4, id: ++s.id });
    }
    function boxes(o) { const b = o.ty.boxes.map((x) => [...x]); if (o.n > 1 && b.length === 3) { b[1][2] = o.w - b[0][2] - b[2][2]; b[2][0] = o.w - b[2][2]; } return b.map(([x, y, w, h]) => [o.x + (o.flip ? o.w - x - w : x), o.y + y, w, h]); }
    function die() { s.dead = true; s.crash = s.tick; s.jumping = false; fx.shake(1); fx.flash(1); for (let i = 0; i < 2; i++) fx.crumbs(s.x + 34, s.y + 30 + OY, 24, 20, i ? '#cc1f2a' : '#ff4848', 8); fx.burst(s.x + 46, s.y + 20 + OY, '#ffd166', 8, 2); snd('hit', .7); }

    function tick() {
      s.py = s.y; s.pdist = s.dist; s.tick++; if (s.dead) return; if (demo) think();
      if (s.jumping) {
        s.y += Math.floor(s.vy * (s.drop ? 3 : 1) + .5); s.vy += .6; if (s.y < GT - 55 || s.drop) s.reached = true; if (s.y < 55 || s.drop) endJump();
        if (s.y > GT) { s.y = GT; s.vy = 0; s.jumping = s.drop = false; s.jumps = 0; if (s.duckHeld) s.ducking = true; snd('land', .35); fx.dust(s.x + 40, FEET + OY); }
      }
      const go = s.tick > 180;
      for (const o of s.obs) o.x -= s.speed; while (s.obs.length && s.obs[0].x + s.obs[0].w < 0) s.obs.shift();
      if (go && !s.vini && !s.tum.some((t) => t.x + TUM * .5 + least(TUM) > W)) { const l = s.obs[s.obs.length - 1]; if (!l) add(); else if (!l.next && l.x + l.w + l.gap < W) { l.next = true; add(); } }
      // tumbleweeds: rolling low (jump) or bouncing high (duck)
      const ms = s.tick * MS;
      for (const t of s.tum) { t.x -= s.speed * 1.05; t.r += t.high ? .06 : .12; t.y = t.high ? TUMY - 76 - Math.abs(Math.sin(ms / 350 + t.p)) * 12 : TUMY - TUM / 2 - Math.abs(Math.sin(ms / 200 + t.p)) * 8; }
      while (s.tum.length && s.tum[0].x < -TUM) s.tum.shift();
      if (go) { s.tumT += MS; if (!s.tum.length && s.tumT >= s.tumNext && !s.vini && room(TUM)) { s.tumT = 0; s.tumNext = 5000 + R() * 7000; const high = R() < .5; s.tum.push({ x: W + TUM, y: high ? TUMY - 76 : TUMY - TUM / 2, r: 0, p: R() * PIT, high, id: ++s.id }); } }
      // Vinny: three beeps, he runs in, stops short, then sprints with his knife out
      const v = s.vini, gone = () => { s.vini = null; s.viniIn = 8000 + R() * 7000; };
      if (v) {
        if (v.dead) { v.vy += .55; v.y += v.vy; v.x -= s.speed * .5; v.spin += .25; v.fade -= .02; if (v.fade <= 0) gone(); }
        else {
          v.x += v.vx; v.f += MS; const d = v.x - (s.x + PW);
          if (v.phase === 'run') { v.vx = -(s.speed * 1.15 + 1); if (d < 210) { v.phase = 'crouch'; v.c = 0; } } else if (v.phase === 'crouch') { v.c += MS; v.vx = -s.speed * .5; if (v.c >= 300) { v.phase = 'dash'; v.vx = -(s.speed * 1.5 + 2.5); snd('woosh', .6); } }
          if (v.x + 80 < 0) gone();
        }
      } else if (go) {
        const b = s.viniIn; s.viniIn -= MS; for (const at of [3000, 2000, 1000]) if (b > at && s.viniIn <= at) snd('warning', .4);
        if (s.viniIn <= 0 && !s.tum.length && room(240)) s.vini = { x: W + 80, y: 125, vx: -(s.speed * 1.15 + 1), vy: 0, phase: 'run', f: 0, c: 0, dead: false, fade: 1, spin: 0, id: ++s.id };
      }
      // the sheriff's hat swaps Philip and Drakes
      for (const p of s.hats) { p.x -= (s.speed + 1.5) * .48; p.bob = Math.sin((s.tick - p.born) * MS / 280) * 5; } while (s.hats.length && s.hats[0].x < -40) s.hats.shift();
      if (go && !s.hats.length && ++s.hatT >= 0) { s.hatT = -(600 + int(0, 300)); s.hats.push({ x: W + 36, y: 54, bob: 0, born: s.tick }); }
      collide(); if (s.dead) return;
      s.dist += s.speed; if (s.speed < s.max) s.speed = Math.min(s.max, s.speed + .001);
      const p = points(); if (Math.floor(p / 100) > s.mile) { s.mile = Math.floor(p / 100); s.flashUntil = s.tick + 105; snd('milestone', .5); }
      if (Math.floor(p / 500) > s.steps) { s.steps = Math.floor(p / 500); s.max = Math.min(22, s.max + .6); fx.pop('SPEED UP!', 320, 120, '#4fc3ff', 3); }
    }
    function collide() {
      const me = (s.ducking && !s.jumping ? LOW : BODY).map(([x, y, w, h]) => [s.x + x, s.y + y, w, h]);
      for (const o of s.obs) if (o.x <= s.x + PW && o.x + o.w >= s.x && any(me, boxes(o))) return die();
      for (const t of s.tum) { const r = TUM * .35; if (any(me, [[t.x - r, t.y - r, r * 2, r * 2]])) return die(); }
      const v = s.vini;
      if (v && !v.dead) {
        const b = [v.x + 14, v.y + 10, 52, 75];
        if (s.jumping && s.vy > 0 && hit([s.x + 26, s.y + 70, 30, 14], [b[0], b[1] - 4, b[2], 24])) { v.dead = true; v.vy = -6; s.vy = -9; s.reached = false; s.bonus += 50; fx.shake(.35); fx.burst(v.x + 40, v.y + 10 + OY, '#f4efe0', 10, 2.5); fx.pop('STOMP! +50', v.x + 40, v.y + OY, '#ff5d73'); snd('stomp', .7); }
        else if (any(me, [b])) return die();
      }
      s.hats = s.hats.filter((p) => { if (!hit([s.x + 8, s.y, PW - 16, PH], [p.x, p.y + p.bob, 36, 36])) return true; s.bonus += 25; s.who ^= 1; const x = p.x + 18, y = p.y + OY; fx.burst(x, y + 12, '#ffb347', 16, 3); fx.pop('+25', x, y, '#ffd166'); fx.pop(s.who ? 'DRAKES!' : 'PHILIP!', x, y - 22, '#3de8a0'); fx.flash(.35, '#ffb347'); snd('powerup', .6); return false; });
    }
    // the demo behind the title plays by itself
    const bot = { target: -1, slack: 0, duck: false, at: -100, down: false };
    function think() {
      if (bot.down && s.tick - bot.at > 8) { bot.down = false; release(JUMP); }
      const front = s.x + PW - 14; let near = 1e9, th = null; const see = (x, w, high, id, close, back) => { const gap = x - front; if (back < s.x + 20 || gap >= near) return; near = gap; th = { high, gap, w, id, close }; };
      for (const o of s.obs) see(o.x, o.w, false, o.id, s.speed, o.x + o.w); for (const t of s.tum) see(t.x - TUM * .35, TUM * .7, t.high, t.id, s.speed * 1.05, t.x + TUM * .35);
      if (s.vini && !s.vini.dead) see(s.vini.x + 14, 52, false, s.vini.id, -s.vini.vx, s.vini.x + 66);
      if (bot.duck && (!th || !th.high || th.gap > th.close * 16)) { bot.duck = false; release(DUCK); } if (!th) return;
      if (th.id !== bot.target) { bot.target = th.id; bot.slack = R() < .04 ? (R() < .5 ? 1 : -1) * 8 : 0; }
      if (th.high) { if (!bot.duck && !s.jumping && th.gap < th.close * 10) { bot.duck = true; press(DUCK); } }
      else if (!s.jumping && th.gap < th.close * (12 + bot.slack) - 40 - th.w / 2 && th.gap > -60) { if (bot.duck) { bot.duck = false; release(DUCK); } press(JUMP); bot.at = s.tick; bot.down = true; }
    }

    function draw(al, t) {
      const g = A.g, d = s.dead ? s.dist : s.pdist + (s.dist - s.pdist) * al, back = s.dead ? 0 : s.speed * (1 - al), feet = FEET + OY;
      g.drawImage(pic.sky, 0, 0, W, 380);
      for (const [x, y, z, p, r] of stars) { g.globalAlpha = .55 + .45 * Math.sin(t * r + p); rect(Math.round(mod(x - d * .01, W)), Math.round(y), z, z, '#fffff2'); } g.globalAlpha = 1;
      for (const [x, y, w] of clouds) { const cx = Math.round(mod(x - d * .12, W + 200) - 100); rect(cx, y + 6, w, 8, '#2a2148'); rect(cx + w * .15, y, w * .45, 8, '#2a2148'); rect(cx + w * .5, y + 2, w * .35, 6, '#2a2148'); rect(cx + w * .15, y, w * .45, 2, '#3a2d5e'); }
      let o = Math.round(-mod(d * .08, 1280)); g.drawImage(pic.mesas, o, OY + 70); g.drawImage(pic.mesas, o + 1280, OY + 70);
      o = Math.round(-mod(d * .22, 1280)); for (const x of [o, o + 1280]) { g.drawImage(pic.town, x, OY + 94); A.type('GRAPESEED', x + 533, OY + 130, 1, 'rgba(255,209,102,.8)'); if (t % 1.6 < .8) rect(x + 558, OY + 116, 3, 3, '#ff5d73'); }
      // the road
      const top = 380; rect(0, top, W, 100, '#0c0f19'); rect(0, top + 2, W, 16, '#1a2030'); rect(0, top, W, 2, '#2a3348'); rect(0, top, W, 1, '#4a5d78'); ['#161c2b', '#121725', '#0f131f'].forEach((c, i) => rect(0, top + 18 + i * 29, W, 29, c));
      for (let i = 0; i < 12; i++) rect(Math.round(mod(i * 64 - d, W + 64) - 32), top + 9, 22, 2, '#3a4a60');
      for (let i = 0; i < 18; i++) { const x = Math.round(mod(i * 41 + i * i * 7 - d * 1.35, W + 40) - 20), y = top + 30 + (i * 37) % 80, z = 2 + i % 3; rect(x, y, z + 2, z, '#232b3f'); rect(x, y, z + 2, 1, '#2f3a52'); }
      const shadow = (x, w, k) => { g.globalAlpha = .35 * k; rect(x - w / 2, feet - 2, w, 3, '#000'); g.globalAlpha = .2 * k; rect(x - w * .35, feet - 3, w * .7, 5, '#000'); g.globalAlpha = 1; };
      const turned = (x, y, a, sx, sy, f) => { g.save(); g.translate(x, y); g.rotate(a); g.scale(sx, sy); f(); g.restore(); };
      for (const p of s.hats) hat(g, p.x + (s.speed + 1.5) * .48 * (1 - al), p.y + p.bob + OY, t);
      for (const o of s.obs) {
        const x = Math.round(o.x + back), y = o.y + OY, k = o.ty.kind, w = o.ty.w, h = o.ty.h; shadow(x + o.w / 2, o.w * .9, 1);
        if (k[0] === 'c') g.drawImage(pic[k], w * o.n * .5 * (o.n - 1), 0, w * o.n, h, x, y, w * o.n, h);
        else if (k === 'fatman') g.drawImage(pic[k], x, y - (Math.floor(t * 6) % 2 ? 0 : 1), w, h);
        else { const yy = y - (Math.floor(t * 10 + o.id) % 2 ? 0 : 2); if (o.flip) turned(x + w, yy, 0, -1, 1, () => g.drawImage(pic[k], 0, 0, w, h)); else g.drawImage(pic[k], x, yy, w, h); }
      }
      for (const w of s.tum) { const x = w.x + back * 1.05; shadow(x, 20, Math.max(.3, Math.min(1, 1 - (FEET - w.y - 23) / 120))); turned(x, w.y + OY, w.r, 1, 1, () => g.drawImage(pic.tumbleweed, -23, -23, 46, 46)); }
      const v = s.vini;
      if (v) {
        const x = v.x - (s.dead ? 0 : v.vx * (1 - al)), y = v.y + OY, f = v.dead ? 0 : v.phase === 'run' ? (Math.floor(v.f / 130) % 2 ? 3 : 1) : v.phase === 'crouch' ? 3 : Math.floor(v.f / 90) % 2 ? 1 : 2;
        if (v.dead) { g.globalAlpha = Math.max(0, v.fade); turned(x + 40, y + 42, v.spin, 1, 1, () => g.drawImage(pic.vini, 0, 0, 80, 85, -40, -42, 80, 85)); g.globalAlpha = 1; }
        else { shadow(x + 40, 46, 1); g.drawImage(pic.vini, f * 80, 0, 80, 85, x, y, 80, 85); }
      }
      runner(g, al, shadow, turned);
      // points on top
      if (demo) return; const sc = points() + s.bonus;
      if (s.tick > s.flashUntil || Math.floor(s.tick / 15) % 2) A.label(String(sc).padStart(5, '0'), 620, 18, 4, '#f4efe0', 1);
      if (!v && s.viniIn < 3000 && s.tick > 180 && Math.floor(t * 6) % 2) A.label('! VINNY', 620, 60, 3, '#ff5d73', 1);
    }
    function runner(g, al, shadow, turned) {
      const y = s.py + (s.y - s.py) * al + OY, sheet = pic[s.who ? 'drakes' : 'philip'], feet = FEET + OY; let x = s.x, f = 2, sx = 1, sy = 1, turn = 0, lift = 0;
      if (s.dead) { const q = (s.tick - s.crash) / 60; f = 4; turn = -Math.min(1, q * 3) * 1.25; lift = -Math.sin(Math.min(1, q * 2.2) * Math.PI) * 18 + Math.min(1, q * 3) * 14; x -= Math.min(1, q * 2) * 18; }
      else if (s.jumping) { f = 0; const q = (s.tick - s.flip) / 60; if (q >= 0 && q < .45) { turn = -q / .4 * PIT; sy = .7 + .3 * Math.abs(Math.cos(turn * .8)); } else if (s.vy < 0) { sx = .94; sy = 1.06; } }
      else if (s.ducking) { f = 5; sx = 1.12; sy = .72; } else { const p = Math.floor(s.tick / 5) % 2; f = 2 + p; lift = p ? 0 : -2; }
      const h = Math.max(0, Math.min(1, (feet - (y + PH)) / 140)); shadow(x + 42, 40 - 22 * h, 1 - h * .6);
      if (turn) turned(x + PW / 2, y + PH / 2 + lift, turn, sx, sy, () => g.drawImage(sheet, f * 80, 0, 80, 85, -40, -42.5, 80, 85));
      else g.drawImage(sheet, f * 80, 0, 80, 85, x + PW / 2 - PW * sx / 2, y + PH - PH * sy + lift, PW * sx, PH * sy);
    }
    return { tick, draw, s, get score() { return points() + s.bonus; }, get over() { return s.dead; }, get music() { return s.speed >= 9 || s.vini || s.viniIn < 3000 ? 'danger' : 'run'; },
      press(k) { if (k === 'a' || k === 'up') press(JUMP); else if (k === 'down') press(DUCK); }, release(k) { if (k === 'a' || k === 'up') release(JUMP); else if (k === 'down') release(DUCK); } };
  }
  function hat(g, x, y, t) { // the flaming sheriff's hat
    const tri = (a, b, c, d, e, f, col) => { g.fillStyle = col; g.beginPath(); g.moveTo(a, b); g.lineTo(c, d); g.lineTo(e, f); g.fill(); }, b = y + 11.5;
    for (let i = 0; i < 3; i++) { const fx2 = x + 18 + (i - 1) * 8, h = 10 * (i === 1 ? 1.3 : 1) * (.8 + .2 * Math.sin(t * 5 + i)); tri(fx2 - 4, b, fx2, b - h, fx2 + 4, b, '#ff6600'); tri(fx2 - 2, b, fx2, b - h * .7, fx2 + 2, b, '#ffdb00'); }
    rect(x + 8, b, 20, 15, '#6b3410'); rect(x + 8, y + 21.6, 20, 3, '#ffd700'); g.fillStyle = '#8b4513'; g.beginPath(); g.ellipse(x + 18, y + 26.6, 18, 4.3, 0, 0, PIT); g.fill(); star(x + 18, y + 16, 5, 2.5, '#ffd700');
    for (let i = 0; i < 3; i++) { const a = t * 2.85 + i * PIT / 3; rect(x + 17 + Math.cos(a) * 27, y + 17 + Math.sin(a) * 27, 2, 2, '#ffdd00'); }
  }
  A.add('philip', { name: ['Philip Runs', 'פיליפ רץ'], line: ['Jump the cacti, duck the tumbleweeds, land on Vinny.', 'קופצים מעל קקטוסים, מתכופפים מתחת לשיחים, ונוחתים על ויני'], music: 'run', par: 1500, keys: [['SPACE', 'jump'], ['SPACE SPACE', 'twice'], ['↓', 'duck']], make });
})();
