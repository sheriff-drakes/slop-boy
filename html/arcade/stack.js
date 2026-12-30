/* BURGER STACK: shapes made of ingredients fall into a tray 10 wide and 18 high; a full row gets eaten. */
(() => {
  const A = Arcade, { rect, sound, blip, fx, held } = A, COLS = 10, ROWS = 18, Z = 24, X0 = 200, Y0 = 24, R = Math.random;
  // shape, main colour, light, dark, and what is drawn on the tile
  const K = [
    { c: [[0, 1], [1, 1], [2, 1], [3, 1]], n: 4, col: ['#e9a24a', '#ffd08a', '#a9641f'], art: 'bun' },
    { c: [[1, 0], [2, 0], [1, 1], [2, 1]], n: 4, col: ['#ffd23f', '#fff0a0', '#c4900f'], art: 'cheese' },
    { c: [[1, 0], [0, 1], [1, 1], [2, 1]], n: 3, col: ['#e8483f', '#ff8d80', '#9c211f'], art: 'tomato' },
    { c: [[1, 0], [2, 0], [0, 1], [1, 1]], n: 3, col: ['#6fc93f', '#b6f27c', '#3b8420'], art: 'lettuce' },
    { c: [[0, 0], [1, 0], [1, 1], [2, 1]], n: 3, col: ['#b77de0', '#e7c6ff', '#74429b'], art: 'onion' },
    { c: [[0, 0], [0, 1], [1, 1], [2, 1]], n: 3, col: ['#8a4b2a', '#bb7a4e', '#53280f'], art: 'patty' },
    { c: [[2, 0], [0, 1], [1, 1], [2, 1]], n: 3, col: ['#3fae8a', '#8fe8c8', '#1d6b51'], art: 'pickle' }];
  function tile(x, y, k, z = Z) {
    const { col: [m, l, d], art } = K[k], u = z / 12, p = (a, b, w, h, c) => rect(x + a * u, y + b * u, w * u, h * u, c);
    p(0, 0, 12, 12, d); p(0, 0, 11, 11, m); p(0, 0, 11, 1.5, l); p(0, 0, 1.5, 11, l);
    if (art === 'bun') { p(3, 4, 2, 1, '#fff3d0'); p(7, 3, 2, 1, '#fff3d0'); p(5, 7, 2, 1, '#fff3d0'); } else if (art === 'cheese') { p(3, 3, 3, 3, d); p(7, 7, 2, 2, d); }
    else if (art === 'tomato') { p(3, 3, 2, 3, '#ffd7a8'); p(7, 3, 2, 3, '#ffd7a8'); p(5, 7, 2, 2, '#ffd7a8'); } else if (art === 'lettuce') { p(3, 8, 6, 1, d); p(5, 3, 1, 6, l); p(3, 5, 6, 1, l); }
    else if (art === 'onion') { p(3, 3, 6, 1, l); p(3, 8, 6, 1, l); p(3, 3, 1, 6, l); p(8, 3, 1, 6, l); } else if (art === 'patty') { p(3, 3, 2, 2, d); p(7, 5, 2, 2, d); p(4, 8, 2, 1, d); } else { p(3, 3, 6, 6, l); p(4, 4, 4, 4, m); p(5, 5, 1, 1, d); p(7, 6, 1, 1, d); }
  }
  function make(demo) {
    let bag = [], now = null, next = [], grid = Array.from({ length: ROWS }, () => Array(COLS).fill(-1)), score = 0, lines = 0, over = false, fall = 0, lock = 0, rep = 0, eating = null, ticks = 0, landY = 0; const snd = (...a) => { if (!demo) sound(...a); };
    const draw7 = () => { if (!bag.length) { bag = [0, 1, 2, 3, 4, 5, 6]; for (let i = 6; i; i--) { const j = Math.floor(R() * (i + 1)); [bag[i], bag[j]] = [bag[j], bag[i]]; } } return bag.pop(); };
    const level = () => 1 + Math.floor(lines / 8), every = () => Math.max(3, Math.round(46 * .84 ** (level() - 1)));
    const free = (cells, x, y) => cells.every(([a, b]) => { const i = x + a, j = y + b; return i >= 0 && i < COLS && j < ROWS && (j < 0 || grid[j][i] < 0); });
    function spawn() { while (next.length < 4) next.push(draw7()); const k = next.shift(); next.push(draw7()); now = { k, c: K[k].c.map((x) => [...x]), x: 3, y: K[k].n === 4 && k === 0 ? -1 : 0 }; fall = lock = 0; if (!free(now.c, now.x, now.y)) { over = true; now = null; fx.shake(.8); snd('hit', .6); } else if (demo) plan(); }
    const bottom = () => { let y = now.y; while (free(now.c, now.x, y + 1)) y++; return y; };
    function move(d) { if (now && free(now.c, now.x + d, now.y)) { now.x += d; lock = 0; if (!demo) blip(330, .03, 330, 'square', .025); return true; } return false; }
    function turn() { if (!now) return; const n = K[now.k].n; if (now.k === 1) return; const c = now.c.map(([x, y]) => [n - 1 - y, x]); for (const [dx, dy] of [[0, 0], [-1, 0], [1, 0], [0, -1], [-2, 0], [2, 0]]) if (free(c, now.x + dx, now.y + dy)) { now.c = c; now.x += dx; now.y += dy; lock = 0; if (!demo) blip(440, .05, 620, 'square', .035); return; } }
    function drop() { if (!now) return; const y = bottom(); landY = y - now.y; now.y = y; if (landY > 2) fx.shake(.22); place(); }
    function place() {
      for (const [a, b] of now.c) if (now.y + b >= 0) grid[now.y + b][now.x + a] = now.k;
      for (const [a, b] of now.c) fx.dust(X0 + (now.x + a) * Z + 12, Y0 + (now.y + b + 1) * Z, 1, K[now.k].col[1]);
      snd('land', .5); if (now.c.some(([, b]) => now.y + b < 0)) { over = true; now = null; return; } now = null;
      const full = grid.map((r, i) => (r.every((v) => v >= 0) ? i : -1)).filter((i) => i >= 0);
      if (!full.length) return spawn();
      eating = { rows: full, t: 0 }; const was = level(), pts = [0, 100, 250, 450, 800][full.length] + (was - 1) * 20 * full.length; score += pts; lines += full.length;
      snd(full.length > 3 ? 'powerup' : 'stomp', .7); fx.shake(.15 * full.length); fx.pop(full.length > 3 ? 'WHOLE BURGER! +' + pts : '+' + pts, X0 + COLS * Z / 2, Y0 + full[0] * Z, full.length > 3 ? '#d8f244' : '#ffd166', full.length > 3 ? 3 : 2);
      if (level() > was) { fx.pop('FASTER!', X0 + COLS * Z / 2, 100, '#4fc3ff', 3); snd('milestone', .5); }
    }
    let goal = null; // the demo: the lowest place without holes
    function plan() { let best = -1e9; const keep = now.c; let c = keep; for (let r = 0; r < 4; r++) { for (let x = -2; x < COLS; x++) { if (!free(c, x, now.y)) continue; let y = now.y; while (free(c, x, y + 1)) y++; let v = 0; for (const [a, b] of c) { v += (y + b) * 2; for (let q = y + b + 1; q < ROWS && grid[q][x + a] < 0; q++) if (!c.some(([m, n]) => m === a && y + n === q)) v -= 9; } if (v > best) { best = v; goal = { r, x }; } } const n = K[now.k].n; c = now.k === 1 ? c : c.map(([p, q]) => [n - 1 - q, p]); } now.c = keep; }
    function think() { if (!now || !goal || ticks % 9) return; if (goal.r) { goal.r--; const n = K[now.k].n; if (now.k !== 1) now.c = now.c.map(([p, q]) => [n - 1 - q, p]); } else if (now.x !== goal.x) now.x += Math.sign(goal.x - now.x); else drop(); }
    function tick() {
      ticks++; if (over) return;
      if (eating) { if (++eating.t === 1) for (const r of eating.rows) for (let i = 0; i < COLS; i++) fx.crumbs(X0 + i * Z, Y0 + r * Z, Z, Z, K[grid[r][i]].col[i % 2], 3); if (eating.t > 16) { grid = grid.filter((_, i) => !eating.rows.includes(i)); while (grid.length < ROWS) grid.unshift(Array(COLS).fill(-1)); eating = null; spawn(); } return; }
      if (!now) return spawn(); if (demo) { think(); if (!now) return; }
      const d = demo ? 0 : (held.has('right') ? 1 : 0) - (held.has('left') ? 1 : 0); if (d) { if (++rep > 10 && rep % 3 === 0) move(d); } else rep = 0;
      const soft = !demo && held.has('down');
      if (free(now.c, now.x, now.y + 1)) { lock = 0; if (++fall >= (soft ? Math.min(3, every()) : every())) { fall = 0; now.y++; } } else if (++lock > (soft ? 8 : 28)) place();
    }
    function draw() {
      const g = A.g; rect(0, 0, 640, 480, '#1a1016'); for (let y = 0; y < 480; y += 40) for (let x = 0; x < 640; x += 40) if ((x + y) / 40 % 2) rect(x, y, 40, 40, '#22141c'); // a diner's floor
      rect(X0 - 8, Y0 - 8, COLS * Z + 16, ROWS * Z + 16, '#b7402f'); rect(X0 - 5, Y0 - 5, COLS * Z + 10, ROWS * Z + 10, '#e8685a'); rect(X0, Y0, COLS * Z, ROWS * Z, '#0f0a10');
      for (let i = 1; i < COLS; i++) rect(X0 + i * Z, Y0, 1, ROWS * Z, '#1d141d'); for (let j = 1; j < ROWS; j++) rect(X0, Y0 + j * Z, COLS * Z, 1, '#1d141d');
      grid.forEach((r, j) => { if (eating && eating.rows.includes(j)) { if (eating.t < 5) rect(X0, Y0 + j * Z, COLS * Z, Z, '#fff'); return; } r.forEach((k, i) => { if (k >= 0) tile(X0 + i * Z, Y0 + j * Z, k); }); });
      if (now) { const y = bottom(); g.globalAlpha = .28; for (const [a, b] of now.c) if (y + b >= 0) { rect(X0 + (now.x + a) * Z + 1, Y0 + (y + b) * Z + 1, Z - 2, Z - 2, K[now.k].col[0]); } g.globalAlpha = 1; for (const [a, b] of now.c) if (now.y + b >= 0) tile(X0 + (now.x + a) * Z, Y0 + (now.y + b) * Z, now.k); }
      A.type('SCORE', 24, 32, 2, '#c99'); A.label(score, 24, 54, 4, '#ffd23f'); A.type('ROWS', 24, 116, 2, '#c99'); A.label(lines, 24, 138, 4, '#f4efe0'); A.type('SPEED', 24, 200, 2, '#c99'); A.label(level(), 24, 222, 4, '#f4efe0');
      A.type('NEXT', 472, 32, 2, '#c99'); next.slice(0, 3).forEach((k, i) => { const z = i ? 18 : 24; for (const [a, b] of K[k].c) tile(472 + a * z, (i ? 88 + i * 62 : 58) + b * z, k, z); });
    }
    spawn();
    return { tick, draw, get score() { return score; }, get over() { return over; }, get music() { return grid[5].some((v) => v >= 0) ? 'danger' : 'run'; }, press(k) { if (over || eating) return; if (k === 'left') { rep = 0; move(-1); } else if (k === 'right') { rep = 0; move(1); } else if (k === 'up') turn(); else if (k === 'a') drop(); }, dbg: { fill(n) { for (let j = ROWS - n; j < ROWS; j++) for (let i = 0; i < COLS - 1; i++) grid[j][i] = (i + j) % 7; } } };
  }
  A.add('stack', { name: ['Burger Stack', 'מגדל בורגר'], line: ['Ingredients fall. Fill a row and it gets eaten.', 'מצרכים נופלים. שורה מלאה נאכלת'], music: 'run', par: 4000, keys: [['← →', 'move'], ['↑', 'turn'], ['↓', 'faster'], ['SPACE', 'drop']], make });
})();
