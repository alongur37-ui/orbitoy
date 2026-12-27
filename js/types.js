'use strict';
/* Object catalogue. m = default mass, K = radius coefficient (r = K * cbrt(m)), lum = light output (1 = sun-like),
   life = years a star burns before its next stage (stellar aging). */
// Giants weigh a quarter of what they did before v2 (1% of a Sun-like star instead of 4-5%) and are puffier, so
// they look the same size but no longer fling their neighbours out of orbit. Older saves keep their old size.
const GIANT_RS = 1 / Math.cbrt(4);
const TYPES = {
  asteroid: { label: 'Asteroid', cat: 'small', m: .3, K: 4.6, col: [150, 132, 116], lumpy: true, hueVar: 12, pv: 15, desc: 'A lumpy chunk of rock. Spray a few hundred to make a belt.' },
  comet: { label: 'Comet', cat: 'small', m: .2, K: 4.6, col: [196, 222, 238], lumpy: true, comet: true, pv: 12, desc: 'Icy nucleus that grows two tails near stars.' },
  moon: { label: 'Moon', cat: 'small', m: 3, K: 5.6, col: [176, 176, 182], tex: 'moon', ts: 128, hueVar: 20, pv: 20, desc: 'A cratered moon. Drop it near a planet.' },
  rocky: { label: 'Rocky planet', cat: 'planets', m: 16, K: 6.2, col: [196, 104, 72], tex: 'rocky', atmo: [255, 170, 130], atmoA: .22, hueVar: 15, pv: 22, desc: 'Dusty red world with thin air and old craters.' },
  terran: { label: 'Earth-like', cat: 'planets', m: 40, K: 6.2, col: [60, 130, 220], tex: 'terran', clouds: true, atmo: [120, 190, 255], atmoA: .5, hueVar: 8, pv: 22, desc: 'Oceans, continents and clouds. Keep it in a habitable zone.' },
  ocean: { label: 'Ocean world', cat: 'planets', m: 36, K: 6.2, col: [40, 110, 210], tex: 'ocean', clouds: true, atmo: [110, 200, 255], atmoA: .45, hueVar: 12, pv: 22, desc: 'One planet-wide sea dotted with islands.' },
  desert: { label: 'Desert world', cat: 'planets', m: 24, K: 6.2, col: [226, 170, 96], tex: 'desert', atmo: [255, 210, 150], atmoA: .28, hueVar: 12, pv: 22, desc: 'Endless dunes and deep canyons.' },
  ice: { label: 'Ice world', cat: 'planets', m: 20, K: 6.2, col: [200, 232, 250], tex: 'ice', atmo: [200, 240, 255], atmoA: .25, hueVar: 15, pv: 22, desc: 'Frozen crust over a hidden ocean. Thaws if it gets warm.' },
  lava: { label: 'Lava world', cat: 'planets', m: 26, K: 6.2, col: [96, 44, 34], tex: 'lava', glow: true, atmo: [255, 120, 60], atmoA: .35, hueVar: 10, pv: 22, desc: 'Molten cracks glowing through a black crust.' },
  toxic: { label: 'Cloud world', cat: 'planets', m: 34, K: 6.2, col: [226, 196, 120], tex: 'toxic', atmo: [255, 230, 160], atmoA: .45, hueVar: 25, pv: 22, desc: 'Wrapped in thick, swirling yellow clouds.' },
  gas: { label: 'Gas giant', cat: 'giants', m: 100, K: 9.84, col: [214, 160, 110], tex: 'gas', atmo: [255, 210, 170], atmoA: .22, hueVar: 25, pv: 24, desc: 'Striped giant with a great storm. Moons love it.' },
  ringed: { label: 'Ringed giant', cat: 'giants', m: 80, K: 9.84, col: [226, 200, 140], tex: 'gas2', rings: true, atmo: [255, 230, 180], atmoA: .2, hueVar: 25, pv: 13, desc: 'A pale giant wearing wide, banded rings.' },
  icegiant: { label: 'Ice giant', cat: 'giants', m: 45, K: 9.84, col: [110, 200, 230], tex: 'icegiant', atmo: [160, 230, 255], atmoA: .35, hueVar: 30, pv: 24, desc: 'Cold, smooth and blue, with faint bands.' },
  protostar: { label: 'Protostar', cat: 'stars', m: 5000, K: 3.6, col: [255, 150, 96], lum: .5, stellar: true, tex: 'star', proto: true, life: 12, pv: 11, desc: 'A newborn star still wrapped in its dusty disk, firing jets from its poles. Soon it ignites.' },
  brown: { label: 'Brown dwarf', cat: 'stars', m: 1500, K: 3.4, col: [176, 82, 74], tex: 'brown', glow: true, lum: .015, stellar: true, planetLook: true, hueVar: 10, pv: 22, desc: 'Too big for a planet, too small to shine. Feed it to ignite it.' },
  red: { label: 'Red dwarf', cat: 'stars', m: 3000, K: 3, col: [255, 112, 72], lum: .2, stellar: true, tex: 'star', pv: 14, desc: 'Small, cool and long-lived. It burns for trillions of years.' },
  orange: { label: 'Orange dwarf', cat: 'stars', m: 5000, K: 3.3, col: [255, 166, 84], lum: .45, stellar: true, tex: 'star', life: 2400, pv: 14, desc: 'A calm star a little cooler than the Sun, with a long and steady life.' },
  yellow: { label: 'Yellow star', cat: 'stars', m: 8000, K: 3.6, col: [255, 212, 108], lum: 1, stellar: true, tex: 'star', life: 1200, pv: 14, desc: 'A sun-like star. Its habitable zone is just right for life. In old age it swells into a red giant.' },
  blue: { label: 'Blue giant', cat: 'stars', m: 20000, K: 4.2, col: [140, 182, 255], lum: 10, stellar: true, tex: 'star', life: 80, pv: 14, desc: 'Huge, hot and short-lived. It becomes a red supergiant, then explodes.' },
  redgiant: { label: 'Red giant', cat: 'stars', m: 8000, K: 22, col: [255, 116, 76], lum: 30, stellar: true, tex: 'star', bigStar: true, life: 40, pv: 17, desc: 'An old Sun-like star swollen to a huge size. It will shed its shell and leave a white dwarf.' },
  supergiant: { label: 'Red supergiant', cat: 'stars', m: 30000, K: 14, col: [255, 92, 62], lum: 120, stellar: true, tex: 'star', bigStar: true, life: 25, pv: 19, desc: 'A bloated, dying giant star. Its core will collapse in a supernova.' },
  white: { label: 'White dwarf', cat: 'stars', m: 6000, K: .45, col: [220, 236, 255], lum: .06, stellar: true, compact: true, pv: 9, desc: 'A dead star’s glowing core. Too much mass makes it explode.' },
  neutron: { label: 'Neutron star', cat: 'exotic', m: 12000, K: .26, col: [170, 220, 255], lum: .04, stellar: true, compact: true, pulsar: true, pv: 7, desc: 'A city-sized pulsar sweeping two beams around.' },
  magnetar: { label: 'Magnetar', cat: 'exotic', m: 14000, K: .3, col: [200, 150, 255], lum: .05, stellar: true, compact: true, magnetar: true, pv: 7, desc: 'A neutron star with the strongest magnetic field in the universe, crackling with flares.' },
  blackhole: { label: 'Black hole', cat: 'exotic', m: 30000, K: .6, col: [18, 14, 22], stellar: true, bh: true, pv: 5.5, desc: 'Nothing escapes. Feed it a star for a show.' },
  wormhole: { label: 'Wormhole pair', cat: 'exotic', m: 0, fixedR: 34, worm: true, light: true, col: [90, 230, 210], pv: 15, desc: 'Two linked portals. Whatever falls in one comes out the other.' },
  ship: { label: 'Spaceship', cat: 'exotic', m: .05, fixedR: 9, ship: true, light: true, col: [255, 122, 89], pv: 18, desc: 'Fly it yourself with W A S D. Space fires.' },
  mini: { label: 'Star dot', cat: null, m: .2, fixedR: 2.2, mini: true, light: true, col: [220, 230, 255], desc: 'A distant star in a galaxy.' },
  bolt: { label: 'Plasma bolt', cat: null, m: .002, fixedR: 2.5, bolt: true, light: true, col: [255, 200, 120] }
};
for (const k in TYPES) TYPES[k].key = k;
const CATS = [
  { id: 'small', label: 'Small bodies' }, { id: 'planets', label: 'Planets' }, { id: 'giants', label: 'Giants' },
  { id: 'stars', label: 'Stars' }, { id: 'exotic', label: 'Exotic' }
];
const PLANETS = new Set(['rocky', 'terran', 'ocean', 'desert', 'ice', 'lava', 'toxic']);
const GIANTS = new Set(['gas', 'ringed', 'icegiant']);

