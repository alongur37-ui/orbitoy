'use strict';
/* ================= settings & world ================= */
const SET_DEFAULT = { G: 1, coll: 'real', evo: true, tidal: true, climate: true, trails: true, trailLen: 150, grid: false, zones: false, labels: true, vectors: false, predict: true, cine: false, quality: 2, vol: .7, sound: true, music: false, maxBodies: 2500, orbitDir: 1, pp: false, aging: true };
const SET = Object.assign({}, SET_DEFAULT, store.get('settings', {}));
const W = { bodies: [], parts: [], fx: [], time: 0, nid: 1, grpN: 1, map: new Map(), heavy: [], worms: [], sorted: [], lights: [], script: null, dirty: false, shake: 0 };
const HEAVY = .5, EPS2 = 4, MAXP = 5000, YEAR = 2290, FLUX0 = 722500;   // one year = an Earth-like orbit at 1200 around a 13000 star
const FORCE = { on: false, x: 0, y: 0, s: 1, R: 200 };
let emit = () => {};

const radiusOf = (type, m) => { const T = TYPES[type]; return T.fixedR || T.K * Math.cbrt(Math.max(m, 1e-4)); };
// rs: per-body size factor (a low-density, puffy world looks bigger than its mass alone suggests)
const rOf = b => radiusOf(b.type, b.m) * (b.rs || 1);
const bodyColor = b => b.col || hueRot(TYPES[b.type].col, b.hue || 0);

function makeBody(type, x, y, vx = 0, vy = 0, o = {}) {
  const T = TYPES[type];
  const b = {
    id: o.id || W.nid++, type, name: o.name || genName(type), x, y, vx, vy, ax: 0, ay: 0, ox: 0, oy: 0,
    m: o.m ?? T.m, r: 0, rot: o.rot ?? Math.random() * TAU,
    spin: o.spin ?? (T.lumpy ? rand(.008, .03) : rand(.0025, .008)) * (Math.random() < .12 ? -1 : 1),
    seed: o.seed ?? ((Math.random() * 1e9) | 0), hue: o.hue ?? (T.hueVar ? rand(-T.hueVar, T.hueVar) : 0),
    age: o.age || 0, heat: o.heat || 0, fixed: !!o.fixed || !!T.worm, user: !!o.user, grp: o.grp || 0, grpT: o.grpT || 0,
    ign: 0, ignT: 0, wcd: 0, link: o.link || 0, ang: o.ang || 0, col: o.col || null, feed: 0, cl: 0, foe: !!o.foe,
    trail: [], tex: null, texBusy: false, dead: false, held: false, tx: 0, ty: 0, thr: 0, rs: o.rs || 1
  };
  if (W.nid <= b.id) W.nid = b.id + 1;
  b.r = rOf(b);
  if (T.lumpy) makeShape(b);
  if (o.rings !== undefined ? o.rings : T.rings) b.rings = (o.rings && typeof o.rings === 'object') ? o.rings : makeRings(b);
  if (T.bh) { const r = mulberry32(b.seed); b.disk = { tilt: .26 + r() * .1, ang: (r() - .5) * .6 }; }
  return b;
}
function addBody(b) {
  if (!b || W.bodies.length >= SET.maxBodies) return null;
  W.bodies.push(b); W.map.set(b.id, b); W.hillDirty = true; return b;
}
function compact() {
  if (!W.dirty) return;
  const keep = [];
  for (const b of W.bodies) { if (b.dead) W.map.delete(b.id); else keep.push(b); }
  W.bodies = keep; W.dirty = false;
}
function kill(b) { if (!b.dead) { b.dead = true; W.dirty = true; W.hillDirty = true; } }

/* ================= particles & effects ================= */
function addPart(p) { if (W.parts.length < MAXP) W.parts.push(p); }
function burst(x, y, col, n, spd, o = {}) {
  for (let i = 0; i < n; i++) {
    const a = o.dir != null ? o.dir + rand(-(o.spread || 1), o.spread || 1) : rand(0, TAU), s = spd * rand(.2, 1);
    addPart({ k: o.k || 'spark', x: x + rand(-1, 1) * (o.jit || 0), y: y + rand(-1, 1) * (o.jit || 0), vx: Math.cos(a) * s + (o.vx || 0), vy: Math.sin(a) * s + (o.vy || 0), life: 0, max: rand(.6, 1.2) * (o.life || 60), s: (o.size || 1.2) * rand(.6, 1.4), col: o.hot ? mixc(col, [255, 240, 200], rand(0, .7)) : col, g: !!o.g, dr: o.dr ?? .985, grow: o.grow || 0 });
  }
}
function puff(x, y, col, n, spd, size, o = {}) { burst(x, y, col, n, spd, Object.assign({ k: 'smoke', size, dr: .96, grow: size * .02, life: 90, jit: size * .5 }, o)); }
function shock(x, y, r1, col = [255, 220, 190], dur = 50, w = 1) { W.fx.push({ k: 'shock', x, y, r1, col, t: 0, dur, w }); }
function flash(x, y, r, col = [255, 240, 220], dur = 20) { W.fx.push({ k: 'flash', x, y, r, col, t: 0, dur }); }
function ftext(x, y, txt, col = [255, 255, 255]) { W.fx.push({ k: 'text', x, y, txt, col, t: 0, dur: 110 }); }
function ripple(x, y) { W.fx.push({ k: 'ripple', x, y, t: 0, dur: 260 }); }
function spiralInto(h, src, n, col) {
  for (let i = 0; i < n; i++) {
    const dx = src.x - h.x + rand(-src.r, src.r), dy = src.y - h.y + rand(-src.r, src.r), rad = Math.max(h.r * 1.5, Math.hypot(dx, dy));
    const av = Math.sqrt(SET.G * h.m / rad) / rad * (Math.random() < .85 ? 1 : -1) * rand(.8, 1.2);
    addPart({ k: 'spiral', h: h.id, ang: Math.atan2(dy, dx), rad, av, life: 0, max: rand(120, 400), s: rand(1, 2.6) * Math.min(3, src.r * .2 + .6), col: mixc(col, [255, 200, 120], rand(.2, .8)), dec: rand(.992, .997) });
  }
}

