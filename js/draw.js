'use strict';
/* ================= canvas & camera ================= */
const cv = $('#cv'), ctx = cv.getContext('2d');
let VW = 0, VH = 0, DPR = 1, RT = 0, texBudget = 3;
const cam = { x: 0, y: 0, z: .5, tx: 0, ty: 0, tz: .5, follow: 0, sx: 0, sy: 0 };
const w2s = (x, y) => [(x - cam.x) * cam.z + VW / 2 + cam.sx, (y - cam.y) * cam.z + VH / 2 + cam.sy];
const s2w = (x, y) => [(x - VW / 2 - cam.sx) / cam.z + cam.x, (y - VH / 2 - cam.sy) / cam.z + cam.y];
const DEF_LIGHT = { a: -2.25, i: .9, c: [255, 250, 240] };
function resize() {
  DPR = Math.min(SET.quality === 0 ? 1 : 2, window.devicePixelRatio || 1);
  VW = window.innerWidth; VH = window.innerHeight;
  cv.width = Math.round(VW * DPR); cv.height = Math.round(VH * DPR);
}

/* ================= sprite caches ================= */
const glowCache = new Map(), puffCache = new Map();
const ckey = c => ((c[0] >> 4) << 8) | ((c[1] >> 4) << 4) | (c[2] >> 4);
function glowSprite(col) {
  const k = ckey(col); let s = glowCache.get(k);
  if (!s) {
    s = mkCanvas(64, 64); const g = s.getContext('2d'), gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(.16, rgb(col, .95)); gr.addColorStop(.45, rgb(col, .28)); gr.addColorStop(1, rgb(col, 0));
    g.fillStyle = gr; g.fillRect(0, 0, 64, 64); glowCache.set(k, s);
  }
  return s;
}
function puffSprite(col) {
  const k = ckey(col); let s = puffCache.get(k);
  if (!s) {
    s = mkCanvas(64, 64); const g = s.getContext('2d');
    const gr = g.createRadialGradient(24, 22, 2, 32, 32, 30);
    gr.addColorStop(0, rgb(shade(col, 1.45))); gr.addColorStop(.5, rgb(col)); gr.addColorStop(.92, rgb(shade(col, .55))); gr.addColorStop(1, rgb(shade(col, .5), 0));
    g.fillStyle = gr; g.beginPath(); g.arc(32, 32, 30, 0, TAU); g.fill();
    g.fillStyle = 'rgba(255,255,255,.45)'; g.beginPath(); g.ellipse(23, 21, 8, 5, -.6, 0, TAU); g.fill();
    puffCache.set(k, s);
  }
  return s;
}

/* ================= background ================= */
const BG = { tiles: [], neb: null, tw: [] };
function buildBG() {
  const T = 1024, pal = [[255, 255, 255], [200, 220, 255], [255, 232, 205], [255, 214, 186], [186, 208, 255]];
  const specs = [{ n: 1300, s: [.3, .8], a: [.2, .55], p: .012, z: 0 }, { n: 340, s: [.55, 1.2], a: [.4, .8], p: .035, z: .05 }, { n: 80, s: [.9, 1.8], a: [.7, 1], p: .08, z: .1, glow: true }];
  BG.tiles = specs.map(sp => {
    const c = mkCanvas(T, T), g = c.getContext('2d');
    for (let i = 0; i < sp.n; i++) {
      const x = Math.random() * T, y = Math.random() * T, r = rand(sp.s[0], sp.s[1]), a = rand(sp.a[0], sp.a[1]), col = pick(pal);
      if (sp.glow) { const gr = g.createRadialGradient(x, y, 0, x, y, r * 6); gr.addColorStop(0, rgb(col, a * .5)); gr.addColorStop(1, rgb(col, 0)); g.fillStyle = gr; g.fillRect(x - r * 6, y - r * 6, r * 12, r * 12); }
      g.fillStyle = rgb(col, a); g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill();
    }
    return Object.assign({ c }, sp);
  });
  for (let i = 0; i < 46; i++) BG.tw.push([Math.random() * T, Math.random() * T, rand(1, 2.2), Math.random() * TAU, rand(.6, 1.8), pick(pal)]);
  const N = mkCanvas(512, 512), g = N.getContext('2d'), cols = [[30, 96, 150], [150, 56, 104], [24, 120, 128], [60, 70, 160], [168, 86, 64]];
  for (let i = 0; i < 46; i++) {
    const x = rand(0, 512), y = rand(0, 512), r = rand(40, 180), c = pick(cols), a = rand(.025, .085);
    for (const dx of [-512, 0, 512]) for (const dy of [-512, 0, 512]) {
      const gr = g.createRadialGradient(x + dx, y + dy, 0, x + dx, y + dy, r); gr.addColorStop(0, rgb(c, a)); gr.addColorStop(1, rgb(c, 0));
      g.fillStyle = gr; g.fillRect(x + dx - r, y + dy - r, r * 2, r * 2);
    }
  }
  BG.neb = N;
}
function tileDraw(c, img, sc, ox, oy) {
  const w = img.width * sc, h = img.height * sc, x0 = ((ox % w) + w) % w - w, y0 = ((oy % h) + h) % h - h;
  for (let x = x0; x < VW; x += w) for (let y = y0; y < VH; y += h) c.drawImage(img, x, y, w + .5, h + .5);
}
function drawBackground(c) {
  c.fillStyle = '#04060d'; c.fillRect(0, 0, VW, VH);
  tileDraw(c, BG.neb, 2.4, -cam.x * .006, -cam.y * .006);
  BG.tiles.forEach((t, i) => {
    const sc = Math.pow(cam.z, t.z), ox = -cam.x * t.p, oy = -cam.y * t.p; tileDraw(c, t.c, sc, ox, oy);
    if (i === 2) {
      const w = 1024 * sc, x0 = ((ox % w) + w) % w - w, y0 = ((oy % w) + w) % w - w;
      c.globalCompositeOperation = 'lighter';
      for (const s of BG.tw) {
        const a = .5 + .5 * Math.sin(RT * .001 * s[4] + s[3]); if (a < .3) continue;
        for (let x = x0; x < VW; x += w) for (let y = y0; y < VH; y += w) {
          const px = x + s[0] * sc, py = y + s[1] * sc; if (px < -10 || py < -10 || px > VW + 10 || py > VH + 10) continue;
          const z = s[2] * 3 * a; c.globalAlpha = a; c.drawImage(glowSprite(s[5]), px - z * 2, py - z * 2, z * 4, z * 4);
          c.fillStyle = rgb(s[5], a * .6); c.fillRect(px - z * 2.2, py - .5, z * 4.4, 1); c.fillRect(px - .5, py - z * 2.2, 1, z * 4.4);
        }
      }
      c.globalAlpha = 1; c.globalCompositeOperation = 'source-over';
    }
  });
}