const PAL = {
  terran: { deep: [16, 46, 116], shallow: [46, 128, 204], sand: [222, 204, 146], green: [74, 152, 72], dgreen: [36, 100, 52], brown: [146, 116, 74], rock: [124, 112, 102], snow: [240, 246, 255] },
  ocean: { deep: [12, 40, 120], shallow: [40, 140, 210], sand: [226, 214, 160], green: [80, 170, 90], dgreen: [44, 120, 70], brown: [150, 130, 90], rock: [130, 120, 110], snow: [236, 246, 255] },
  desert: { light: [240, 196, 124], dark: [196, 128, 66], canyon: [134, 70, 40], pole: [250, 236, 210] },
  rocky: { light: [214, 122, 82], dark: [150, 72, 46], maria: [110, 56, 40], ice: [246, 236, 228], crd: [110, 52, 34], crl: [236, 160, 120] },
  moon: { light: [200, 200, 206], dark: [134, 134, 142], maria: [104, 104, 114], crd: [96, 96, 104], crl: [226, 226, 232] },
  ice: { a: [236, 248, 255], b: [168, 214, 240], crack: [70, 140, 200] },
  lava: { r1: [44, 30, 30], r2: [82, 54, 46], lava: [255, 104, 30], hot: [255, 220, 120] },
  toxic: { a: [240, 214, 140], b: [198, 150, 78], c: [252, 238, 190] },
  gas: { b: [[236, 206, 164], [196, 138, 90], [240, 226, 200], [170, 110, 70], [226, 176, 120]], storm: [200, 90, 60] },
  gas2: { b: [[244, 230, 190], [220, 196, 140], [250, 242, 216], [206, 176, 120], [236, 214, 166]], storm: [230, 200, 150] },
  icegiant: { a: [130, 214, 240], b: [90, 172, 222] },
  brown: { b: [[120, 50, 56], [170, 76, 70], [96, 40, 50], [190, 96, 80], [140, 60, 62]], storm: [220, 110, 80] },
  star: {}
};