/* ================= gravity ================= */
function computeAcc() {
  const B = W.bodies, G = SET.G, H = W.heavy; H.length = 0; W.worms.length = 0;
  for (let i = 0; i < B.length; i++) {
    const b = B[i]; b.ax = b.tx; b.ay = b.ty;
    const T = TYPES[b.type];
    if (T.worm) { W.worms.push(b); b._h = false; continue; }
    b._h = b.m >= HEAVY && !T.light; b._s = !!T.stellar; if (b._h) H.push(b);
  }
  const nh = H.length, pp = SET.pp;
  if (!pp && ((W.hillN = (W.hillN || 0) + 1) % 16 === 1 || W.hillDirty)) updateHill();
  for (let i = 0; i < nh; i++) {
    const a = H[i];
    for (let j = i + 1; j < nh; j++) {
      const c = H[j], dx = c.x - a.x, dy = c.y - a.y, d2 = dx * dx + dy * dy + EPS2;
      if (!pp && !a._s && !c._s && d2 > a._hr * a._hr && d2 > c._hr * c._hr) continue;
      const inv = G / (d2 * Math.sqrt(d2));
      if (!pp && a._s !== c._s) { if (a._s) { c.ax -= dx * inv * a.m; c.ay -= dy * inv * a.m; } else { a.ax += dx * inv * c.m; a.ay += dy * inv * c.m; } continue; }
      a.ax += dx * inv * c.m; a.ay += dy * inv * c.m; c.ax -= dx * inv * a.m; c.ay -= dy * inv * a.m;
    }
  }
  for (let i = 0; i < B.length; i++) {
    const b = B[i]; if (b._h || b.fixed) continue;
    let ax = 0, ay = 0;
    for (let j = 0; j < nh; j++) { const h = H[j], dx = h.x - b.x, dy = h.y - b.y, d2 = dx * dx + dy * dy + EPS2; if (!pp && !h._s && d2 > h._hr * h._hr) continue; const inv = G * h.m / (d2 * Math.sqrt(d2)); ax += dx * inv; ay += dy * inv; }
    b.ax += ax; b.ay += ay;
  }
  let lim = .25;
  for (let i = 0; i < B.length; i++) {
    const b = B[i]; if (b.fixed || b.held) continue;
    const a = Math.sqrt(b.ax * b.ax + b.ay * b.ay);
    if (a > 1e-6) { const t = .28 * Math.sqrt(Math.max(b.r, 2) / a); if (t < lim) lim = t; }
    if (b._h) { const v = Math.sqrt(b.vx * b.vx + b.vy * b.vy); if (v > 1e-6) { const t = .45 * b.r / v; if (t < lim) lim = t; } }
  }
  W.dtLim = Math.max(.004, lim);
  if (FORCE.on) {
    const F = .32 * FORCE.s, R2 = FORCE.R * FORCE.R;
    for (const b of B) {
      if (b.fixed) continue;
      const dx = FORCE.x - b.x, dy = FORCE.y - b.y, d = Math.sqrt(dx * dx + dy * dy) + 1, f = F / (1 + d * d / R2) / (1 + b.m * .0004);
      b.ax += dx / d * f; b.ay += dy / d * f;
      if (FORCE.s > 0 && d < FORCE.R * .5) { b.vx *= .997; b.vy *= .997; }
    }
  }
}

function physicsStep(dt) {
  const B = W.bodies, h2 = .5 * dt * dt;
  for (let i = 0; i < B.length; i++) {
    const b = B[i]; if (b.fixed || b.held) continue;
    b.x += b.vx * dt + b.ax * h2; b.y += b.vy * dt + b.ay * h2;
  }
  for (let i = 0; i < B.length; i++) { const b = B[i]; b.ox = b.ax; b.oy = b.ay; }
  computeAcc();
  for (let i = 0; i < B.length; i++) {
    const b = B[i]; if (b.fixed || b.held) continue;
    b.vx += .5 * (b.ox + b.ax) * dt; b.vy += .5 * (b.oy + b.ay) * dt;
  }
  W.time += dt;
  collide();
  if (W.worms.length) wormholes(dt);
  W.stepN = (W.stepN || 0) + 1;
  if (SET.tidal && W.stepN % 3 === 0) tidalCheck();
  compact();
}

/* ================= collisions ================= */
function collide() {
  let A = W.sorted;
  if (A.length !== W.bodies.length || W.sortDirty) { A = W.sorted = W.bodies.slice(); W.sortDirty = false; }
  for (let i = 1; i < A.length; i++) {
    const b = A[i], k = b.x - b.r; let j = i - 1;
    while (j >= 0 && A[j].x - A[j].r > k) { A[j + 1] = A[j]; j--; }
    A[j + 1] = b;
  }
  const n = A.length;
  for (let i = 0; i < n; i++) {
    const a = A[i]; if (a.dead) continue;
    const ax2 = a.x + a.r;
    for (let j = i + 1; j < n; j++) {
      const c = A[j]; if (c.x - c.r > ax2) break;
      if (c.dead) continue;
      const dy = c.y - a.y, rr = a.r + c.r; if (dy > rr || dy < -rr) continue;
      const dx = c.x - a.x; if (dx * dx + dy * dy < rr * rr) { handle(a, c); if (a.dead) break; }
    }
  }
  if (W.dirty) W.sortDirty = true;
}

function handle(a, c) {
  const Ta = TYPES[a.type], Tc = TYPES[c.type];
  if (Ta.worm || Tc.worm) return;
  if (Ta.mini && Tc.mini) return;
  if (a.grp && a.grp === c.grp && W.time < a.grpT) return;
  if ((a.ign === c.id && W.time < a.ignT) || (c.ign === a.id && W.time < c.ignT)) return;
  if (Ta.bolt || Tc.bolt) return boltHit(Ta.bolt ? a : c, Ta.bolt ? c : a);
  if (Ta.ship || Tc.ship) return shipHit(Ta.ship ? a : c, Ta.ship ? c : a);
  const big = a.m >= c.m ? a : c, sm = big === a ? c : a, Tb = TYPES[big.type], Ts = TYPES[sm.type];
  const dvx = sm.vx - big.vx, dvy = sm.vy - big.vy, vrel = Math.sqrt(dvx * dvx + dvy * dvy);
  if (SET.coll === 'off') { if (Tb.bh) absorb(big, sm, vrel); return; }
  if (Tb.stellar || Ts.stellar || SET.coll === 'merge' || (Tb.mini || Ts.mini)) return absorb(big, sm, vrel);
  if (SET.coll === 'bounce') return bounce(a, c);
  if (big.m < 1 && !Tb.ship) { const d = dominant(big.x, big.y, null, 40 * big.m); if (d && (d.x - big.x) ** 2 + (d.y - big.y) ** 2 < (d.r * 2.4) ** 2) return bounce(a, c, .15); } // ring particles inside the Roche zone jostle instead of clumping
  const vesc = Math.sqrt(2 * SET.G * (big.m + sm.m) / (big.r + sm.r)), ratio = sm.m / big.m;
  if (sm.m >= 1 && vrel > vesc * 1.45 && vrel > 1) {
    if (ratio > .3 && vrel > vesc * 2.1) { const g = W.grpN++; shatter(big, 1.3, g); shatter(sm, 1.3, g); emit('catastrophe', { a: big, b: sm }); return; }
    crater(big, sm, vrel); return;
  }
  absorb(big, sm, vrel);
}