/* ================= spacetime grid & zones & trails ================= */
function niceStep(v) { const p = Math.pow(10, Math.floor(Math.log10(v))), f = v / p; return (f < 1.5 ? 1 : f < 3.5 ? 2 : f < 7.5 ? 5 : 10) * p; }
function drawGrid(c) {
  const H = W.heavy.filter(h => !h.dead).sort((a, b) => b.m - a.m).slice(0, 14), G = SET.G;
  const rip = W.fx.filter(f => f.k === 'ripple');
  const step = niceStep(46 / cam.z), sub = step / 3;
  const [x0, y0] = s2w(-60, -60), [x1, y1] = s2w(VW + 60, VH + 60);
  const disp = (x, y) => {
    let ox = 0, oy = 0;
    for (const h of H) { const dx = h.x - x, dy = h.y - y, d2 = dx * dx + dy * dy, s = 1.62 * G * h.m / (d2 + h.r * h.r * 4), f = s / (1 + s); ox += dx * f; oy += dy * f; }
    for (const r of rip) {
      const k = r.t / r.dur, dx = x - r.x, dy = y - r.y, d = Math.hypot(dx, dy) + .01, rr = k * 3000, wv = 90;
      const a = 40 * (1 - k) * Math.exp(-(((d - rr) / (wv * 2)) ** 2)) * Math.sin((d - rr) / wv * 3); ox += dx / d * a; oy += dy / d * a;
    }
    return w2s(x + ox, y + oy);
  };
  c.lineWidth = 1; c.strokeStyle = 'rgba(108,196,255,.17)';
  const gx0 = Math.floor(x0 / step) * step, gy0 = Math.floor(y0 / step) * step;
  c.beginPath();
  for (let gx = gx0; gx <= x1; gx += step) { let first = true; for (let gy = gy0; gy <= y1 + sub; gy += sub) { const p = disp(gx, gy); if (first) { c.moveTo(p[0], p[1]); first = false; } else c.lineTo(p[0], p[1]); } }
  for (let gy = gy0; gy <= y1; gy += step) { let first = true; for (let gx = gx0; gx <= x1 + sub; gx += sub) { const p = disp(gx, gy); if (first) { c.moveTo(p[0], p[1]); first = false; } else c.lineTo(p[0], p[1]); } }
  c.stroke();
  for (const h of H) {
    const [sx, sy] = w2s(h.x, h.y), R = Math.min(600, Math.sqrt(h.m) * 3.2 * cam.z + h.r * cam.z * 2); if (R < 6) continue;
    const g = c.createRadialGradient(sx, sy, h.r * cam.z, sx, sy, R); g.addColorStop(0, 'rgba(0,0,8,.45)'); g.addColorStop(1, 'rgba(0,0,8,0)');
    c.fillStyle = g; c.beginPath(); c.arc(sx, sy, R, 0, TAU); c.fill();
  }
}
function drawZones(c) {
  c.font = '500 13px Inter, sans-serif'; c.textAlign = 'center';
  for (const s of W.lights) {
    const [a, b] = hzOf(s), [sx, sy] = w2s(s.x, s.y), ra = a * cam.z, rb = b * cam.z; if (rb < 6) continue;
    c.fillStyle = 'rgba(107,227,138,.075)'; c.beginPath(); c.arc(sx, sy, rb, 0, TAU); c.arc(sx, sy, ra, 0, TAU, true); c.fill();
    c.strokeStyle = 'rgba(107,227,138,.4)'; c.lineWidth = 1.2; c.setLineDash([6, 8]);
    c.beginPath(); c.arc(sx, sy, ra, 0, TAU); c.stroke(); c.beginPath(); c.arc(sx, sy, rb, 0, TAU); c.stroke(); c.setLineDash([]);
    if (rb - ra > 16) { c.fillStyle = 'rgba(140,240,165,.85)'; c.fillText('Habitable zone', sx, sy - (ra + rb) / 2 + 4); }
  }
  // spheres of influence: inside one, a body orbits the planet; outside, it belongs to the star
  c.font = '500 11px Inter, sans-serif'; let n = 0;
  for (const p of W.heavy) {
    if (p.dead || p._s || p.m < 1 || ++n > 80) continue;
    const h = hillOf(p); if (!h || !TYPES[h.q.type].stellar) continue;
    const [sx, sy] = w2s(p.x, p.y), R = h.r * cam.z; if (R < 10 || sx + R < 0 || sy + R < 0 || sx - R > VW || sy - R > VH) continue;
    c.strokeStyle = 'rgba(108,196,255,.3)'; c.lineWidth = 1; c.setLineDash([3, 6]); c.beginPath(); c.arc(sx, sy, R, 0, TAU); c.stroke(); c.setLineDash([]);
    c.fillStyle = 'rgba(108,196,255,.06)'; c.beginPath(); c.arc(sx, sy, R, 0, TAU); c.fill();
    if (R > 70) { c.fillStyle = 'rgba(150,210,255,.7)'; c.fillText('Sphere of influence', sx, sy - R - 6); }
  }
}
function drawTrails(c) {
  c.lineCap = 'round'; c.lineJoin = 'round';
  const z = cam.z;
  for (const b of W.bodies) {
    const tr = b.trail, n = tr.length; if (n < 2 || b.dead) continue;
    const T = TYPES[b.type], col = T.stellar && !T.planetLook ? hueRot(T.col, b.hue) : shade(bodyColor(b), 1.35);
    c.lineWidth = clamp(b.r * z * .22, 1, 3);
    const seg = 6;
    for (let k = 0; k < seg; k++) {
      const i0 = Math.floor(n * k / seg), i1 = k === seg - 1 ? n : Math.floor(n * (k + 1) / seg) + 1;
      c.strokeStyle = rgb(col, (k + 1) / seg * .5); c.beginPath(); let pen = false;
      for (let i = i0; i < Math.min(i1, n); i++) {
        const p = tr[i]; if (!p) { pen = false; continue; }
        const x = (p[0] - cam.x) * z + VW / 2 + cam.sx, y = (p[1] - cam.y) * z + VH / 2 + cam.sy;
        if (pen) c.lineTo(x, y); else { c.moveTo(x, y); pen = true; }
      }
      if (k === seg - 1 && pen) { const [x, y] = w2s(b.x, b.y); c.lineTo(x, y); }
      c.stroke();
    }
  }
}

/* ================= lighting ================= */
function lightFor(b) {
  const L = W.lights; if (!L.length) return DEF_LIGHT;
  let best = null, bf = 0, sum = 0;
  for (const s of L) { if (s === b) continue; const dx = s.x - b.x, dy = s.y - b.y, f = lumOf(s) * FLUX0 / (dx * dx + dy * dy + 1); sum += f; if (f > bf) { bf = f; best = s; } }
  if (!best) return DEF_LIGHT;
  return { a: Math.atan2(best.y - b.y, best.x - b.x), i: .42 + .6 * clamp(Math.sqrt(Math.sqrt(sum)), 0, 1.1), c: hueRot(TYPES[best.type].col, best.hue) };
}
function ensureTex(b) {
  if (b.tex || b.texBusy) return;
  if (texBudget <= 0) return;
  texBudget--; b.texBusy = true;
  try { b.tex = genTex(b); } catch (e) { b.tex = null; }
  b.texBusy = false; if (!b.tex) b.tex = { none: true };
}

