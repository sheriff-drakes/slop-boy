/* LONG DOG: a police dachshund on the lawn. Every sausage makes him longer; the fence and his own body end the walk. */
(() => {
  const A = Arcade, { rect, sound, fx } = A, C = 20, L = 14, Z = 30, X0 = 20, Y0 = 48, R = Math.random, D = { left: [-1, 0], right: [1, 0], up: [0, -1], down: [0, 1] };
  const tufts = Array.from({ length: 46 }, () => [Math.floor(R() * C * Z), Math.floor(R() * L * Z), R()]);
  function make(demo) {
    let body = [[8, 7], [7, 7], [6, 7], [5, 7]], prev = null, dir = [1, 0], turns = [], score = 0, eaten = 0, over = false, t = 0, step = 0, food = null, bone = null, chew = 0, ticks = 0; const snd = (...a) => { if (!demo) sound(...a); };
    const every = () => Math.max(5, Math.round(11 - eaten / 7)), on = (x, y, skip = 0) => body.some(([a, b], i) => i < body.length - skip && a === x && b === y), spot = () => { for (let i = 0; i < 400; i++) { const x = Math.floor(R() * C), y = Math.floor(R() * L); if (!on(x, y) && !(food && food[0] === x && food[1] === y)) return [x, y]; } return null; };
    food = spot(); const wall = (x, y) => x < 0 || y < 0 || x >= C || y >= L;
    function think() { // the demo: towards the sausage, never into something
      const [x, y] = body[0]; let best = null, bv = 1e9; for (const d of Object.values(D)) { const a = x + d[0], b = y + d[1]; if (wall(a, b) || on(a, b, 1)) continue; let open = 0; for (const e of Object.values(D)) if (!wall(a + e[0], b + e[1]) && !on(a + e[0], b + e[1], 1)) open++; const v = Math.abs(a - food[0]) + Math.abs(b - food[1]) + (open < 1 ? 99 : open < 2 ? 4 : 0); if (v < bv) { bv = v; best = d; } } if (best) dir = best;
    }
    function tick() {
      ticks++; if (over) return; if (chew) chew--; if (bone && --bone.left <= 0) bone = null; if (++t < every()) return; t = 0;
      if (demo) think(); else if (turns.length) dir = turns.shift();
      const x = body[0][0] + dir[0], y = body[0][1] + dir[1], eat = food && x === food[0] && y === food[1];
      if (wall(x, y) || on(x, y, eat ? 0 : 1)) { over = true; fx.shake(.8); fx.flash(.6); fx.burst(X0 + body[0][0] * Z + 15, Y0 + body[0][1] * Z + 10, '#ffd166', 9, 3); snd('hit', .7); return; }
      prev = body.map((b) => [...b]); body.unshift([x, y]); step ^= 1; const px = X0 + x * Z + 15, py = Y0 + y * Z + 15;
      if (eat) { eaten++; score += 10; chew = 14; food = spot(); snd('coin', .4, 1 + Math.min(.5, eaten / 60)); fx.pop('+10', px, py - 24, '#ffd166'); fx.crumbs(px - 8, py - 8, 16, 16, '#d9654a', 6); if (eaten % 5 === 0 && !bone) { const p = spot(); if (p) bone = { p, left: 420 }; } if (every() < Math.max(5, Math.round(11 - (eaten - 1) / 7))) { fx.pop('FASTER!', 320, 200, '#4fc3ff', 3); snd('milestone', .5); } }
      else body.pop();
      if (bone && x === bone.p[0] && y === bone.p[1]) { const v = 30 + Math.ceil(bone.left / 420 * 20); score += v; bone = null; chew = 14; snd('powerup', .6); fx.pop('GOLDEN BONE! +' + v, px, py - 24, '#ffd23f'); fx.burst(px, py, '#ffd23f', 14, 3); }
    }
    function draw(al, time) {
      const g = A.g; rect(0, 0, 640, 480, '#16301f'); for (let y = 0; y < L; y++) for (let x = 0; x < C; x++) rect(X0 + x * Z, Y0 + y * Z, Z, Z, (x + y) % 2 ? '#2f7a3d' : '#2b7138');
      for (const [x, y, r] of tufts) { const c = r < .8 ? '#3d9150' : '#ffe27a'; rect(X0 + x, Y0 + y, 2, 5, c); if (r < .8) { rect(X0 + x + 3, Y0 + y + 1, 2, 4, c); rect(X0 + x - 3, Y0 + y + 2, 2, 3, c); } else rect(X0 + x - 2, Y0 + y + 1, 6, 2, '#fff6cf'); }
      // a white fence all round
      const post = (x, y) => { rect(x, y, 6, 14, '#e9e4d6'); rect(x + 4, y, 2, 14, '#b9b29d'); }; rect(8, 40, 624, 3, '#d8d2c0'); rect(8, 470, 624, 3, '#d8d2c0'); rect(12, 40, 3, 432, '#d8d2c0'); rect(625, 40, 3, 432, '#d8d2c0'); for (let x = 8; x < 632; x += 24) { post(x, 34); post(x, 465); } for (let y = 58; y < 465; y += 24) { post(10, y); post(624, y); }
      if (food) sausage(X0 + food[0] * Z + 15, Y0 + food[1] * Z + 15 + Math.round(Math.sin(time * 5) * 1.5)); if (bone && (bone.left > 120 || Math.floor(time * 8) % 2)) goldbone(X0 + bone.p[0] * Z + 15, Y0 + bone.p[1] * Z + 15);
      dog(g, over ? 1 : Math.min(1, (t + al) / every()), time);
      A.label(score, 20, 7, 3, '#ffd23f'); A.label(body.length + ' LONG', 620, 10, 2, '#cfe9c9', 1);
    }
    function dog(g, k, time) { // the head and the tail glide between the squares, so he walks and does not jump
      const at = ([x, y]) => [X0 + x * Z + 15, Y0 + y * Z + 15], pts = body.map(at), mix = (a, b, q) => [a[0] + (b[0] - a[0]) * q, a[1] + (b[1] - a[1]) * q], dead = over;
      const line = pts.slice(); if (prev && !dead) { line[0] = mix(pts[1], pts[0], k); if (prev.length === body.length) line.push(mix(at(prev[prev.length - 1]), pts[pts.length - 1], k)); }
      const path = (w, c, dy = 0) => { g.strokeStyle = c; g.lineWidth = w; g.lineCap = g.lineJoin = 'round'; g.beginPath(); line.forEach(([x, y], i) => (i ? g.lineTo(x, y + dy) : g.moveTo(x, y + dy))); g.stroke(); };
      g.globalAlpha = .28; path(20, '#000', 5); g.globalAlpha = 1;
      // legs: behind the head and before the tail
      const leg = (i, s) => { const a = line[i], b = line[i + 1]; if (!b) return; const dx = Math.sign(Math.round(a[0] - b[0])), dy = Math.sign(Math.round(a[1] - b[1])), w = dead ? 0 : (step ? 4 : -4) * s; for (const q of [-1, 1]) { const x = a[0] - dx * 7 + dy * 12 * q + dx * w * q, y = a[1] - dy * 7 + dx * 12 * q + dy * w * q; rect(Math.round(x) - 4, Math.round(y) - 4, 8, 8, '#4a2410'); rect(Math.round(x) - 3, Math.round(y) - 3, 6, 6, '#c98a4b'); } };
      leg(1, 1); leg(line.length - 2, -1);
      path(22, '#4a2410'); path(18, '#8f4f26'); path(8, '#a8622f', -2);
      const e = line[line.length - 1], f = line[line.length - 2], tx = Math.sign(Math.round(e[0] - f[0])), ty = Math.sign(Math.round(e[1] - f[1])), wag = Math.sin(time * 16) * 4; g.strokeStyle = '#4a2410'; g.lineWidth = 5; g.beginPath(); g.moveTo(e[0] + tx * 9, e[1] + ty * 9); g.lineTo(e[0] + tx * 19 + ty * wag, e[1] + ty * 19 + tx * wag); g.stroke();
      // a sheriff's vest on the first part, and the head
      const [hx, hy] = line[0], [dx, dy] = dir, n = line[1]; const vx = n[0], vy = n[1]; g.fillStyle = '#26324a'; g.beginPath(); g.arc(vx, vy, 11, 0, 7); g.fill(); A.star(vx, vy, 7, 3, '#ffd23f');
      g.save(); g.translate(hx, hy); g.rotate(Math.atan2(dy, dx)); if (dx < 0) g.scale(1, -1);
      const o = (x, y, a, b, c) => { g.fillStyle = c; g.beginPath(); g.ellipse(x, y, a, b, 0, 0, 7); g.fill(); };
      o(1, 0, 14, 12, '#4a2410'); o(12, 0, 11, 7.5, '#4a2410'); o(1, 0, 12, 10, '#8f4f26'); o(12, 0, 9, 5.5, '#c98a4b'); o(20, 0, 3.5, 3.5, '#1b0f0a');
      o(-3, -11, 9, 5, '#4a2410'); o(-3, 11, 9, 5, '#4a2410'); o(-3, -11, 7, 3.2, '#6d3a1a'); o(-3, 11, 7, 3.2, '#6d3a1a');
      for (const q of [-1, 1]) if (dead) { g.strokeStyle = '#1b0f0a'; g.lineWidth = 2; g.beginPath(); g.moveTo(3, q * 5 - 3); g.lineTo(8, q * 5 + 3); g.moveTo(8, q * 5 - 3); g.lineTo(3, q * 5 + 3); g.stroke(); } else { o(6, q * 5, 3.2, 3.2, '#fff'); o(7, q * 5, 1.8, 1.8, '#1b0f0a'); }
      if (chew && Math.floor(chew / 3) % 2) o(16, 3, 4, 3, '#ff7e93'); g.restore();
    }
    return { tick, draw, get score() { return score; }, get over() { return over; }, music: 'chill', press(k) { const d = D[k]; if (!d || over) return; const l = turns.length ? turns[turns.length - 1] : dir; if (d[0] === -l[0] && d[1] === -l[1] || d === l || (d[0] === l[0] && d[1] === l[1]) || turns.length > 2) return; turns.push(d); if (!demo) A.blip(300, .03, 340, 'square', .02); }, dbg: { grow(n) { eaten += n; const [x, y] = body[body.length - 1]; for (let i = 1; i <= n; i++) body.push([x, y]); } } };
  }
  function sausage(x, y) { const g = A.g, arc = (w, c) => { g.strokeStyle = c; g.lineWidth = w; g.lineCap = 'round'; g.beginPath(); g.arc(x, y - 9, 13, .55, Math.PI - .55); g.stroke(); }; g.globalAlpha = .3; rect(x - 9, y + 9, 18, 3, '#000'); g.globalAlpha = 1; arc(12, '#6b1f14'); arc(8.5, '#d9563c'); g.strokeStyle = '#ff9d7d'; g.lineWidth = 2; g.beginPath(); g.arc(x, y - 11, 13, 1, Math.PI - 1.2); g.stroke(); }
  function goldbone(x, y) { const g = A.g, b = (o, c) => { g.fillStyle = c; for (const q of [-1, 1]) for (const r of [-1, 1]) { g.beginPath(); g.arc(x + q * 8, y + r * 4, 5 + o, 0, 7); g.fill(); } g.fillRect(x - 8, y - 3 - o, 16, 6 + o * 2); }; b(2, '#7a5200'); b(0, '#ffd23f'); rect(x - 7, y - 2, 12, 2, '#fff3b0'); }
  A.add('dog', { name: ['Long Dog', 'כלב נקניק'], line: ['Eat, grow, and keep your nose off your own tail.', 'אוכלים, מתארכים, ולא נתקעים בזנב של עצמנו'], music: 'chill', par: 400, keys: [['← ↑ ↓ →', 'steer']], make });
})();