function impactFx(big, sm, vrel) {
  const nx = sm.x - big.x, ny = sm.y - big.y, d = Math.hypot(nx, ny) || 1, cx = big.x + nx / d * big.r, cy = big.y + ny / d * big.r;
  const mu = big.m * sm.m / (big.m + sm.m), E = .5 * mu * vrel * vrel, e = clamp(Math.log10(1 + E) / 3, 0, 1);
  return { cx, cy, nx: nx / d, ny: ny / d, E, e };
}

function absorb(big, sm, vrel) {
  const Tb = TYPES[big.type], Ts = TYPES[sm.type], I = impactFx(big, sm, vrel), M = big.m + sm.m;
  if (!big.fixed && !big.held) {
    big.vx = (big.vx * big.m + sm.vx * sm.m) / M; big.vy = (big.vy * big.m + sm.vy * sm.m) / M;
    big.x = (big.x * big.m + sm.x * sm.m) / M; big.y = (big.y * big.m + sm.y * sm.m) / M;
  }
  big.m = M; big.r = rOf(big); kill(sm);
  const sc = bodyColor(sm);
  if (Tb.bh) {
    spiralInto(big, sm, clamp(Math.round(6 + sm.r * 2.5), 6, Ts.stellar ? 220 : 60), Ts.stellar ? hueRot(Ts.col, sm.hue) : [255, 170, 90]);
    big.feed = Math.min(1.5, big.feed + .25 + (Ts.stellar ? 1 : sm.m / 50));
    if (Ts.bh) { ripple(big.x, big.y); W.shake += 18; flash(big.x, big.y, big.r * 30, [200, 220, 255], 40); }
    else if (Ts.stellar) { flash(big.x, big.y, big.r * 14, [255, 220, 180], 30); W.shake += 6; }
  } else if (Tb.stellar && !Tb.planetLook) {
    const col = hueRot(Tb.col, big.hue);
    burst(I.cx, I.cy, mixc(col, [255, 255, 230], .4), clamp(10 + sm.r * 3, 10, 120), 1.2 + I.e * 2, { dir: Math.atan2(I.ny, I.nx), spread: 1.1, hot: true, life: 50, size: 1.6 });
    flash(I.cx, I.cy, sm.r * 6 + 20, col, 22);
    if (Ts.stellar) { shock(big.x, big.y, big.r * 4, col, 80, 2); W.shake += 8; }
  } else {
    const heat = clamp(I.E / (big.m * .25), 0, 1.2);
    big.heat = Math.min(1.6, big.heat + heat);
    burst(I.cx, I.cy, mixc(sc, [255, 200, 140], .5), clamp(6 + I.e * 50 + sm.r * 2, 6, 120), .6 + I.e * 2.6, { dir: Math.atan2(I.ny, I.nx), spread: 1.3, hot: true, life: 45 });
    puff(I.cx, I.cy, shade(sc, .9), clamp(3 + I.e * 16, 3, 30), .2 + I.e * .8, 2 + sm.r * .5);
    if (I.e > .25) shock(I.cx, I.cy, sm.r * 3 + I.e * 60, [255, 220, 180], 40, 1);
    if (I.e > .4) W.shake += I.e * 6;
    if (big.heat > 1.1 && PLANETS.has(big.type) && big.type !== 'lava' && SET.evo) { setType(big, 'lava'); emit('magma', { b: big }); }
  }
  emit('merge', { big, sm, e: I.e });
  evolve(big);
}

function crater(big, sm, vrel) {
  const I = impactFx(big, sm, vrel), keep = .3, M = big.m + sm.m * keep;
  if (!big.fixed && !big.held) { big.vx = (big.vx * big.m + sm.vx * sm.m * keep) / M; big.vy = (big.vy * big.m + sm.vy * sm.m * keep) / M; }
  big.m = M; big.r = rOf(big); big.heat = Math.min(1.6, big.heat + clamp(I.E / (big.m * .25), 0, 1.2));
  const n = clamp(Math.round(3 + Math.sqrt(sm.m) * 1.5), 3, 12), room = SET.maxBodies - W.bodies.length, g = W.grpN++, col = bodyColor(sm);
  const vesc = Math.sqrt(2 * SET.G * big.m / big.r), base = Math.atan2(I.ny, I.nx);
  kill(sm);
  for (let i = 0; i < Math.min(n, room); i++) {
    const m = sm.m * (1 - keep) * .9 / n, a = base + rand(-1.1, 1.1), dist = big.r + 2 + rand(0, sm.r), sp = vesc * rand(.45, 1.1);
    const f = makeBody(m >= 3 ? 'moon' : 'asteroid', big.x + Math.cos(a) * dist, big.y + Math.sin(a) * dist, big.vx + Math.cos(a) * sp, big.vy + Math.sin(a) * sp, { m, col: m >= 3 ? null : col, hue: sm.hue, heat: 1 });
    f.grp = g; f.grpT = W.time + 25; f.ign = big.id; f.ignT = W.time + 30; addBody(f);
  }
  burst(I.cx, I.cy, [255, 190, 120], 60 + n * 6, 2 + I.e * 3, { dir: base, spread: 1.4, hot: true, life: 60, size: 1.5 });
  puff(I.cx, I.cy, shade(col, .9), 16, .6, 3 + sm.r * .4);
  shock(I.cx, I.cy, sm.r * 5 + 60, [255, 220, 180], 50, 1.5); flash(I.cx, I.cy, sm.r * 8, [255, 220, 180], 18);
  W.shake += 4 + I.e * 8;
  emit('crater', { big, sm, e: I.e });
  if (big.heat > 1.1 && PLANETS.has(big.type) && big.type !== 'lava' && SET.evo) { setType(big, 'lava'); emit('magma', { b: big }); }
  evolve(big);
}

function bounce(a, c, e = .55) {
  let nx = c.x - a.x, ny = c.y - a.y; const d = Math.hypot(nx, ny) || .001; nx /= d; ny /= d;
  const vn = (c.vx - a.vx) * nx + (c.vy - a.vy) * ny;
  const ia = a.fixed || a.held ? 0 : 1 / a.m, ic = c.fixed || c.held ? 0 : 1 / c.m;
  if (ia + ic === 0) return;
  const ov = a.r + c.r - d; a.x -= nx * ov * ia / (ia + ic); a.y -= ny * ov * ia / (ia + ic); c.x += nx * ov * ic / (ia + ic); c.y += ny * ov * ic / (ia + ic);
  if (vn > 0) return;
  const j = -(1 + e) * vn / (ia + ic);
  a.vx -= j * nx * ia; a.vy -= j * ny * ia; c.vx += j * nx * ic; c.vy += j * ny * ic;
  if (-vn > .3 && e > .3) { burst(a.x + nx * a.r, a.y + ny * a.r, [255, 230, 200], 8, -vn * .6, { life: 30 }); emit('bounce', { e: clamp(-vn / 6, 0, 1) }); }
}

