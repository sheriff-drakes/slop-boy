/* JAILBREAK: a police stick, a ball and the wall of the county jail. Behind some of the bricks sits a prisoner. */
(() => {
  const A = Arcade, { rect, sound, blip, fx, held } = A, W = 640, BW = 48, BH = 22, X0 = 32, Y0 = 70, COLS = 12, PY = 440, R = Math.random;
  // # brick, S stone (two hits), P a cell with a prisoner, . nothing
  const MAPS = [
    ['############', '##P######P##', '############', '####P##P####', '############'],
    ['SSSSSSSSSSSS', '#P##.##.##P#', '####.##.####', '#P##.##.##P#', '############'],
    ['S#S#S##S#S#S', '##P######P##', 'S#S#SPPS#S#S', '############', '..########..', '...P####P...'],
    ['#..#..#..#..', '##.##.##.##.', '#P##P##P##P#', 'SSSSSSSSSSSS', '############', '#.#.#.#.#.#.']];
  const RED = [['#a8432f', '#c9634a', '#6e2415'], ['#9c3b2a', '#bd5942', '#651f12'], ['#b14d35', '#d27054', '#742918']];
  const GIFT = { wide: ['W', '#4fc3ff'], many: ['3', '#d8f244'], slow: ['S', '#c792ff'], life: ['+', '#ff5d73'] };
  function make(demo) {
    let bricks = [], balls = [], gifts = [], runners = [], level = 0, score = 0, lives = 3, over = false, x = 320, w = 92, wideT = 0, slowT = 0, stuck = true, pause = 0, ticks = 0, combo = 0, hitT = 0, aim = null; const snd = (...a) => { if (!demo) sound(...a); };
    const speed = () => Math.min(9.5, 4.6 + level * .5 + ticks / 3600 * .6) * (slowT > 0 ? .68 : 1);
    function build() { bricks = []; MAPS[level % MAPS.length].forEach((r, j) => [...r].forEach((c, i) => { if (c !== '.') bricks.push({ i, j, x: X0 + i * BW, y: Y0 + j * BH, k: c, hp: c === 'S' ? 2 : 1, col: RED[(i * 7 + j * 5) % 3], hit: 0 }); })); balls = [{ x, y: PY - 9, vx: 0, vy: 0 }]; stuck = true; gifts = []; }
    build();
    const launch = () => { if (!stuck || pause) return; stuck = false; const a = -Math.PI / 2 + (R() - .5) * .7, s = speed(); balls[0].vx = Math.cos(a) * s; balls[0].vy = Math.sin(a) * s; if (!demo) blip(300, .12, 700); };
    function smash(b) {
      b.hit = 6; if (--b.hp > 0) { if (!demo) blip(180, .06, 140); fx.crumbs(b.x, b.y, BW, BH, '#9aa3b2', 4); return; }
      b.gone = true; combo++; const p = (b.k === 'P' ? 50 : b.k === 'S' ? 20 : 10) + Math.min(20, combo - 1); score += p; const cx = b.x + BW / 2, cy = b.y + BH / 2;
      fx.crumbs(b.x, b.y, BW, BH, b.k === 'S' ? '#8b94a5' : b.col[0], 9); if (!demo) blip(380 + Math.min(12, combo) * 45, .08, 520 + Math.min(12, combo) * 45, 'square', .045);
      if (b.k === 'P') { runners.push({ x: cx, y: cy, vx: R() < .5 ? -2.6 : 2.6, vy: -2, f: 0 }); fx.pop('FREE! +' + p, cx, cy, '#ffb347'); snd('stomp', .6); fx.shake(.2); } else if (combo > 4) fx.pop('+' + p, cx, cy, '#ffd166');
      if (b.k !== 'P' && R() < .11) { const q = R(), t = q < .36 ? 'wide' : q < .7 ? 'many' : q < .93 ? 'slow' : 'life'; gifts.push({ x: cx, y: cy, t }); }
    }
    function tick() {
      if (over) return; if (hitT) hitT--; for (const b of bricks) if (b.hit) b.hit--;
      for (const r of runners) { r.vy += .25; r.x += r.vx; r.y += r.vy; r.f++; if (r.y > PY + 2 && Math.abs(r.x - 320) < 700) { r.y = PY + 2; r.vy = 0; } } runners = runners.filter((r) => r.x > -30 && r.x < W + 30);
      if (pause) { if (!--pause) { level++; build(); fx.pop('WALL ' + (level + 1), 320, 260, '#d8f244', 4); } return; }
      ticks++; if (wideT > 0) wideT--; if (slowT > 0) slowT--; const full = wideT > 0 ? 138 : Math.max(70, 92 - level * 4); w += (full - w) * .15;
      if (demo) { const b = balls.reduce((a, c) => (c.vy > 0 && c.y > a.y ? c : a), balls[0]); x += Math.max(-9, Math.min(9, b.x + Math.sin(ticks / 40) * 26 - x)); if (stuck && ticks % 50 === 49) launch(); }
      else { const d = (held.has('right') ? 1 : 0) - (held.has('left') ? 1 : 0); if (d) { aim = null; x += d * 8.2; } else if (aim !== null) x += (aim - x) * .5; }
      x = Math.max(w / 2 + 14, Math.min(W - w / 2 - 14, x)); if (stuck) { balls[0].x = x; balls[0].y = PY - 9; return; }
      for (const b of balls) {
        const s = speed(), m = Math.hypot(b.vx, b.vy) || 1; b.vx = b.vx / m * s; b.vy = b.vy / m * s; if (Math.abs(b.vy) < s * .22) b.vy = (b.vy < 0 ? -1 : 1) * s * .22;
        for (let q = 0; q < 2; q++) { // two half steps, one direction at a time: it never goes through a brick
          b.x += b.vx / 2; if (b.x < 20 || b.x > W - 20) { b.vx = Math.abs(b.vx) * (b.x < 20 ? 1 : -1); b.x = Math.max(20, Math.min(W - 20, b.x)); if (!demo) blip(240, .03); } let h = touch(b); if (h) { b.x -= b.vx / 2; b.vx = -b.vx; smash(h); }
          b.y += b.vy / 2; if (b.y < 42) { b.y = 42; b.vy = Math.abs(b.vy); if (!demo) blip(240, .03); } h = touch(b); if (h) { b.y -= b.vy / 2; b.vy = -b.vy; smash(h); }
          bricks = bricks.filter((z) => !z.gone);
        }
        if (b.vy > 0 && b.y > PY - 9 && b.y < PY + 10 && Math.abs(b.x - x) < w / 2 + 7) { const a = -Math.PI / 2 + Math.max(-1, Math.min(1, (b.x - x) / (w / 2))) * 1.05; b.vx = Math.cos(a) * s; b.vy = Math.sin(a) * s; b.y = PY - 9; combo = 0; hitT = 6; if (!demo) blip(300, .05, 380); }
      }
      balls = balls.filter((b) => b.y < 500);
      for (const p of gifts) { p.y += 2.4; if (p.y > PY - 12 && p.y < PY + 14 && Math.abs(p.x - x) < w / 2 + 12) { p.y = 999; score += 10; snd('powerup', .5); fx.burst(p.x, PY - 6, GIFT[p.t][1], 10, 3); fx.pop({ wide: 'LONG STICK', many: '3 BALLS', slow: 'SLOW', life: 'EXTRA LIFE' }[p.t], p.x, PY - 30, GIFT[p.t][1]); if (p.t === 'wide') wideT = 900; else if (p.t === 'slow') slowT = 600; else if (p.t === 'life') lives = Math.min(5, lives + 1); else for (const b of balls.slice(0, 3)) for (const a of [-.4, .4]) balls.push({ x: b.x, y: b.y, vx: b.vx * Math.cos(a) - b.vy * Math.sin(a), vy: b.vx * Math.sin(a) + b.vy * Math.cos(a) }); } } gifts = gifts.filter((p) => p.y < 500);
      if (!bricks.length) { score += 100; pause = 110; balls = []; gifts = []; snd('highscore', .5); fx.pop('WALL DOWN! +100', 320, 200, '#d8f244', 4); fx.burst(320, 200, '#ffd166', 20, 4, 200); return; }
      if (!balls.length) { lives--; combo = 0; fx.shake(.6); fx.flash(.5, '#ff5d73'); if (lives <= 0) { over = true; snd('hit', .6); } else { snd('hit', .4); balls = [{ x, y: PY - 9, vx: 0, vy: 0 }]; stuck = true; wideT = slowT = 0; } }
    }
    const touch = (b) => bricks.find((z) => !z.gone && b.x + 6 > z.x && b.x - 6 < z.x + BW && b.y + 6 > z.y && b.y - 6 < z.y + BH);
    function draw(al, time) {
      const g = A.g; rect(0, 0, W, 480, '#10131f'); // the yard at night: a searchlight, the wall on both sides
      const a = Math.sin(time * .5) * .55; for (const [px, q] of [[60, 1], [580, -1]]) { g.save(); g.translate(px, 470); g.rotate(a * q + .25 * q); const l = g.createLinearGradient(0, 0, 0, -460); l.addColorStop(0, 'rgba(255,240,180,.16)'); l.addColorStop(1, 'rgba(255,240,180,0)'); g.fillStyle = l; g.beginPath(); g.moveTo(-6, 0); g.lineTo(-70, -460); g.lineTo(70, -460); g.lineTo(6, 0); g.fill(); g.restore(); }
      rect(0, 456, W, 24, '#1c2233'); rect(0, 456, W, 2, '#39445e'); rect(0, 32, W, 4, '#4a566f'); for (let i = 0; i < 16; i++) { g.strokeStyle = '#75829c'; g.lineWidth = 1.5; g.beginPath(); g.ellipse(i * 42 + 6, 30, 16, 7, 0, 0, 7); g.stroke(); } rect(0, 36, 14, 420, '#2c3448'); rect(W - 14, 36, 14, 420, '#2c3448'); rect(12, 36, 2, 420, '#4a566f'); rect(W - 14, 36, 2, 420, '#4a566f');
      for (const b of bricks) brick(b, time);
      for (const r of runners) prisoner(Math.round(r.x), Math.round(r.y) + 12, Math.floor(r.f / 5) % 2, r.vx < 0);
      for (const p of gifts) { const [ch, c] = GIFT[p.t]; rect(p.x - 12, p.y - 9, 24, 18, '#0b0710'); rect(p.x - 10, p.y - 7, 20, 14, c); A.type(ch, p.x + 1, p.y - 7, 2, '#120b1a', .5); }
      const l = Math.round(x - w / 2), y = PY - (hitT ? -2 : 0); rect(l + 3, y + 12, w - 6, 3, 'rgba(0,0,0,.4)'); rect(l, y - 1, w, 12, '#05070c'); rect(l + 2, y + 1, w - 4, 8, '#2b3040'); rect(l + 2, y + 1, w - 4, 2, '#6d7690'); rect(l + w * .24, y + 1, 4, 8, '#ffd23f'); rect(l + w * .76 - 4, y + 1, 4, 8, '#ffd23f');
      for (const b of balls) { g.fillStyle = '#05070c'; g.beginPath(); g.arc(b.x, b.y, 8, 0, 7); g.fill(); g.fillStyle = slowT > 0 ? '#c792ff' : '#f4efe0'; g.beginPath(); g.arc(b.x, b.y, 6, 0, 7); g.fill(); rect(b.x - 3, b.y - 4, 3, 2, '#fff'); }
      A.label(score, 20, 7, 3, '#ffd23f'); A.label('WALL ' + (level + 1), 320, 9, 2, '#aeb8cf', .5); for (let i = 0; i < lives; i++) A.star(W - 26 - i * 24, 17, 10, 4.5, '#ffd23f');
      if (stuck && !demo && !over && Math.floor(time * 3) % 3) A.label('PRESS SPACE', 320, 320, 3, '#f4efe0', .5);
    }
    return { tick, draw, get score() { return score; }, get over() { return over; }, get music() { return lives === 1 ? 'danger' : 'run'; }, press(k) { if (k === 'a' || k === 'up') launch(); }, mouse(v) { aim = v; }, dbg: { clear() { bricks = bricks.slice(0, 0); }, get balls() { return balls; }, get bricks() { return bricks; }, gift(t) { gifts.push({ x, y: PY - 40, t }); }, launch, to(v) { x = v; aim = v; } } };
  }
  function brick(b) {
    const { x, y } = b, [m, l, d] = b.k === 'S' ? ['#7c8698', '#a9b2c3', '#4c5465'] : b.col; rect(x, y, BW, BH, '#090b12');
    if (b.k === 'P') { rect(x + 1, y + 1, BW - 2, BH - 2, '#3a4256'); rect(x + 3, y + 3, BW - 6, BH - 6, '#0c0e16'); const e = x + BW / 2; rect(e - 7, y + 6, 14, BH - 9, '#f08a24'); rect(e - 5, y + 4, 10, 10, '#d9a27c'); rect(e - 5, y + 4, 10, 3, '#3c2415'); rect(e - 3, y + 8, 2, 2, '#1b0f0a'); rect(e + 1, y + 8, 2, 2, '#1b0f0a'); for (let i = 0; i < 6; i++) { rect(x + 6 + i * 7, y + 3, 2, BH - 6, '#8d98ae'); } }
    else { rect(x + 1, y + 1, BW - 2, BH - 2, m); rect(x + 1, y + 1, BW - 2, 2, l); rect(x + 1, y + BH - 4, BW - 2, 3, d); if (b.k === '#') { const s = b.j % 2 ? 12 : 26; rect(x + s, y + 1, 2, 10, d); rect(x + 1, y + 10, BW - 2, 2, d); rect(x + (s + 14) % 40, y + 12, 2, 8, d); } else if (b.hp < 2) { rect(x + 14, y + 3, 3, 7, '#22262f'); rect(x + 17, y + 9, 8, 3, '#22262f'); rect(x + 25, y + 11, 3, 8, '#22262f'); } else for (const [a, c] of [[4, 4], [BW - 7, 4], [4, BH - 8], [BW - 7, BH - 8]]) rect(x + a, y + c, 3, 3, d); }
    if (b.hit) { A.g.globalAlpha = b.hit / 8; rect(x + 1, y + 1, BW - 2, BH - 2, '#fff'); A.g.globalAlpha = 1; }
  }
  function prisoner(x, y, f, left) { const s = left ? -1 : 1, r = (a, b, w, h, c) => rect(s > 0 ? x + a : x - a - w, y + b, w, h, c); r(-5, -30, 10, 9, '#d9a27c'); r(-5, -31, 10, 4, '#3c2415'); r(2, -26, 2, 2, '#1b0f0a'); r(-6, -21, 12, 12, '#f08a24'); r(-6, -17, 12, 2, '#c4650f'); r(f ? 5 : -9, -20, 4, 7, '#f08a24'); r(f ? -7 : -3, -9, 5, 7, '#c4650f'); r(f ? 3 : -1, -9, 5, f ? 5 : 7, '#f08a24'); r(f ? -9 : -2, -3, 7, 3, '#1b0f0a'); }
  A.add('jail', { name: ['Jailbreak', 'בריחה מהכלא'], line: ['Bring the wall down and let the prisoners run.', 'שוברים את הקיר ומשחררים את האסירים'], music: 'run', par: 2500, keys: [['← →', 'move'], ['SPACE', 'serve'], ['@mouse', 'move']], make });
})();