/* ---------- procedural textures (equirectangular, tiling in x, stored doubled-wide) ---------- */
function dblCanvas(c) { const d = mkCanvas(c.width * 2, c.height), g = d.getContext('2d'); g.drawImage(c, 0, 0); g.drawImage(c, c.width, 0); return d; }
function wrapDraw(W, fn) { for (const dx of [-W, 0, W]) fn(dx); }
function craters(g, W, H, rng, n, dark, light, maxR) {
  for (let i = 0; i < n; i++) {
    const x = rng() * W, y = H * .12 + rng() * H * .76, r = 1.5 + rng() * rng() * maxR;
    wrapDraw(W, dx => {
      g.fillStyle = rgb(dark, .5); g.beginPath(); g.ellipse(x + dx, y, r * 1.25, r, 0, 0, TAU); g.fill();
      g.fillStyle = rgb(dark, .35); g.beginPath(); g.ellipse(x + dx + r * .2, y + r * .2, r * .9, r * .7, 0, 0, TAU); g.fill();
      g.strokeStyle = rgb(light, .45); g.lineWidth = Math.max(1, r * .22); g.beginPath(); g.ellipse(x + dx, y, r * 1.25, r, 0, Math.PI * .9, Math.PI * 1.9); g.stroke();
    });
  }
}
function genTex(b) {
  const T = TYPES[b.type], key = T.tex; if (!key) return null;
  const q = SET.quality, W = Math.max(64, (T.ts || 256) >> (q < 2 ? 1 : 0)), H = W / 2;
  const N = new Noise(b.seed), N2 = new Noise(b.seed + 7777), rng = mulberry32(b.seed + 5);
  const hue = b.hue || 0, P = {};
  const src = key === 'star' ? { light: shade(T.col, 1.25), dark: shade(T.col, .78), spot: shade(T.col, .45) } : PAL[key];
  for (const k in src) P[k] = Array.isArray(src[k][0]) ? src[k].map(c => hueRot(c, hue)) : hueRot(src[k], hue);
  const base = mkCanvas(W, H), g = base.getContext('2d'), img = g.createImageData(W, H), d = img.data;
  let cl = null, gl = null;
  if (T.clouds) cl = new Uint8ClampedArray(W * H * 4);
  if (T.glow) gl = new Uint8ClampedArray(W * H * 4);
  let o = [0, 0, 0];
  const bandsN = 7 + (b.seed % 5);
  for (let y = 0; y < H; y++) {
    const v = y / H, lat = Math.abs(v - .5) * 2;
    for (let x = 0; x < W; x++) {
      const u = x / W, i = (y * W + x) * 4;
      switch (key) {
        case 'terran': case 'ocean': {
          let h = N.fbm(u, v, 3, 6); h = (h - .5) * 1.9 + .5;
          const sea = key === 'ocean' ? .74 : .5;
          if (lat > .86 - (h - .5) * .3) o = P.snow;
          else if (h < sea) o = mixc(P.deep, P.shallow, smooth(sea - .28, sea, h));
          else if (h < sea + .025) o = P.sand;
          else {
            const t = (h - sea) / (1 - sea), m = N2.fbm(u, v, 5, 3);
            let land = m > .5 ? mixc(P.green, P.dgreen, clamp((m - .5) * 2.5, 0, 1)) : mixc(P.green, P.brown, clamp((.5 - m) * 3, 0, 1));
            if (lat > .55) land = mixc(land, P.dgreen, (lat - .55) * 1.2);
            if (t > .35) land = mixc(land, P.rock, smooth(.35, .6, t));
            if (t > .62) land = mixc(land, P.snow, smooth(.62, .85, t));
            o = land;
          }
          const w = N.fbm(u, v, 2, 2), c = N2.fbm(u + (w - .5) * .25, v, 4, 5);
          const a = smooth(key === 'ocean' ? .5 : .53, .74, c) * (1 - lat * .3);
          cl[i] = 255; cl[i + 1] = 255; cl[i + 2] = 255; cl[i + 3] = a * 235;
          break;
        }
        case 'desert': {
          const h = N.fbm(u, v, 3, 5), dn = .5 + .5 * Math.sin(u * TAU * 22 + N2.fbm(u, v, 4, 3) * 9 + v * 14);
          o = mixc(P.dark, P.light, clamp(h * .9 + dn * .25 - .1, 0, 1));
          const r = Math.abs(N2.fbm(u, v, 4, 4) - .5); if (r < .025) o = mixc(o, P.canyon, 1 - r / .025);
          if (lat > .92) o = mixc(o, P.pole, smooth(.92, .97, lat));
          break;
        }
        case 'rocky': case 'moon': {
          const h = N.fbm(u, v, 4, 5); o = mixc(P.dark, P.light, smooth(.28, .72, h));
          const m = N2.fbm(u, v, 3, 4); if (m < .44) o = mixc(o, P.maria, smooth(.44, .34, m) * .7);
          if (key === 'rocky' && lat > .9) o = mixc(o, P.ice, smooth(.9, .95, lat));
          break;
        }
        case 'ice': {
          const h = N.fbm(u, v, 4, 5); o = mixc(P.b, P.a, smooth(.3, .7, h));
          const r = Math.abs(N2.fbm(u, v, 4, 5) - .5); if (r < .02) o = mixc(o, P.crack, (1 - r / .02) * .8);
          break;
        }
        case 'lava': {
          const h = N.fbm(u, v, 4, 5); o = mixc(P.r1, P.r2, h);
          const r = Math.abs(N2.fbm(u, v, 3, 5) - .5);
          let k = 1 - smooth(0, .045, r); if (h < .4) k = Math.max(k, smooth(.4, .3, h));
          o = mixc(o, P.lava, k * .9);
          const gc = mixc(P.lava, P.hot, k * k); gl[i] = gc[0]; gl[i + 1] = gc[1]; gl[i + 2] = gc[2]; gl[i + 3] = k * 255;
          break;
        }
        case 'toxic': {
          const t = v * 7 + (N.fbm(u, v, 3, 5) - .5) * 6, s = .5 + .5 * Math.sin(t);
          o = mixc(mixc(P.b, P.a, s), P.c, smooth(.55, .8, N2.fbm(u, v, 6, 3)) * .5);
          break;
        }
        case 'gas': case 'gas2': case 'brown': {
          const w = N.fbm(u, v, 3, 4), t = v * bandsN + (w - .5) * 3.4 + (N2.fbm(u, v, 8, 3) - .5) * .9;
          const k = Math.floor(t), f = t - k, B = P.b;
          o = mixc(B[((k % 5) + 5) % 5], B[(((k + 1) % 5) + 5) % 5], smooth(.15, .85, f));
          if (gl) { const s = .5 + .5 * Math.sin(t * 2.1); gl[i] = 255; gl[i + 1] = 90; gl[i + 2] = 60; gl[i + 3] = 40 + s * 70; }
          break;
        }
        case 'icegiant': {
          const t = v * 6 + (N.fbm(u, v, 2, 4) - .5) * 2.2;
          o = mixc(P.b, P.a, .5 + .5 * Math.sin(t)); o = shade(o, .92 + N2.fbm(u, v, 6, 2) * .16);
          break;
        }
        case 'star': {
          const n = N.fbm(u, v, 16, 3), n2 = N2.fbm(u, v, 4, 3);
          o = mixc(P.dark, P.light, clamp(n * .9 + n2 * .35 - .1, 0, 1));
          break;
        }
      }
      d[i] = o[0]; d[i + 1] = o[1]; d[i + 2] = o[2]; d[i + 3] = 255;
    }
  }
  g.putImageData(img, 0, 0);
  const s = W / 256;
  if (key === 'moon') craters(g, W, H, rng, 34, P.crd, P.crl, 13 * s);
  if (key === 'rocky') craters(g, W, H, rng, 14, P.crd, P.crl, 10 * s);
  if (key === 'gas' || key === 'gas2' || key === 'brown') {
    const n = key === 'gas' ? 1 + (rng() < .5 ? 1 : 0) : rng() < .5 ? 1 : 0;
    for (let i = 0; i < n; i++) {
      const x = rng() * W, y = H * (.3 + rng() * .4), rx = (14 + rng() * 14) * s, ry = rx * .45;
      wrapDraw(W, dx => {
        const gr = g.createRadialGradient(x + dx, y, 0, x + dx, y, rx);
        gr.addColorStop(0, rgb(shade(P.storm, 1.15), .95)); gr.addColorStop(.55, rgb(P.storm, .8)); gr.addColorStop(1, rgb(P.storm, 0));
        g.save(); g.translate(x + dx, y); g.scale(1, ry / rx); g.translate(-x - dx, -y); g.fillStyle = gr; g.beginPath(); g.arc(x + dx, y, rx, 0, TAU); g.fill(); g.restore();
        g.strokeStyle = rgb(shade(P.storm, 1.3), .35); g.lineWidth = 1.5 * s; g.beginPath(); g.ellipse(x + dx, y, rx * .55, ry * .5, 0, .3, 5.5); g.stroke();
      });
    }
  }
  if (key === 'star') {
    const n = randi(1, 5);
    for (let i = 0; i < n; i++) {
      const x = rng() * W, y = H * (.3 + rng() * .4), r = (2 + rng() * 4) * s;
      wrapDraw(W, dx => { g.fillStyle = rgb(P.spot, .5); g.beginPath(); g.arc(x + dx, y, r * 1.8, 0, TAU); g.fill(); g.fillStyle = rgb(P.spot, .8); g.beginPath(); g.arc(x + dx, y, r, 0, TAU); g.fill(); });
    }
  }
  const toCanvas = arr => { const c = mkCanvas(W, H); const cg = c.getContext('2d'); const im = cg.createImageData(W, H); im.data.set(arr); cg.putImageData(im, 0, 0); return c; };
  if (cl) g.drawImage(toCanvas(cl), 0, 0);
  return { base: dblCanvas(base), clouds: null, glow: gl ? dblCanvas(toCanvas(gl)) : null };
}