function shatter(b, power = 1, g = 0, keep = .92) {
  if (b.dead) return;
  const room = SET.maxBodies - W.bodies.length, col = bodyColor(b), grp = g || W.grpN++;
  let n = clamp(Math.round(4 + Math.sqrt(b.m) * 1.5 * power), 4, 18); n = Math.min(n, Math.max(0, room));
  kill(b);
  const vesc = Math.sqrt(2 * SET.G * b.m / b.r), ws = []; let tot = 0;
  for (let i = 0; i < n; i++) { const w = Math.pow(Math.random(), 1.7) + .12; ws.push(w); tot += w; }
  for (let i = 0; i < n; i++) {
    const m = b.m * keep * ws[i] / tot, a = rand(0, TAU), d = rand(.15, .75) * b.r, sp = vesc * rand(.5, 1.1) * (.65 + .45 * power);
    const f = makeBody(m >= 3 ? 'moon' : 'asteroid', b.x + Math.cos(a) * d, b.y + Math.sin(a) * d, b.vx + Math.cos(a) * sp + rand(-.1, .1), b.vy + Math.sin(a) * sp + rand(-.1, .1), { m, col: m >= 3 ? null : col, hue: b.hue, heat: 1.2 });
    f.grp = grp; f.grpT = W.time + 30; f.foe = b.foe; addBody(f);
  }
  const e = clamp(Math.log10(1 + b.m) / 3, .2, 1);
  burst(b.x, b.y, [255, 200, 130], 40 + e * 140, vesc * 1.2 + 1, { hot: true, life: 70, size: 1.6, jit: b.r * .5 });
  burst(b.x, b.y, col, 30 + e * 80, vesc + .5, { k: 'chunk', life: 140, size: 1.4 + b.r * .05, jit: b.r * .5, dr: .995, g: true });
  puff(b.x, b.y, shade(col, .8), 14 + e * 30, vesc * .4 + .2, 2 + b.r * .35);
  shock(b.x, b.y, b.r * 5 + 80, [255, 220, 180], 60, 2); flash(b.x, b.y, b.r * 7 + 30, [255, 230, 200], 26);
  W.shake += 5 + e * 14;
  emit('shatter', { b, e });
}

function blast(x, y, R, str, skip) {
  for (const b of W.bodies) {
    if (b === skip || b.fixed) continue;
    const dx = b.x - x, dy = b.y - y, d = Math.hypot(dx, dy); if (d > R || d < .01) continue;
    const k = str * (1 - d / R) / (1 + b.m * .002); b.vx += dx / d * k; b.vy += dy / d * k;
    if (!TYPES[b.type].stellar) b.heat = Math.min(1.6, b.heat + (1 - d / R) * .6);
  }
  for (const p of W.parts) { const dx = p.x - x, dy = p.y - y, d = Math.hypot(dx, dy); if (d < R && d > .01 && p.k !== 'spiral') { const k = str * 2 * (1 - d / R); p.vx += dx / d * k; p.vy += dy / d * k; } }
}

function detonate(b) {
  const T = TYPES[b.type];
  if (T.bh) {
    flash(b.x, b.y, b.r * 60, [210, 230, 255], 60); shock(b.x, b.y, b.r * 70, [190, 220, 255], 110, 3); burst(b.x, b.y, [200, 220, 255], 300, 8, { hot: true, life: 90, size: 2 });
    blast(b.x, b.y, b.r * 80, 3, b); kill(b); W.shake += 25; emit('evaporate', { b }); return;
  }
  if (T.worm) {
    const L = W.map.get(b.link); for (const w of [b, L]) if (w) { burst(w.x, w.y, T.col, 80, 3, { hot: true, life: 60 }); shock(w.x, w.y, 200, T.col, 50, 2); kill(w); }
    emit('collapse', { b }); return;
  }
  if (T.stellar && !T.planetLook) return supernova(b, T.compact ? 'ia' : 'core');
  if (T.ship) return shipDown(b);
  blast(b.x, b.y, b.r * 14 + 120, 1.5, b);
  shatter(b, 2.2);
  emit('detonate', { b });
}

function supernova(b, kind) {
  const T = TYPES[b.type], col = hueRot(T.col, b.hue), m = b.m, x = b.x, y = b.y, sc = Math.pow(m / 8000, .4);
  kill(b);
  let rem = null;
  if (kind !== 'ia') {
    let type = 'white', rm = m * .55;
    if (m >= 40000 || T.key === 'neutron' || T.key === 'magnetar') { type = 'blackhole'; rm = m * .45; }
    else if (m >= 14000) { type = 'neutron'; rm = Math.min(m * .5, 18000); }
    rem = addBody(makeBody(type, x, y, b.vx, b.vy, { m: rm, name: b.name + ' remnant' }));
  }
  const room = SET.maxBodies - W.bodies.length, n = Math.min(18, room);
  for (let i = 0; i < n; i++) {
    const a = rand(0, TAU), sp = rand(4, 10), d = b.r * rand(1.2, 2);
    const f = makeBody('asteroid', x + Math.cos(a) * d, y + Math.sin(a) * d, b.vx + Math.cos(a) * sp, b.vy + Math.sin(a) * sp, { m: rand(.3, 1.5), col: mixc(col, [255, 150, 80], .6), heat: 1.6 });
    if (rem) { f.ign = rem.id; f.ignT = W.time + 60; }
    addBody(f);
  }
  burst(x, y, col, 420, 11 * sc + 4, { k: 'glow', hot: true, life: 150, size: 4 * sc + 2, dr: .992 });
  burst(x, y, [255, 255, 240], 260, 14 * sc + 5, { hot: true, life: 90, size: 2.2 });
  puff(x, y, mixc(col, [255, 120, 160], .4), 50, 3 * sc + 1, 12 * sc + 6, { life: 220, dr: .985 });
  for (let i = 0; i < 3; i++) shock(x, y, (900 + i * 500) * sc, i ? col : [255, 255, 255], 90 + i * 40, 4 - i);
  flash(x, y, 1600 * sc, [255, 250, 230], 70);
  blast(x, y, 2200 * sc, 6, rem);
  W.shake += 40;
  emit('supernova', { b, rem, kind });
}