/* ================= body painters ================= */
function sphereTex(c, t, sx, sy, sr, rot) {
  const n = clamp(Math.round(sr / 3), 3, 16) * 2, W2 = t.width / 2, H = t.height;
  const r0 = (((rot / TAU) % 1) + 1) % 1 * W2;
  for (let i = 0; i < n; i++) {
    const x0 = -sr + 2 * sr * i / n, x1 = -sr + 2 * sr * (i + 1) / n;
    const l0 = Math.asin(clamp(x0 / sr, -1, 1)), l1 = Math.asin(clamp(x1 / sr, -1, 1));
    const u0 = (r0 + (l0 + Math.PI / 2) / TAU * W2) % W2, sw = Math.max(.05, (l1 - l0) / TAU * W2);
    const xi = Math.min(Math.abs(x0), Math.abs(x1)), hh = Math.sqrt(Math.max(0, sr * sr - xi * xi));
    c.drawImage(t, u0, 0, sw, H, sx + x0 - .4, sy - hh, x1 - x0 + 1.2, hh * 2);
  }
}
function bodyPath(c, b, sx, sy, sr) {
  c.beginPath();
  if (!b.shape) { c.arc(sx, sy, sr, 0, TAU); return; }
  const s = b.shape, n = s.length, pts = [];
  for (let i = 0; i < n; i++) { const a = b.rot + i / n * TAU; pts.push([sx + Math.cos(a) * sr * s[i], sy + Math.sin(a) * sr * s[i]]); }
  const m = (p, q) => [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2];
  let st = m(pts[n - 1], pts[0]); c.moveTo(st[0], st[1]);
  for (let i = 0; i < n; i++) { const p = pts[i], q = m(p, pts[(i + 1) % n]); c.quadraticCurveTo(p[0], p[1], q[0], q[1]); }
  c.closePath();
}
function drawRings(c, b, sx, sy, sr, front, li) {
  const R = b.rings; c.save(); c.translate(sx, sy); c.rotate(R.ang); c.scale(1, R.tilt);
  c.beginPath(); if (front) c.rect(-sr * 3, 0, sr * 6, sr * 3.5); else c.rect(-sr * 3, -sr * 3.5, sr * 6, sr * 3.5); c.clip();
  const ri = sr * R.inner, ro = sr * R.outer, g = c.createRadialGradient(0, 0, ri, 0, 0, ro), k = .45 + .55 * Math.min(1, li);
  for (const s of R.bands) g.addColorStop(s[0], rgb(s[1], s[2] * k));
  c.fillStyle = g; c.beginPath(); c.arc(0, 0, ro, 0, TAU); c.arc(0, 0, ri, 0, TAU, true); c.fill();
  c.restore();
}
function drawPlanet(c, b, sx, sy, sr, L) {
  const T = TYPES[b.type], base = bodyColor(b), li = L.i, lx = Math.cos(L.a), ly = Math.sin(L.a);
  if (sr < 2.2) { c.fillStyle = rgb(shade(base, .55 + .45 * Math.min(1, li))); c.beginPath(); c.arc(sx, sy, Math.max(sr, .9), 0, TAU); c.fill(); return; }
  const atmo = T.atmo && sr > 3 ? hueRot(T.atmo, b.hue) : null;
  if (atmo) {
    const g = c.createRadialGradient(sx + lx * sr * .12, sy + ly * sr * .12, sr * .9, sx, sy, sr * 1.34);
    g.addColorStop(0, rgb(atmo, T.atmoA * li)); g.addColorStop(1, rgb(atmo, 0)); c.fillStyle = g; c.beginPath(); c.arc(sx, sy, sr * 1.36, 0, TAU); c.fill();
  }
  if (b.rings && sr > 2.5) drawRings(c, b, sx, sy, sr, 0, li);
  c.save(); bodyPath(c, b, sx, sy, sr); c.clip();
  let texd = false;
  if (T.tex && sr >= 4.5) { ensureTex(b); if (b.tex && b.tex.base) { sphereTex(c, b.tex.base, sx, sy, sr, b.rot); if (b.tex.clouds) sphereTex(c, b.tex.clouds, sx, sy, sr, b.rot * 1.35 + 1); texd = true; } }
  if (!texd) {
    c.fillStyle = rgb(base); c.fillRect(sx - sr * 1.3, sy - sr * 1.3, sr * 2.6, sr * 2.6);
    if (b.crat && sr > 3) for (const k of b.crat) {
      const a = k[0] + b.rot, x = sx + Math.cos(a) * k[1] * sr, y = sy + Math.sin(a) * k[1] * sr, r = k[2] * sr;
      c.fillStyle = rgb(shade(base, .68)); c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill();
      c.fillStyle = rgb(shade(base, .9)); c.beginPath(); c.arc(x - lx * r * .3, y - ly * r * .3, r * .78, 0, TAU); c.fill();
    }
  }
  const dk = .5 + .4 * Math.min(1, li);
  let g = c.createRadialGradient(sx + lx * sr * .5, sy + ly * sr * .5, 0, sx + lx * sr * .16, sy + ly * sr * .16, sr * 1.24);
  g.addColorStop(0, `rgba(255,250,236,${(.2 * li).toFixed(3)})`); g.addColorStop(.36, 'rgba(0,0,0,0)');
  g.addColorStop(.74, `rgba(6,8,26,${(dk * .55).toFixed(3)})`); g.addColorStop(1, `rgba(4,6,20,${dk.toFixed(3)})`);
  c.fillStyle = g; c.fillRect(sx - sr * 1.3, sy - sr * 1.3, sr * 2.6, sr * 2.6);
  if (L.c && li > .5) {
    g = c.createRadialGradient(sx + lx * sr * .6, sy + ly * sr * .6, 0, sx + lx * sr * .6, sy + ly * sr * .6, sr * 1.1);
    g.addColorStop(0, rgb(L.c, .16 * Math.min(1, li))); g.addColorStop(1, rgb(L.c, 0)); c.fillStyle = g; c.fillRect(sx - sr * 1.3, sy - sr * 1.3, sr * 2.6, sr * 2.6);
  }
  const rim = mixc(shade(base, 1.5), [130, 170, 255], .45);
  g = c.createRadialGradient(sx + lx * sr * .14, sy + ly * sr * .14, sr * .78, sx + lx * sr * .14, sy + ly * sr * .14, sr * 1.12);
  g.addColorStop(0, rgb(rim, 0)); g.addColorStop(1, rgb(rim, .42)); c.fillStyle = g; c.fillRect(sx - sr * 1.3, sy - sr * 1.3, sr * 2.6, sr * 2.6);
  if (atmo) {
    g = c.createRadialGradient(sx - lx * sr * .2, sy - ly * sr * .2, sr * .72, sx - lx * sr * .2, sy - ly * sr * .2, sr * 1.06);
    g.addColorStop(0, rgb(atmo, 0)); g.addColorStop(1, rgb(atmo, .5 * li)); c.fillStyle = g; c.fillRect(sx - sr * 1.3, sy - sr * 1.3, sr * 2.6, sr * 2.6);
  }
  if (b.tex && b.tex.glow) {
    c.globalCompositeOperation = 'lighter'; c.globalAlpha *= .8 + .2 * Math.sin(RT * .002 + b.seed);
    sphereTex(c, b.tex.glow, sx, sy, sr, b.rot); c.globalAlpha = c._a || 1; c.globalCompositeOperation = 'source-over';
  }
  if (b.heat > .02) {
    c.globalCompositeOperation = 'lighter'; g = c.createRadialGradient(sx, sy, 0, sx, sy, sr);
    const h = Math.min(1, b.heat); g.addColorStop(0, `rgba(255,150,60,${(h * .55).toFixed(3)})`); g.addColorStop(1, `rgba(255,70,20,${(h * .75).toFixed(3)})`);
    c.fillStyle = g; c.fillRect(sx - sr * 1.3, sy - sr * 1.3, sr * 2.6, sr * 2.6); c.globalCompositeOperation = 'source-over';
  }
  c.restore();
  if (sr > 3) { c.lineWidth = Math.max(1, sr * .045); c.strokeStyle = rgb(shade(base, .32), .6); bodyPath(c, b, sx, sy, sr); c.stroke(); }
  if (sr > 3.5) {
    c.save(); c.translate(sx + lx * sr * .42, sy + ly * sr * .42); c.rotate(L.a); c.scale(.6, 1);
    g = c.createRadialGradient(0, 0, 0, 0, 0, sr * .36); g.addColorStop(0, `rgba(255,255,255,${(.72 * Math.min(1.1, li)).toFixed(3)})`); g.addColorStop(1, 'rgba(255,255,255,0)');
    c.fillStyle = g; c.beginPath(); c.arc(0, 0, sr * .36, 0, TAU); c.fill(); c.restore();
    const hx = sx + Math.cos(L.a - .35) * sr * .6, hy = sy + Math.sin(L.a - .35) * sr * .6;
    c.fillStyle = `rgba(255,255,255,${(.7 * Math.min(1, li)).toFixed(3)})`; c.beginPath(); c.arc(hx, hy, Math.max(.8, sr * .07), 0, TAU); c.fill();
  }
  if (b.rings && sr > 2.5) drawRings(c, b, sx, sy, sr, 1, li);
  if (b.heat > .3 && sr > 3) { c.globalCompositeOperation = 'lighter'; const g2 = c.createRadialGradient(sx, sy, sr * .9, sx, sy, sr * 1.6); g2.addColorStop(0, `rgba(255,120,40,${(Math.min(1, b.heat) * .35).toFixed(3)})`); g2.addColorStop(1, 'rgba(255,80,20,0)'); c.fillStyle = g2; c.beginPath(); c.arc(sx, sy, sr * 1.6, 0, TAU); c.fill(); c.globalCompositeOperation = 'source-over'; }
}
function drawStarGlow(c, b, sx, sy, sr, col, T) {
  const lum = lumOf(b), gr = sr * (2 + Math.log10(1 + lum * 10) * 1.3) + 10;
  c.globalCompositeOperation = 'lighter';
  let g = c.createRadialGradient(sx, sy, sr * .5, sx, sy, gr);
  g.addColorStop(0, rgb(col, .55)); g.addColorStop(.3, rgb(col, .2)); g.addColorStop(1, rgb(col, 0));
  c.fillStyle = g; c.beginPath(); c.arc(sx, sy, gr, 0, TAU); c.fill();
  if (sr < 16) {
    const L = gr * 2.2 * (sr < 3 ? 1.2 : 1);
    for (const a of [0, Math.PI / 2]) {
      c.save(); c.translate(sx, sy); c.rotate(a + .2);
      g = c.createLinearGradient(-L, 0, L, 0); g.addColorStop(0, rgb(col, 0)); g.addColorStop(.5, rgb(shade(col, 1.4), .55)); g.addColorStop(1, rgb(col, 0));
      c.fillStyle = g; c.fillRect(-L, -.8, L * 2, 1.6); c.restore();
    }
  }
  c.globalCompositeOperation = 'source-over';
}
// A protostar's dusty disk, drawn in two halves around the star so the near side passes in front of it.
function protoDisk(c, b, sx, sy, sr, front) {
  const tilt = .32, R = sr * 3.6, a0 = (b.seed % 100) / 100 * .5 - .25;
  c.save(); c.translate(sx, sy); c.rotate(a0); c.scale(1, tilt);
  c.beginPath(); if (front) c.rect(-R - 2, 0, R * 2 + 4, R + 2); else c.rect(-R - 2, -R - 2, R * 2 + 4, R + 2); c.clip();
  const g = c.createRadialGradient(0, 0, sr * .9, 0, 0, R);
  g.addColorStop(0, 'rgba(255,190,120,.85)'); g.addColorStop(.25, 'rgba(214,120,70,.7)'); g.addColorStop(.6, 'rgba(120,70,60,.55)'); g.addColorStop(1, 'rgba(60,40,50,0)');
  c.fillStyle = g; c.beginPath(); c.arc(0, 0, R, 0, TAU); c.arc(0, 0, sr * .9, 0, TAU, true); c.fill('evenodd');
  c.strokeStyle = 'rgba(40,20,30,.35)'; c.lineWidth = sr * .05;
  for (const f of [.45, .62, .8]) { c.beginPath(); c.arc(0, 0, R * f, 0, TAU); c.stroke(); }
  c.restore();
}
function protoJets(c, b, sx, sy, sr, col) {
  const a0 = (b.seed % 100) / 100 * .5 - .25 + Math.PI / 2, L = sr * (8 + Math.sin(RT * .003 + b.seed) * 1.2);
  c.globalCompositeOperation = 'lighter';
  for (const s of [0, Math.PI]) {
    c.save(); c.translate(sx, sy); c.rotate(a0 + s);
    const g = c.createLinearGradient(0, 0, L, 0); g.addColorStop(0, rgb(shade(col, 1.4), .75)); g.addColorStop(.4, 'rgba(150,200,255,.35)'); g.addColorStop(1, 'rgba(120,170,255,0)');
    c.fillStyle = g; c.beginPath(); c.moveTo(sr * .3, -sr * .18); c.lineTo(L, -sr * .55); c.lineTo(L, sr * .55); c.lineTo(sr * .3, sr * .18); c.fill();
    for (let k = 1; k <= 3; k++) { const x = ((RT * .0004 * (1 + k * .3) + k * .31 + b.seed * .01) % 1) * L; c.fillStyle = `rgba(200,225,255,${.22 * (1 - x / L)})`; c.beginPath(); c.ellipse(x, 0, sr * .28, sr * .12 + x / L * sr * .3, 0, 0, TAU); c.fill(); }
    c.restore();
  }
  c.globalCompositeOperation = 'source-over';
}
// A magnetar's field: dipole loops anchored at the poles, flickering, with an occasional flare along one of them.
function magnetarField(c, b, sx, sy, sr, col) {
  const R = Math.max(10, sr * 9), a0 = b.rot * 3;
  c.globalCompositeOperation = 'lighter'; c.lineCap = 'round';
  for (let i = 0; i < 6; i++) {
    const side = i % 2 ? 1 : -1, w = R * (.45 + (i >> 1) * .28), fl = .5 + .5 * Math.sin(RT * .004 + i * 1.7 + b.seed);
    c.save(); c.translate(sx, sy); c.rotate(a0 + side * .12); c.strokeStyle = rgb(col, .18 + .32 * fl); c.lineWidth = Math.max(1, sr * .35) * (.6 + fl * .6);
    c.beginPath(); c.ellipse(side * w * .5, 0, w * .5, w * .32, 0, 0, TAU); c.stroke(); c.restore();
  }
  const ph = (RT * .0006 + b.seed * .1) % 1;
  if (ph < .18) { const k = ph / .18, w = R * 1.2; c.save(); c.translate(sx, sy); c.rotate(a0); c.strokeStyle = `rgba(255,220,255,${.9 * (1 - k)})`; c.lineWidth = Math.max(1.5, sr * .7);
    c.beginPath(); c.ellipse(w * .5, 0, w * .5, w * .32, 0, Math.PI * (1 - k), Math.PI * (1 - k) + 1.2); c.stroke(); c.restore(); }
  c.globalCompositeOperation = 'source-over';
}
function drawStar(c, b, sx, sy, sr) {
  const T = TYPES[b.type], col = hueRot(T.col, b.hue);
  if (T.proto && sr > 1.5) { protoJets(c, b, sx, sy, sr, col); protoDisk(c, b, sx, sy, sr, false); }
  drawStarGlow(c, b, sx, sy, sr, col, T);
  if (T.magnetar && sr * 9 > 6) magnetarField(c, b, sx, sy, sr, col);
  if (T.pulsar && sr * 40 > 6) {
    c.globalCompositeOperation = 'lighter';
    const a = b.rot * 14, len = Math.max(60, sr * 60);
    for (const s of [0, Math.PI]) {
      c.save(); c.translate(sx, sy); c.rotate(a + s);
      const g = c.createLinearGradient(0, 0, len, 0); g.addColorStop(0, rgb(col, .7)); g.addColorStop(1, rgb(col, 0));
      c.fillStyle = g; c.beginPath(); c.moveTo(0, -sr * .5); c.lineTo(len, -len * .07); c.lineTo(len, len * .07); c.lineTo(0, sr * .5); c.fill(); c.restore();
    }
    c.globalCompositeOperation = 'source-over';
  }
  if (sr < 1.4) { c.fillStyle = rgb(shade(col, 1.6)); c.beginPath(); c.arc(sx, sy, 1.4, 0, TAU); c.fill(); return; }
  if (sr > 8 && !T.compact && !T.bigStar) {
    c.globalCompositeOperation = 'lighter'; c.lineCap = 'round';
    for (let k = 0; k < 5; k++) {
      const a = b.seed % 7 + k * 1.37 + Math.sin(RT * .0004 + k) * .3, h = .25 + .25 * Math.sin(RT * .0011 + k * 2.1 + b.seed);
      c.strokeStyle = rgb(col, .35 * h + .1); c.lineWidth = sr * .07;
      c.beginPath(); c.arc(sx + Math.cos(a) * sr * .98, sy + Math.sin(a) * sr * .98, sr * (.12 + h * .25), a - 1.5, a + 1.5); c.stroke();
    }
    c.globalCompositeOperation = 'source-over';
  }
  c.save(); c.beginPath(); c.arc(sx, sy, sr, 0, TAU); c.clip();
  if (T.tex && sr > 5) { ensureTex(b); if (b.tex && b.tex.base) sphereTex(c, b.tex.base, sx, sy, sr, b.rot); else { c.fillStyle = rgb(col); c.fillRect(sx - sr, sy - sr, sr * 2, sr * 2); } }
  else { c.fillStyle = rgb(col); c.fillRect(sx - sr, sy - sr, sr * 2, sr * 2); }
  let g = c.createRadialGradient(sx, sy, 0, sx, sy, sr);
  if (T.bigStar) { g.addColorStop(0, 'rgba(255,240,210,.35)'); g.addColorStop(.55, 'rgba(255,220,180,.04)'); g.addColorStop(.8, rgb(shade(col, .7), .35)); g.addColorStop(1, rgb(shade(col, .35), .9)); }
  else { g.addColorStop(0, 'rgba(255,255,240,.6)'); g.addColorStop(.5, 'rgba(255,255,240,.05)'); g.addColorStop(.85, rgb(shade(col, .75), .3)); g.addColorStop(1, rgb(shade(col, .5), .75)); }
  c.fillStyle = g; c.fillRect(sx - sr, sy - sr, sr * 2, sr * 2);
  if (T.bigStar && sr > 12) {   // huge, slowly churning convection cells
    for (let k = 0; k < 7; k++) {
      const a = k * 2.4 + b.seed % 9 + RT * .00003 * (k % 2 ? 1 : -1), d = sr * (.2 + ((k * 37 + b.seed) % 60) / 100), cr = sr * (.22 + .08 * Math.sin(RT * .0005 + k * 3));
      const cx = sx + Math.cos(a) * d, cy = sy + Math.sin(a) * d, gg = c.createRadialGradient(cx, cy, 0, cx, cy, cr);
      gg.addColorStop(0, rgb(shade(col, 1.25), .35)); gg.addColorStop(.7, rgb(shade(col, .8), .12)); gg.addColorStop(1, rgb(shade(col, .6), 0));
      c.fillStyle = gg; c.beginPath(); c.arc(cx, cy, cr, 0, TAU); c.fill();
    }
  }
  c.restore();
  c.lineWidth = Math.max(1, sr * .04); c.strokeStyle = rgb(shade(col, .55), .45); c.beginPath(); c.arc(sx, sy, sr, 0, TAU); c.stroke();
  if (sr > 3) {
    c.save(); c.translate(sx - sr * .36, sy - sr * .4); c.rotate(-.75); c.scale(1, .6);
    g = c.createRadialGradient(0, 0, 0, 0, 0, sr * .38); g.addColorStop(0, 'rgba(255,255,255,.6)'); g.addColorStop(1, 'rgba(255,255,255,0)');
    c.fillStyle = g; c.beginPath(); c.arc(0, 0, sr * .38, 0, TAU); c.fill(); c.restore();
  }
  if (T.proto && sr > 1.5) protoDisk(c, b, sx, sy, sr, true);
}
function diskHalf(c, b, sx, sy, sr, front) {
  const D = b.disk, ri = sr * 1.7, ro = sr * 6.2, k = .7 + Math.min(1, b.feed) * .45;
  c.save(); c.translate(sx, sy); c.rotate(D.ang); c.scale(1, D.tilt);
  c.beginPath(); if (front) c.rect(-ro, 0, ro * 2, ro); else c.rect(-ro, -ro, ro * 2, ro); c.clip();
  c.globalCompositeOperation = 'lighter';
  const g = c.createRadialGradient(0, 0, ri, 0, 0, ro);
  g.addColorStop(0, `rgba(255,246,220,${(.95 * k).toFixed(3)})`); g.addColorStop(.14, `rgba(255,200,120,${(.8 * k).toFixed(3)})`);
  g.addColorStop(.45, `rgba(255,118,52,${(.42 * k).toFixed(3)})`); g.addColorStop(.8, `rgba(190,56,40,${(.14 * k).toFixed(3)})`); g.addColorStop(1, 'rgba(120,30,30,0)');
  c.fillStyle = g; c.beginPath(); c.arc(0, 0, ro, 0, TAU); c.arc(0, 0, ri, 0, TAU, true); c.fill();
  c.lineCap = 'round';
  for (let i = 0; i < 20; i++) {
    const f = (i * .618034) % 1, rr = ri + (ro - ri) * f * .85, a0 = i * 2.4 + RT * .0016 * Math.pow(ri / rr, 1.5) * 3;
    c.strokeStyle = `rgba(255,232,196,${((1 - f) * .3 * k).toFixed(3)})`; c.lineWidth = sr * (.1 + (1 - f) * .12);
    c.beginPath(); c.arc(0, 0, rr, a0, a0 + .7 + f); c.stroke();
  }
  c.restore();
}
function drawBH(c, b, sx, sy, sr) {
  const D = b.disk;
  if (sr < 1) { c.fillStyle = '#000'; c.beginPath(); c.arc(sx, sy, 2, 0, TAU); c.fill(); c.strokeStyle = 'rgba(255,160,80,.8)'; c.lineWidth = 1.2; c.beginPath(); c.ellipse(sx, sy, 6, 2.4, D.ang, 0, TAU); c.stroke(); return; }
  c.globalCompositeOperation = 'lighter';
  let g = c.createRadialGradient(sx, sy, sr, sx, sy, sr * 9);
  g.addColorStop(0, `rgba(255,150,70,${(.16 + b.feed * .12).toFixed(3)})`); g.addColorStop(1, 'rgba(255,120,60,0)');
  c.fillStyle = g; c.beginPath(); c.arc(sx, sy, sr * 9, 0, TAU); c.fill(); c.globalCompositeOperation = 'source-over';
  diskHalf(c, b, sx, sy, sr, 0);
  c.save(); c.translate(sx, sy); c.rotate(D.ang); c.globalCompositeOperation = 'lighter';
  c.strokeStyle = 'rgba(255,170,100,.3)'; c.lineWidth = sr * .38; c.beginPath(); c.ellipse(0, 0, sr * 2.05, sr * 1.7, 0, Math.PI, TAU); c.stroke();
  c.strokeStyle = 'rgba(255,236,200,.6)'; c.lineWidth = sr * .08; c.beginPath(); c.ellipse(0, 0, sr * 1.95, sr * 1.62, 0, Math.PI * 1.02, Math.PI * 1.98); c.stroke();
  c.strokeStyle = 'rgba(255,180,110,.3)'; c.lineWidth = sr * .16; c.beginPath(); c.ellipse(0, 0, sr * 1.55, sr * 1.3, 0, .1, Math.PI - .1); c.stroke();
  c.restore();
  c.globalCompositeOperation = 'lighter'; c.strokeStyle = 'rgba(255,232,200,.85)'; c.lineWidth = Math.max(1, sr * .14); c.beginPath(); c.arc(sx, sy, sr * 1.16, 0, TAU); c.stroke(); c.globalCompositeOperation = 'source-over';
  g = c.createRadialGradient(sx - sr * .3, sy - sr * .3, 0, sx, sy, sr); g.addColorStop(0, '#16121c'); g.addColorStop(1, '#000');
  c.fillStyle = g; c.beginPath(); c.arc(sx, sy, sr, 0, TAU); c.fill();
  c.save(); c.translate(sx - sr * .38, sy - sr * .4); c.rotate(-.75); c.scale(1, .55);
  g = c.createRadialGradient(0, 0, 0, 0, 0, sr * .35); g.addColorStop(0, 'rgba(255,255,255,.32)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.beginPath(); c.arc(0, 0, sr * .35, 0, TAU); c.fill(); c.restore();
  diskHalf(c, b, sx, sy, sr, 1);
}
function drawWorm(c, b, sx, sy, sr) {
  const col = hueRot(TYPES.wormhole.col, b.hue), sp = (b.id % 2 ? 1 : -1);
  c.globalCompositeOperation = 'lighter';
  let g = c.createRadialGradient(sx, sy, sr * .6, sx, sy, sr * 2.2); g.addColorStop(0, rgb(col, .35)); g.addColorStop(1, rgb(col, 0));
  c.fillStyle = g; c.beginPath(); c.arc(sx, sy, sr * 2.2, 0, TAU); c.fill(); c.globalCompositeOperation = 'source-over';
  c.save(); c.beginPath(); c.arc(sx, sy, sr * .86, 0, TAU); c.clip();
  g = c.createRadialGradient(sx, sy, 0, sx, sy, sr * .86); g.addColorStop(0, '#000'); g.addColorStop(.6, '#03191c'); g.addColorStop(1, rgb(shade(col, .45)));
  c.fillStyle = g; c.fillRect(sx - sr, sy - sr, sr * 2, sr * 2);
  const r = mulberry32(b.seed); c.fillStyle = 'rgba(220,255,250,.85)';
  for (let i = 0; i < 18; i++) { const a = r() * TAU + RT * .0003 * sp, d = Math.sqrt(r()) * sr * .8; c.fillRect(sx + Math.cos(a) * d, sy + Math.sin(a) * d, 1.4, 1.4); }
  c.restore();
  c.globalCompositeOperation = 'lighter'; c.lineCap = 'round';
  for (let k = 0; k < 4; k++) {
    c.strokeStyle = rgb(col, .5); c.lineWidth = Math.max(1, sr * .07); c.beginPath();
    for (let s = 0; s <= 24; s++) { const f = s / 24, a = k * Math.PI / 2 + RT * .0022 * sp + f * 2.6 * sp, d = sr * (.25 + f * .85); const x = sx + Math.cos(a) * d, y = sy + Math.sin(a) * d; s ? c.lineTo(x, y) : c.moveTo(x, y); }
    c.stroke();
  }
  c.globalCompositeOperation = 'source-over';
  g = c.createRadialGradient(sx - sr * .3, sy - sr * .35, sr * .2, sx, sy, sr * 1.05);
  g.addColorStop(0, rgb(shade(col, 1.6))); g.addColorStop(.6, rgb(col)); g.addColorStop(1, rgb(shade(col, .4)));
  c.strokeStyle = g; c.lineWidth = sr * .24; c.beginPath(); c.arc(sx, sy, sr * .88, 0, TAU); c.stroke();
  c.strokeStyle = 'rgba(255,255,255,.55)'; c.lineWidth = sr * .06; c.beginPath(); c.arc(sx, sy, sr * .9, 3.6, 4.5); c.stroke();
}
function drawShip(c, b, sx, sy, sr) {
  const s = Math.max(sr, 6) / 9;
  c.save(); c.translate(sx, sy); c.rotate(b.ang); c.scale(s, s);
  if (b.thr > 0) {
    c.globalCompositeOperation = 'lighter';
    for (const y of [-3.6, 3.6]) {
      const L = 6 + 15 * b.thr + Math.random() * 4, g = c.createLinearGradient(-9, 0, -9 - L, 0);
      g.addColorStop(0, 'rgba(235,245,255,.95)'); g.addColorStop(.35, 'rgba(120,190,255,.75)'); g.addColorStop(1, 'rgba(60,110,255,0)');
      c.fillStyle = g; c.beginPath(); c.moveTo(-9, y - 1.6); c.quadraticCurveTo(-9 - L * .55, y - 1.1, -9 - L, y); c.quadraticCurveTo(-9 - L * .55, y + 1.1, -9, y + 1.6); c.fill();
    }
    c.globalCompositeOperation = 'source-over';
  }
  if (b.rthr) { c.fillStyle = 'rgba(200,230,255,.75)'; c.beginPath(); c.arc(8, -4.2, 1.2 + Math.random() * .8, 0, TAU); c.arc(8, 4.2, 1.2 + Math.random() * .8, 0, TAU); c.fill(); }
  // swept wings
  const wing = y => { c.beginPath(); c.moveTo(2, y * 2.5); c.lineTo(-6.5, y * 8.6); c.quadraticCurveTo(-9, y * 9, -9, y * 7.2); c.lineTo(-7, y * 2.5); c.closePath(); };
  for (const y of [-1, 1]) { wing(y); const g = c.createLinearGradient(0, y * 2, 0, y * 9); g.addColorStop(0, '#aeb6c6'); g.addColorStop(1, '#5d6578'); c.fillStyle = g; c.fill(); c.strokeStyle = 'rgba(10,14,24,.55)'; c.lineWidth = .7; c.stroke(); c.fillStyle = 'rgba(255,122,89,.85)'; c.fillRect(-7.6, y > 0 ? 6.4 : -7.4, 2.2, 1); }
  // engine pods
  for (const y of [-3.6, 3.6]) { const g = c.createLinearGradient(0, y - 1.8, 0, y + 1.8); g.addColorStop(0, '#9aa2b4'); g.addColorStop(1, '#3d4456'); c.fillStyle = g; c.beginPath(); c.ellipse(-6.5, y, 3.2, 1.7, 0, 0, TAU); c.fill(); c.fillStyle = '#1a1f2c'; c.fillRect(-9.8, y - 1.2, 1.2, 2.4); }
  // hull: soft, slightly inflated teardrop
  const hull = () => { c.beginPath(); c.moveTo(12, 0); c.bezierCurveTo(8, -4.6, -2, -4.8, -8, -3); c.quadraticCurveTo(-9.6, 0, -8, 3); c.bezierCurveTo(-2, 4.8, 8, 4.6, 12, 0); c.closePath(); };
  let g = c.createRadialGradient(0, -2.6, .5, 0, 0, 12); g.addColorStop(0, '#ffffff'); g.addColorStop(.5, '#dfe4ee'); g.addColorStop(1, '#7f889c');
  hull(); c.fillStyle = g; c.fill();
  c.save(); hull(); c.clip(); c.fillStyle = 'rgba(0,0,0,.16)'; c.fillRect(-12, 1.6, 26, 5); c.fillStyle = 'rgba(255,122,89,.9)'; c.fillRect(-4.4, -6, 1.3, 12); c.restore();
  hull(); c.strokeStyle = 'rgba(10,14,24,.55)'; c.lineWidth = .8; c.stroke();
  // canopy
  g = c.createLinearGradient(3, -2, 8, 2); g.addColorStop(0, '#9fd6ff'); g.addColorStop(.5, '#2c5c8e'); g.addColorStop(1, '#0f2240');
  c.fillStyle = g; c.beginPath(); c.ellipse(4.6, 0, 3.6, 1.9, 0, 0, TAU); c.fill();
  c.fillStyle = 'rgba(255,255,255,.85)'; c.beginPath(); c.ellipse(4, -.8, 1.5, .45, -.12, 0, TAU); c.fill();
  c.fillStyle = 'rgba(255,255,255,.55)'; c.beginPath(); c.ellipse(-1, -2.6, 4.5, .7, -.04, 0, TAU); c.fill();
  c.restore();
}
function drawCometTail(c, b, sx, sy, sr) {
  if (!W.lights.length) return;
  let best = null, bf = 0; for (const s of W.lights) { const f = lumOf(s) * FLUX0 / ((s.x - b.x) ** 2 + (s.y - b.y) ** 2 + 1); if (f > bf) { bf = f; best = s; } }
  if (bf < .015) return;
  const a = Math.atan2(b.y - best.y, b.x - best.x), k = Math.min(2.2, Math.sqrt(bf)), len = (60 + 260 * k) * cam.z + sr * 3, w = Math.max(sr * 1.1, 2);
  const cross = Math.sign(Math.cos(a) * b.vy - Math.sin(a) * b.vx) || 1;
  c.globalCompositeOperation = 'lighter';
  c.save(); c.translate(sx, sy); c.rotate(a + .18 * cross * -1);
  let g = c.createLinearGradient(0, 0, len, 0); g.addColorStop(0, `rgba(235,242,255,${(.55 * Math.min(1, k + .2)).toFixed(3)})`); g.addColorStop(1, 'rgba(220,235,255,0)');
  c.fillStyle = g; c.beginPath(); c.moveTo(0, -w); c.quadraticCurveTo(len * .45, -w * 2.6 - len * .06, len, -len * .05 * cross); c.quadraticCurveTo(len * .45, w * 2.6 + len * .06, 0, w); c.fill(); c.restore();
  c.save(); c.translate(sx, sy); c.rotate(a);
  g = c.createLinearGradient(0, 0, len * 1.4, 0); g.addColorStop(0, `rgba(120,200,255,${(.55 * Math.min(1, k + .2)).toFixed(3)})`); g.addColorStop(1, 'rgba(100,180,255,0)');
  c.fillStyle = g; c.beginPath(); c.moveTo(0, -w * .45); c.lineTo(len * 1.4, -w * .8); c.lineTo(len * 1.4, w * .8); c.lineTo(0, w * .45); c.fill(); c.restore();
  c.globalCompositeOperation = 'source-over';
}
function drawBody(c, b, sx, sy, sr, L) {
  const T = TYPES[b.type];
  if (T.mini) { const z = Math.max(1.3, sr * 2.4); c.globalCompositeOperation = 'lighter'; c.drawImage(glowSprite(b.col || T.col), sx - z * 2, sy - z * 2, z * 4, z * 4); c.globalCompositeOperation = 'source-over'; return; }
  if (T.bolt) {
    const sp = Math.hypot(b.vx, b.vy) || 1, L2 = Math.max(6, 14 * cam.z); c.globalCompositeOperation = 'lighter';
    c.strokeStyle = 'rgba(255,210,140,.9)'; c.lineWidth = Math.max(2, 3 * cam.z); c.lineCap = 'round'; c.beginPath(); c.moveTo(sx, sy); c.lineTo(sx - b.vx / sp * L2, sy - b.vy / sp * L2); c.stroke();
    const z = Math.max(3, sr * 2); c.drawImage(glowSprite([255, 180, 90]), sx - z * 2, sy - z * 2, z * 4, z * 4); c.globalCompositeOperation = 'source-over'; return;
  }
  if (T.ship) return drawShip(c, b, sx, sy, sr);
  if (T.worm) return drawWorm(c, b, sx, sy, Math.max(sr, 5));
  if (T.bh) return drawBH(c, b, sx, sy, sr);
  if (T.stellar && !T.planetLook) return drawStar(c, b, sx, sy, sr);
  if (T.comet) drawCometTail(c, b, sx, sy, sr);
  if (T.planetLook) drawStarGlow(c, b, sx, sy, sr * .8, hueRot([255, 90, 80], b.hue), T);
  drawPlanet(c, b, sx, sy, sr, L || lightFor(b));
}
function extentOf(b, sr) {
  const T = TYPES[b.type];
  if (T.bh) return sr * 9 + 4; if (T.pulsar) return Math.max(60, sr * 60); if (T.magnetar) return Math.max(30, sr * 12); if (T.proto) return sr * 10 + 40; if (T.stellar) return sr * 4 + 40; if (b.rings) return sr * 2.6;
  if (T.comet) return 400 * cam.z + sr * 6; if (T.worm) return sr * 2.2 + 10; return sr * 1.4 + 4;
}

/* ================= particles & effects ================= */
function updateParts(dt) {
  const P = W.parts, H = W.heavy.length > 8 ? W.heavy.slice().sort((a, b) => b.m - a.m).slice(0, 8) : W.heavy, G = SET.G;
  for (let i = P.length - 1; i >= 0; i--) {
    const p = P[i]; p.life += dt;
    if (p.life >= p.max) { P[i] = P[P.length - 1]; P.pop(); continue; }
    if (p.k === 'spiral') {
      const h = W.map.get(p.h); if (!h) { p.life = p.max; continue; }
      p.ang += p.av * dt; p.rad *= Math.pow(p.dec, dt);
      p.av = Math.sqrt(G * h.m / p.rad) / p.rad * Math.sign(p.av);
      p.x = h.x + Math.cos(p.ang) * p.rad; p.y = h.y + Math.sin(p.ang) * p.rad;
      if (p.rad < h.r * 1.05) p.life = p.max;
      continue;
    }
    if (p.g) for (const h of H) { const dx = h.x - p.x, dy = h.y - p.y, d2 = dx * dx + dy * dy + 4; if (d2 < h.r * h.r) { p.life = p.max; break; } const inv = G * h.m / (d2 * Math.sqrt(d2)); p.vx += dx * inv * dt; p.vy += dy * inv * dt; }
    const dr = Math.pow(p.dr, dt); p.vx *= dr; p.vy *= dr; p.x += p.vx * dt; p.y += p.vy * dt; if (p.grow) p.s += p.grow * dt;
  }
  for (let i = W.fx.length - 1; i >= 0; i--) { const f = W.fx[i]; f.t += dt; if (f.t >= f.dur) W.fx.splice(i, 1); }
}
function drawParts(c) {
  const z = cam.z, P = W.parts;
  c.globalCompositeOperation = 'lighter'; c.lineCap = 'round';
  for (const p of P) {
    if (p.k === 'smoke' || p.k === 'chunk') continue;
    const x = (p.x - cam.x) * z + VW / 2 + cam.sx, y = (p.y - cam.y) * z + VH / 2 + cam.sy; if (x < -40 || y < -40 || x > VW + 40 || y > VH + 40) continue;
    const a = 1 - p.life / p.max;
    if (p.k === 'spark') {
      const sz = Math.max(1, p.s * z), vx = p.vx * z * 3, vy = p.vy * z * 3;
      c.strokeStyle = rgb(p.col, a); c.lineWidth = sz; c.beginPath(); c.moveTo(x, y); c.lineTo(x - vx - .1, y - vy); c.stroke();
    } else {
      const s = Math.max(1.6, p.s * z * 3) * (p.k === 'spiral' ? 1 : .6 + a * .6); c.globalAlpha = Math.min(1, a * 1.3); c.drawImage(glowSprite(p.col), x - s, y - s, s * 2, s * 2);
    }
  }
  c.globalAlpha = 1; c.globalCompositeOperation = 'source-over';
  for (const p of P) {
    if (p.k !== 'smoke' && p.k !== 'chunk') continue;
    const x = (p.x - cam.x) * z + VW / 2 + cam.sx, y = (p.y - cam.y) * z + VH / 2 + cam.sy; if (x < -60 || y < -60 || x > VW + 60 || y > VH + 60) continue;
    const a = 1 - p.life / p.max;
    if (p.k === 'smoke') { const s = Math.max(1.5, p.s * z); c.globalAlpha = a * .75; c.drawImage(puffSprite(p.col), x - s, y - s, s * 2, s * 2); }
    else { const s = Math.max(1, p.s * z); c.globalAlpha = Math.min(1, a * 2); c.fillStyle = rgb(shade(p.col, .8 + .4 * a)); c.beginPath(); c.moveTo(x - s, y); c.lineTo(x, y - s * .8); c.lineTo(x + s, y + s * .2); c.lineTo(x - s * .2, y + s); c.fill(); }
  }
  c.globalAlpha = 1;
}
function drawFx(c) {
  const z = cam.z;
  for (const f of W.fx) {
    const k = f.t / f.dur, [x, y] = w2s(f.x, f.y);
    if (f.k === 'shock') {
      const r = f.r1 * z * (1 - (1 - k) ** 3); if (r < 1) continue;
      c.globalCompositeOperation = 'lighter'; c.strokeStyle = rgb(f.col, (1 - k) * .7); c.lineWidth = Math.max(1, f.w * 4 * (1 - k) * Math.min(2, z * 2) + 1);
      c.beginPath(); c.arc(x, y, r, 0, TAU); c.stroke(); c.globalCompositeOperation = 'source-over';
    } else if (f.k === 'flash') {
      const r = Math.max(8, f.r * z * (.6 + .5 * k)), a = (1 - k) ** 2 * .9;
      c.globalCompositeOperation = 'lighter'; const g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, rgb(f.col, a)); g.addColorStop(.4, rgb(f.col, a * .35)); g.addColorStop(1, rgb(f.col, 0));
      c.fillStyle = g; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); c.globalCompositeOperation = 'source-over';
    } else if (f.k === 'text') {
      c.font = '600 15px Inter, sans-serif'; c.textAlign = 'center'; c.globalAlpha = Math.min(1, (1 - k) * 2);
      c.lineWidth = 4; c.strokeStyle = 'rgba(4,6,16,.8)'; c.strokeText(f.txt, x, y - 20 - k * 40); c.fillStyle = rgb(f.col); c.fillText(f.txt, x, y - 20 - k * 40); c.globalAlpha = 1;
    } else if (f.k === 'ripple' && !SET.grid) {
      c.strokeStyle = `rgba(150,200,255,${((1 - k) * .3).toFixed(3)})`; c.lineWidth = 2;
      for (let i = 0; i < 4; i++) { const r = (k * 3000 - i * 120) * z; if (r > 0) { c.beginPath(); c.arc(x, y, r, 0, TAU); c.stroke(); } }
    }
  }
}