/* asteroid outline & craters, ring bands, black hole disk */
function makeShape(b) {
  const r = mulberry32(b.seed + 11), n = 9 + Math.floor(r() * 4), s = [];
  for (let i = 0; i < n; i++) s.push(.74 + r() * .36);
  for (let k = 0; k < 2; k++) for (let i = 0; i < n; i++) s[i] = (s[i] * 2 + s[(i + 1) % n] + s[(i + n - 1) % n]) / 4;
  b.shape = s; b.crat = [];
  const nc = 2 + Math.floor(r() * 4);
  for (let i = 0; i < nc; i++) b.crat.push([r() * TAU, r() * .55, .12 + r() * .16]);
}
function makeRings(b) {
  const r = mulberry32(b.seed + 3), bands = [], col = hueRot([228, 206, 160], (b.hue || 0) + (r() - .5) * 30);
  let p = 0; bands.push([0, col, 0]);
  while (p < .95) {
    p += .04 + r() * .09; if (p > .97) break;
    const gap = r() < .14, c = shade(col, .75 + r() * .5);
    bands.push([p, c, gap ? .04 : .25 + r() * .6]);
  }
  bands.push([1, col, 0]);
  return { tilt: .24 + r() * .18, ang: (r() - .5) * .7, inner: 1.38 + r() * .1, outer: 2.05 + r() * .4, bands };
}