function shipDown(s, big) {
  burst(s.x, s.y, [255, 170, 90], 90, 3, { hot: true, life: 60 }); puff(s.x, s.y, [120, 120, 140], 14, .6, 4);
  shock(s.x, s.y, 90, [255, 200, 160], 40, 1.5); flash(s.x, s.y, 60, [255, 220, 180], 20); kill(s); W.shake += 8;
  if (big) {
    burst(s.x, s.y, [255, 236, 200], 150, 4.5, { hot: true, life: 80, size: 1.6 });
    burst(s.x, s.y, [200, 206, 220], 46, 2.2, { k: 'chunk', life: 160, size: 1.3, dr: .99 });
    burst(s.x, s.y, [140, 200, 255], 40, 1.4, { k: 'glow', life: 50, size: 1.5 });
    puff(s.x, s.y, [130, 130, 150], 26, .9, 6); shock(s.x, s.y, 240, [170, 215, 255], 60, 2.4); flash(s.x, s.y, 170, [255, 240, 220], 32); W.shake += 14;
  }
  emit('shipdown', { b: s, big });
}
function shipHit(s, o) {
  const To = TYPES[o.type];
  if (To.mini || To.bolt) return;
  const vrel = Math.hypot(s.vx - o.vx, s.vy - o.vy);
  if (To.ship) { if (vrel < 1) return bounce(s, o, .3); shipDown(o); shipDown(s); return; }
  const solid = !To.stellar && !To.bh && To.cat !== 'giants';
  if (solid && vrel < .9) return touchDown(s, o);
  shipDown(s);
}
// gentle contact: the ship rests on the surface (or nudges a small rock) instead of exploding
function touchDown(s, o) {
  bounce(s, o, .1);
  let nx = s.x - o.x, ny = s.y - o.y; const d = Math.hypot(nx, ny) || 1; nx /= d; ny /= d;
  const rx = s.vx - o.vx, ry = s.vy - o.vy, vt = -rx * ny + ry * nx;
  s.vx -= -ny * vt * .2; s.vy -= nx * vt * .2;
  if (o.m > 2 && W.time > (s.landT || 0)) emit('land', { b: s, on: o });
  s.landT = W.time + 120;
}
function boltHit(bolt, o) {
  const To = TYPES[o.type];
  if (To.bolt || To.ship || To.mini) return;
  kill(bolt);
  if (To.stellar) { flash(bolt.x, bolt.y, 14, [255, 230, 180], 10); return; }
  if (o.m < 1.2) {
    const col = bodyColor(o); kill(o);
    burst(o.x, o.y, [255, 200, 120], 40, 2.2, { hot: true, life: 40 }); burst(o.x, o.y, col, 24, 1.4, { k: 'chunk', life: 90, size: 1.2 });
    puff(o.x, o.y, shade(col, .85), 8, .4, 2.5); shock(o.x, o.y, 40, [255, 220, 180], 30, 1); W.shake += 2;
    emit('kill', { b: o });
  } else if (o.m < 12) {
    o.dmg = (o.dmg || 0) + 1;
    if (o.dmg >= Math.ceil(o.m * 1.5)) { shatter(o, 1); emit('kill', { b: o }); }
    else { burst(bolt.x, bolt.y, [255, 210, 150], 14, 1.4, { hot: true, life: 28 }); puff(bolt.x, bolt.y, shade(bodyColor(o), .8), 3, .2, 2); o.heat = Math.min(1.6, o.heat + .12); }
  }
  else { burst(bolt.x, bolt.y, [255, 210, 150], 16, 1.5, { hot: true, life: 30 }); o.heat = Math.min(1.6, o.heat + .05); }
}

/* ================= evolution ================= */
function setType(b, n) {
  b.type = n; b.r = rOf(b); b.tex = null; b.texBusy = false; const T = TYPES[n];
  if (T.lumpy && !b.shape) makeShape(b);
  if (!T.lumpy) b.shape = null;
  if (T.stellar && !T.planetLook) b.rings = null;
  if (T.rings && !b.rings) b.rings = makeRings(b);
  if (T.bh && !b.disk) b.disk = { tilt: .3, ang: 0 };
  b.col = T.lumpy ? b.col : null;
}
function evolve(b) {
  if (!SET.evo || b.dead) return;
  for (let k = 0; k < 4; k++) {
    const t = b.type, m = b.m; let n = null, ev = null;
    if ((t === 'asteroid' || t === 'comet') && m >= 2.5) n = 'moon';
    else if (t === 'moon' && m >= 10) n = 'rocky';
    else if (PLANETS.has(t) && m >= 140) n = (t === 'ice' || t === 'ocean') ? 'icegiant' : 'gas';
    else if (GIANTS.has(t) && m >= 1200) { n = 'brown'; ev = 'brown'; }
    else if (t === 'brown' && m >= 2500) { n = 'red'; ev = 'ignite'; }
    else if (t === 'red' && m >= 4500) n = 'orange';
    else if (t === 'orange' && m >= 6000) n = 'yellow';
    else if (t === 'protostar' && m >= 20000) n = 'blue';
    else if (t === 'yellow' && m >= 15000) n = 'blue';
    else if (t === 'blue' && m >= 45000) { supernova(b, 'core'); return; }
    else if (t === 'white' && m >= 14000) { supernova(b, 'ia'); return; }
    else if ((t === 'neutron' || t === 'magnetar') && m >= 25000) { n = 'blackhole'; ev = 'collapse'; }
    if (!n) return;
    setType(b, n); if (TYPES[n].stellar) b.age = 0;
    const col = hueRot(TYPES[n].col, b.hue);
    flash(b.x, b.y, b.r * 8, col, 40); shock(b.x, b.y, b.r * 6, col, 70, 2);
    if (ev === 'ignite') { burst(b.x, b.y, col, 120, 3, { k: 'glow', hot: true, life: 90, size: 3 }); W.shake += 10; }
    if (ev === 'collapse') { ripple(b.x, b.y); W.shake += 14; }
    emit('evolve', { b, from: t, to: n, ev });
  }
}

/* ================= tidal forces & wormholes ================= */
function tidalCheck() {
  const H = W.heavy;
  for (let i = 0; i < H.length; i++) {
    const b = H[i]; if (b.dead) continue; const T = TYPES[b.type];
    if (T.bh || b.held) continue;
    if (T.stellar) {
      if (T.compact || T.planetLook) continue;
      for (const h of H) {
        if (h === b || h.dead || !TYPES[h.type].bh || h.m < b.m * 2.5) continue;
        const d = Math.hypot(h.x - b.x, h.y - b.y);
        if (d < h.r * 7 + b.r * .5 && d > h.r + b.r * .3) { tde(b, h); break; }
      }
      continue;
    }
    if (b.m < 1.5) continue;
    for (const h of H) {
      if (h === b || h.dead || h.m < b.m * 12) continue;
      const Th = TYPES[h.type], lim = h.r * (Th.bh ? 9 : Th.compact ? 12 : Th.stellar ? 1.5 : Th.cat === 'giants' ? 1.7 : 1.3);
      const d = Math.hypot(h.x - b.x, h.y - b.y);
      if (d < lim && d > h.r + b.r * .8) { if (Th.bh) spaghetti(b, h); else disrupt(b, h); break; }
    }
  }
}
function disrupt(b, h) {
  const room = SET.maxBodies - W.bodies.length, n = Math.min(room, clamp(Math.ceil(b.m / 1.2), 6, 40)), g = W.grpN++, col = bodyColor(b);
  const dx = b.x - h.x, dy = b.y - h.y, d = Math.hypot(dx, dy), tx = -dy / d, ty = dx / d;
  kill(b);
  for (let i = 0; i < n; i++) {
    const m = b.m * .95 / n * rand(.7, 1.3), s = rand(-1, 1), off = s * b.r * 1.4, rr = rand(-.4, .4) * b.r;
    const f = makeBody('asteroid', b.x + tx * off + dx / d * rr, b.y + ty * off + dy / d * rr, b.vx + tx * s * .06 + rand(-.03, .03), b.vy + ty * s * .06 + rand(-.03, .03), { m, col, hue: b.hue });
    f.grp = g; f.grpT = W.time + 500; addBody(f);
  }
  burst(b.x, b.y, col, 60, .5, { k: 'chunk', life: 160, size: 1.2, jit: b.r, dr: .999, g: true, vx: b.vx, vy: b.vy });
  puff(b.x, b.y, shade(col, .95), 16, .2, 2 + b.r * .3, { vx: b.vx, vy: b.vy, dr: .999 });
  emit('tidal', { b, h });
}
function spaghetti(b, h) {
  kill(b); h.m += b.m * .6; h.r = rOf(h); h.feed = Math.min(1.5, h.feed + .6);
  spiralInto(h, b, clamp(Math.round(30 + b.r * 4), 30, 160), bodyColor(b));
  emit('spaghetti', { b, h });
}
function tde(s, h) {
  kill(s); h.m += s.m * .5; h.r = rOf(h); h.feed = 1.5;
  const col = hueRot(TYPES[s.type].col, s.hue);
  spiralInto(h, s, 320, col);
  burst(s.x, s.y, col, 140, 1.5, { k: 'glow', hot: true, life: 160, size: 3, vx: s.vx * .6, vy: s.vy * .6, dr: .995 });
  flash(s.x, s.y, s.r * 10, col, 40); W.shake += 12;
  emit('tde', { b: s, h });
}
function wormholes(dt) {
  const B = W.bodies;
  for (const w of W.worms) {
    const L = W.map.get(w.link); if (!L || L.dead) continue;
    const R = w.r * .55, F = w.r * 7;
    for (const b of B) {
      if (b.fixed || b.dead || b.held || b.wcd > W.time || b.r > w.r * 1.3) continue;
      const dx = b.x - w.x, dy = b.y - w.y, d2 = dx * dx + dy * dy;
      if (d2 > R * R) {
        if (d2 < F * F) { const d = Math.sqrt(d2); if ((b.vx * dx + b.vy * dy) < 0) { const k = .05 * (1 - d / F) * dt; b.vx -= dx / d * k; b.vy -= dy / d * k; } }
        continue;
      }
      const sp = Math.hypot(b.vx, b.vy) || 1, ux = b.vx / sp, uy = b.vy / sp;
      b.x = L.x + ux * L.r * .75; b.y = L.y + uy * L.r * .75; b.wcd = W.time + 30; b.trail.push(null);
      burst(w.x, w.y, TYPES.wormhole.col, 20, 1.5, { k: 'glow', life: 40, size: 2 }); burst(b.x, b.y, TYPES.wormhole.col, 20, 1.5, { k: 'glow', life: 40, size: 2, dir: Math.atan2(uy, ux), spread: .6 });
      emit('worm', { b, w, L });
    }
  }
}

/* ================= queries ================= */
function updateLights() {
  const L = []; for (const b of W.bodies) { const T = TYPES[b.type]; if (T.lum && !b.dead) L.push(b); }
  L.sort((a, c) => TYPES[c.type].lum - TYPES[a.type].lum); W.lights = L.slice(0, 8);
}
const lumOf = b => TYPES[b.type].lum * Math.pow(b.m / TYPES[b.type].m, 1.5);
function fluxAt(x, y, skip) { let f = 0; for (const s of W.lights) { if (s === skip) continue; const d2 = (s.x - x) ** 2 + (s.y - y) ** 2 + 1; f += lumOf(s) * FLUX0 / d2; } return f; }
function tempAt(x, y, skip) { const f = fluxAt(x, y, skip); return f <= 0 ? 3 : Math.max(3, 288 * Math.pow(f, .25)); }
function hzOf(s) { const L = lumOf(s); return [850 * Math.sqrt(L) * (288 / 323) ** 2, 850 * Math.sqrt(L) * (288 / 273) ** 2]; }
// Sphere-of-influence gravity (the default; "Planets pull on each other" turns on full N-body): stars pull
// everything, but a planet or moon only pulls bodies inside its own Hill sphere (its moons, or something passing
// close). Small bodies follow the same rule, so a moon feels its own planet and the stars, not the neighbours.
// Planets on separate orbits then stop tugging each other out of the system, as in the real one.
// Stars are not pulled back by planets in this mode: their wobble would jolt every planet, and in full N-body
// the planets' own mutual pulls cancel most of that out. Stars still pull each other normally.
function updateHill() {
  W.hillDirty = false;
  for (const b of W.heavy) { if (b._s) { b._hr = Infinity; continue; } const q = dominant(b.x, b.y, b, b.m * 1.0001); b._hr = q ? Math.hypot(b.x - q.x, b.y - q.y) * Math.cbrt(b.m / (3 * q.m)) : Infinity; }
}
// The body a point orbits: start from the strongest pull, then step up to that body's own primary while the
// point lies outside its Hill sphere (sphere of influence). Without this, a spot just past Saturn would be
// handed to Saturn even though the Sun is what holds anything placed there.
function primaryOf(x, y, skip, minM = 0) {
  let p = dominant(x, y, skip, minM);
  for (let k = 0; p && k < 6; k++) {
    const q = dominant(p.x, p.y, p, p.m * 1.0001); if (!q) break;
    const rH = Math.hypot(p.x - q.x, p.y - q.y) * Math.cbrt(p.m / (3 * q.m));
    if (Math.hypot(x - p.x, y - p.y) <= rH) break;
    p = q;
  }
  return p;
}
function hillOf(p) { const q = dominant(p.x, p.y, p, p.m * 1.0001); return q ? { q, r: Math.hypot(p.x - q.x, p.y - q.y) * Math.cbrt(p.m / (3 * q.m)) } : null; }
// How safe an orbit is. A moon is compared with the edge of its planet's sphere of influence; a planet with the
// mutual Hill radius of each neighbour around the same star (below about 2.6 they scatter each other quickly).
function stabilityOf(x, y, m, skip) {
  const p = primaryOf(x, y, skip, m); if (!p) return null;
  const r = Math.hypot(x - p.x, y - p.y), P = TYPES[p.type];
  if (!P.stellar || P.planetLook) {
    const h = hillOf(p); if (!h) return [2, 'Stable'];
    const f = r / h.r;
    return f < .42 ? [2, 'Stable'] : f < .6 ? [1, 'Marginal · near the edge of ' + p.name + '’s pull'] : [0, 'Unstable · ' + h.q.name + ' will pull it away'];
  }
  let worst = Infinity, who = null, n = 0;
  for (const o of W.heavy) {
    if (o === skip || o === p || o.dead || o._s || ++n > 160) continue;
    const ro = Math.hypot(o.x - p.x, o.y - p.y); if (ro < p.r) continue;
    if (dominant(o.x, o.y, o, o.m) !== p && primaryOf(o.x, o.y, o, o.m) !== p) continue;
    // full gravity: spacing in mutual Hill radii; sphere mode: spacing compared with the larger sphere of influence
    const d = SET.pp ? Math.abs(r - ro) / ((r + ro) / 2 * Math.cbrt((m + o.m) / (3 * p.m))) : Math.abs(r - ro) / Math.max(ro * Math.cbrt(o.m / (3 * p.m)), r * Math.cbrt(m / (3 * p.m)));
    if (d < worst) { worst = d; who = o; }
  }
  if (!who) return [2, 'Stable'];
  if (!SET.pp) return worst >= 1.6 ? [2, 'Stable'] : worst >= 1 ? [1, 'Marginal · passes near ' + who.name] : [0, 'Unstable · crosses ' + who.name + '’s sphere of influence'];
  return worst >= 4 ? [2, 'Stable'] : worst >= 2.6 ? [1, 'Marginal · close to ' + who.name] : [0, 'Unstable · too close to ' + who.name];
}
function dominant(x, y, skip, minM = 0) {
  let best = null, bf = 0;
  for (const h of W.heavy) {
    if (h === skip || h.dead || h.m <= minM) continue;
    const d2 = (h.x - x) ** 2 + (h.y - y) ** 2 + 1, f = h.m / d2; if (f > bf) { bf = f; best = h; }
  }
  return best;
}
function circVel(x, y, p, dir = 1, m = 0) {
  if (!p) return { vx: 0, vy: 0 };
  const dx = x - p.x, dy = y - p.y, d = Math.hypot(dx, dy) || 1, v = Math.sqrt(SET.G * (p.m + m) / d) * dir;
  return { vx: p.vx - dy / d * v, vy: p.vy + dx / d * v };
}
function orbitInfo(b) {
  const p = primaryOf(b.x, b.y, b, b.m); if (!p) return null;
  const rx = b.x - p.x, ry = b.y - p.y, vx = b.vx - p.vx, vy = b.vy - p.vy, r = Math.hypot(rx, ry), v2 = vx * vx + vy * vy;
  const mu = SET.G * (p.m + b.m), E = v2 / 2 - mu / r, h = rx * vy - ry * vx;
  const e = Math.sqrt(Math.max(0, 1 + 2 * E * h * h / (mu * mu)));
  const a = E < 0 ? -mu / (2 * E) : Infinity, period = E < 0 ? TAU * Math.sqrt(a * a * a / mu) : Infinity;
  return { p, r, e, a, period, bound: E < 0, v: Math.sqrt(v2) };
}
function predict(x, y, vx, vy, steps, dt, skip, mass = 0) {
  let H = W.heavy.filter(h => h !== skip && !h.dead);
  if (H.length > 40) H = H.slice().sort((a, c) => c.m - a.m).slice(0, 40);
  const n = H.length, X = new Float64Array(n), Y = new Float64Array(n), VX = new Float64Array(n), VY = new Float64Array(n), M = new Float64Array(n), R = new Float64Array(n), AX = new Float64Array(n), AY = new Float64Array(n);
  const F = new Uint8Array(n), Q = H.map(h => h._s), HR = H.map(h => h._hr ?? Infinity), soi = !SET.pp;
  H.forEach((h, i) => { X[i] = h.x; Y[i] = h.y; VX[i] = h.vx; VY[i] = h.vy; M[i] = h.m; R[i] = h.r; F[i] = h.fixed || h.held ? 1 : 0; });
  const G = SET.G, pts = [x, y]; let ax = 0, ay = 0, hit = null;
  const acc = () => {
    AX.fill(0); AY.fill(0);
    for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) { const dx = X[j] - X[i], dy = Y[j] - Y[i], d2 = dx * dx + dy * dy + EPS2; if (soi && !Q[i] && !Q[j] && d2 > HR[i] * HR[i] && d2 > HR[j] * HR[j]) continue; const inv = G / (d2 * Math.sqrt(d2)); if (!(soi && Q[i] && !Q[j])) { AX[i] += dx * inv * M[j]; AY[i] += dy * inv * M[j]; } if (!(soi && Q[j] && !Q[i])) { AX[j] -= dx * inv * M[i]; AY[j] -= dy * inv * M[i]; } }
    ax = 0; ay = 0; for (let i = 0; i < n; i++) { const dx = X[i] - x, dy = Y[i] - y, d2 = dx * dx + dy * dy + EPS2; if (soi && !Q[i] && (mass < 0 || d2 > HR[i] * HR[i])) continue; const inv = G * M[i] / (d2 * Math.sqrt(d2)); ax += dx * inv; ay += dy * inv; }
  };
  acc();
  const every = Math.max(1, Math.round(steps / 300));
  for (let s = 0; s < steps; s++) {
    const oax = ax, oay = ay, OAX = AX.slice(), OAY = AY.slice();
    x += vx * dt + .5 * ax * dt * dt; y += vy * dt + .5 * ay * dt * dt;
    for (let i = 0; i < n; i++) { if (F[i]) continue; X[i] += VX[i] * dt + .5 * AX[i] * dt * dt; Y[i] += VY[i] * dt + .5 * AY[i] * dt * dt; }
    acc();
    vx += .5 * (oax + ax) * dt; vy += .5 * (oay + ay) * dt;
    for (let i = 0; i < n; i++) { if (F[i]) continue; VX[i] += .5 * (OAX[i] + AX[i]) * dt; VY[i] += .5 * (OAY[i] + AY[i]) * dt; }
    if (s % every === 0) pts.push(x, y);
    for (let i = 0; i < n; i++) { const dx = X[i] - x, dy = Y[i] - y; if (dx * dx + dy * dy < R[i] * R[i]) { hit = { x, y }; break; } }
    if (hit) { pts.push(x, y); break; }
  }
  return { pts, hit };
}

/* ================= per-frame body upkeep ================= */
function tickBodies(dt, trailMin) {
  const climateOn = SET.climate && SET.evo && W.lights.length > 0;
  W.climN = (W.climN || 0) + 1; const doClim = climateOn && W.climN % 20 === 0;
  for (const b of W.bodies) {
    b.rot += b.spin * dt; b.age += dt;
    if (SET.aging && SET.evo && dt > 0 && TYPES[b.type].life && b.age > TYPES[b.type].life * YEAR && !b.dead) ageStar(b);
    if (b.heat > 0) b.heat = Math.max(0, b.heat - dt * .0025);
    if (b.feed > 0) b.feed = Math.max(0, b.feed - dt * .004);
    if (SET.trails && dt > 0) {
      const T = TYPES[b.type];
      if (!T.mini && !T.bolt && !T.worm && !b.fixed && (b._h || T.ship || W.bodies.length < 150)) {
        const tr = b.trail, l = tr[tr.length - 1];
        if (!l || (b.x - l[0]) ** 2 + (b.y - l[1]) ** 2 > trailMin * trailMin) { tr.push([b.x, b.y]); if (tr.length > SET.trailLen) tr.splice(0, tr.length - SET.trailLen); }
      }
    }
    if (doClim && PLANETS.has(b.type)) climate(b, dt * 20);
    if (TYPES[b.type].comet && dt > 0 && Math.random() < .25) {
      const f = fluxAt(b.x, b.y); if (f > .05) { const s = W.lights[0], a = Math.atan2(b.y - s.y, b.x - s.x); burst(b.x, b.y, [200, 230, 255], 1, .3 + Math.min(1, f) * .5, { k: 'glow', dir: a, spread: .25, life: 50, size: 1.2, vx: b.vx * .9, vy: b.vy * .9, dr: 1 }); }
    }
  }
}
function climate(b, dt) {
  const T = tempAt(b.x, b.y, b), t = b.type; let n = null, why = '';
  if (t === 'ocean' && T < 240) { n = 'ice'; why = 'froze solid'; }
  else if (t === 'ice' && T > 300) { n = 'ocean'; why = 'thawed into an ocean world'; }
  else if (t === 'terran' && T > 390) { n = 'desert'; why = 'boiled its oceans away'; }
  else if (t === 'terran' && T < 215) { n = 'ice'; why = 'froze over'; }
  else if ((t === 'desert' || t === 'rocky' || t === 'toxic') && T > 900) { n = 'lava'; why = 'melted into a lava world'; }
  else if (t === 'lava' && T < 160 && b.heat <= 0) { n = 'rocky'; why = 'cooled into solid rock'; }
  if (!n) { b.cl = 0; return; }
  b.cl += dt; if (b.cl < 700) return;
  b.cl = 0; setType(b, n); flash(b.x, b.y, b.r * 3, [255, 255, 255], 30); emit('climate', { b, why });
}

/* ================= save / load ================= */
const r2 = v => Math.round(v * 100) / 100, r5 = v => Math.round(v * 1e5) / 1e5;
function serWorld() {
  return {
    v: 2, time: r2(W.time), nid: W.nid, grpN: W.grpN, script: W.script,
    bodies: W.bodies.filter(b => !b.dead && TYPES[b.type] && !TYPES[b.type].bolt).map(b => {
      const o = { id: b.id, t: b.type, n: b.name, x: r2(b.x), y: r2(b.y), vx: r5(b.vx), vy: r5(b.vy), m: r5(b.m), s: b.seed, h: r2(b.hue), sp: r5(b.spin), ro: r2(b.rot) };
      if (b.fixed && !TYPES[b.type].worm) o.f = 1; if (b.user) o.u = 1; if (b.link) o.l = b.link; if (b.col) o.c = b.col.map(Math.round);
      if (b.rings && !TYPES[b.type].rings) o.rg = b.rings; else if (!b.rings && TYPES[b.type].rings) o.rg = 0;
      if (b.heat) o.ht = r2(b.heat); if (b.ang) o.a = r2(b.ang); if (b.grp && b.grpT > W.time) { o.g = b.grp; o.gt = r2(b.grpT); } if (b.foe) o.fo = 1; if (b.age) o.ag = Math.round(b.age); if (b.rs && b.rs !== 1) o.rs = r2(b.rs);
      return o;
    })
  };
}
function loadWorld(d) {
  W.bodies = []; W.map.clear(); W.parts = []; W.fx = []; W.sorted = []; W.heavy = []; W.worms = [];
  W.time = d.time || 0; W.nid = d.nid || 1; W.grpN = d.grpN || 1; W.script = d.script || null;
  for (const o of d.bodies || []) {
    if (!TYPES[o.t]) continue;
    const opts = { id: o.id, name: o.n, m: o.m, seed: o.s, hue: o.h, spin: o.sp, rot: o.ro, fixed: !!o.f, user: !!o.u, link: o.l, col: o.c, heat: o.ht, ang: o.a, foe: !!o.fo, age: o.ag, rs: o.rs };
    if (o.rg !== undefined) opts.rings = o.rg || false;
    if ((d.v || 1) < 2 && GIANTS.has(o.t) && !o.rs) opts.rs = GIANT_RS;   // giants got lighter (same size) in v2
    const b = makeBody(o.t, o.x, o.y, o.vx, o.vy, opts);
    if (o.g) { b.grp = o.g; b.grpT = o.gt; }
    addBody(b);
  }
  computeAcc(); updateLights();
}

/* ================= stellar life cycle ================= */
// The next stage of a star's life: protostars ignite, Sun-like stars swell into red giants and then shed a
// planetary nebula around a white dwarf, massive stars become red supergiants and end in a supernova.
function ageStar(b) {
  const t = b.type, m = b.m;
  if (t === 'protostar') return starStage(b, m < 4500 ? 'red' : m < 6500 ? 'orange' : m < 15000 ? 'yellow' : 'blue', 'born');
  if (t === 'orange' || t === 'yellow') return starStage(b, 'redgiant', 'giant');
  if (t === 'blue') return starStage(b, 'supergiant', 'supergiant');
  if (t === 'redgiant') return nebula(b);
  if (t === 'supergiant') { supernova(b, 'core'); return true; }
  return false;
}
function starStage(b, n, ev) {
  const from = b.type; setType(b, n); b.age = 0; const col = hueRot(TYPES[n].col, b.hue);
  flash(b.x, b.y, b.r * 2.5, col, 60); shock(b.x, b.y, b.r * 2.2, col, 90, 2.5); W.shake += 6;
  if (ev === 'born') burst(b.x, b.y, col, 160, 3, { k: 'glow', hot: true, life: 90, size: 2.5 });
  emit('evolve', { b, from, to: n, ev });
  return true;
}
function nebula(b) {
  const T = TYPES[b.type], col = hueRot(T.col, b.hue), x = b.x, y = b.y, r = b.r;
  kill(b);
  const wd = addBody(makeBody('white', x, y, b.vx, b.vy, { m: b.m * .6, name: b.name, hue: 0 }));
  const cols = [[110, 215, 255], [255, 110, 170], [150, 255, 205], [255, 190, 120]];
  for (let i = 0; i < 380; i++) {
    const a = rand(0, TAU), s = rand(.7, 1.8), c = mixc(pick(cols), col, .15), d = r * rand(.85, 1);
    addPart({ k: 'glow', x: x + Math.cos(a) * d, y: y + Math.sin(a) * d, vx: b.vx + Math.cos(a) * s, vy: b.vy + Math.sin(a) * s, life: 0, max: rand(280, 480), s: r * rand(.025, .05), col: c, g: false, dr: .996, grow: r * .00012 });
  }
  shock(x, y, r * 3, [170, 225, 255], 150, 3); flash(x, y, r * 2.5, [210, 240, 255], 50); W.shake += 8;
  emit('nebula', { b, wd });
  return true;
}
