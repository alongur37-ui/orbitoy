'use strict';
{
/* ================= state ================= */
const SPEEDS = [.125, .25, .5, 1, 2, 4, 8, 16, 32];
const UI = { tool: 'spawn', type: 'terran', cat: 'planets', mmul: 0, aorb: true, paused: false, spd: 3, step: false, sel: 0, hover: 0, pilot: 0, keys: new Set(), mouse: { x: -1, y: -1, in: false }, drag: null, predSel: null, predSpawn: null, psKey: '', psT: 0, modal: false, cineT: 0, cineN: 0, fireT: 0, kills: 0, respawn: 0, lastShip: null, throttled: false, mergeToastT: 0, fN: 0 };
const undoS = [], redoS = [];
const ACH = new Set(store.get('ach', []));
const ACHS = [
  ['bigbang', 'Big bang', 'Create your first object.'], ['kaboom', 'Kaboom', 'Detonate something.'], ['ignite', 'A star is born', 'Feed a brown dwarf until fusion ignites.'],
  ['nova', 'Supernova', 'Make a star explode.'], ['horizon', 'Event horizon', 'Feed a star to a black hole.'], ['rings', 'Lord of the rings', 'Tear a moon apart with tides.'],
  ['goldi', 'Goldilocks', 'Place an Earth-like or ocean world in a habitable zone.'], ['waves', 'Ripples in spacetime', 'Merge two black holes.'], ['crowd', 'Crowded cosmos', 'Have 500 objects at once.'],
  ['ace', 'Ace pilot', 'Destroy 10 asteroids with your ship.'], ['worm', 'Hole in one', 'Send something through a wormhole.'], ['time', 'Time lord', 'Run the universe at 32× speed.'],
  ['defend', 'Planetary defense', 'Survive all six waves in Defend the planet.'], ['magma', 'Magma ocean', 'Melt a planet with impacts.'], ['catast', 'Worlds collide', 'Smash two worlds into pieces.'],
  ['climate', 'Climate shift', 'Watch a world freeze, thaw, boil or melt.'], ['aging', 'Circle of life', 'Watch a star grow old.'], ['fling', 'Slingshot', 'See a planet flung out of its star’s grip.']
];

/* ================= icons ================= */
const sv = p => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${p}</svg>`;
const I = {
  play: sv('<path d="M8 5l11 7-11 7z" fill="currentColor"/>'), pause: sv('<rect x="6" y="5" width="4" height="14" rx="1.5" fill="currentColor"/><rect x="14" y="5" width="4" height="14" rx="1.5" fill="currentColor"/>'),
  step: sv('<path d="M5 5l9 7-9 7z" fill="currentColor"/><path d="M18 5v14"/>'), slow: sv('<path d="M11 6l-7 6 7 6M20 6l-7 6 7 6"/>'), fast: sv('<path d="M13 6l7 6-7 6M4 6l7 6-7 6"/>'),
  undo: sv('<path d="M9 14L4 9l5-5"/><path d="M4 9h10.5a5.5 5.5 0 010 11H11"/>'), redo: sv('<path d="M15 14l5-5-5-5"/><path d="M20 9H9.5a5.5 5.5 0 000 11H13"/>'),
  save: sv('<path d="M5 4h11l3 3v13H5z"/><path d="M8 4v5h7V4M8 20v-6h8v6"/>'), trophy: sv('<path d="M8 4h8v5a4 4 0 01-8 0z"/><path d="M8 6H5a3 3 0 003 4M16 6h3a3 3 0 01-3 4M12 13v4M8 20h8"/>'),
  gear: sv('<circle cx="12" cy="12" r="3.2"/><path d="M12 3v3M12 18v3M3 12h3M18 12h3M5.6 5.6l2.1 2.1M16.3 16.3l2.1 2.1M5.6 18.4l2.1-2.1M16.3 7.7l2.1-2.1"/>'),
  help: sv('<circle cx="12" cy="12" r="9"/><path d="M9.5 9.5a2.5 2.5 0 015 0c0 1.8-2.5 2-2.5 4"/><path d="M12 17h.01"/>'),
  snd: sv('<path d="M4 9h4l5-4v14l-5-4H4z"/><path d="M16 9a4 4 0 010 6M18.5 6.5a8 8 0 010 11"/>'), mute: sv('<path d="M4 9h4l5-4v14l-5-4H4z"/><path d="M17 9l5 6M22 9l-5 6"/>'),
  eye: sv('<path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/><path d="M4 4l16 16"/>'),
  select: sv('<path d="M5 3l14 8-6.5 1.5L9.5 19z"/>'), spawn: sv('<circle cx="12" cy="12" r="8.5"/><path d="M12 8v8M8 12h8"/>'),
  spray: sv('<circle cx="7" cy="8" r="1.6" fill="currentColor"/><circle cx="13" cy="5" r="1.2" fill="currentColor"/><circle cx="17.5" cy="10" r="1.8" fill="currentColor"/><circle cx="10.5" cy="14" r="2.3" fill="currentColor"/><circle cx="16.5" cy="17.5" r="1.4" fill="currentColor"/><circle cx="6" cy="18.5" r="1.3" fill="currentColor"/>'),
  attract: sv('<circle cx="12" cy="12" r="2.5"/><path d="M12 2.5v5M12 16.5v5M2.5 12h5M16.5 12h5M10 5.5l2 2 2-2M10 18.5l2-2 2 2M5.5 10l2 2-2 2M18.5 10l-2 2 2 2"/>'),
  repel: sv('<circle cx="12" cy="12" r="2.5"/><path d="M12 7.5v-5M12 16.5v5M7.5 12h-5M16.5 12h5M10 4.5l2-2 2 2M10 19.5l2 2 2-2M4.5 10l-2 2 2 2M19.5 10l2 2-2 2"/>'),
  boom: sv('<path d="M12 2l2 6 6-3-3 6 6 2-6 2 3 6-6-3-2 6-2-6-6 3 3-6-6-2 6-2-3-6 6 3z"/>'), erase: sv('<path d="M4 15l8-9 8 8-6 6H8z"/><path d="M9 20h11M8 11l6 6"/>'),
  pan: sv('<path d="M12 3v18M3 12h18M12 3L9 6M12 3l3 3M12 21l-3-3M12 21l3-3M3 12l3-3M3 12l3 3M21 12l-3-3M21 12l-3 3"/>'),
  trails: sv('<path d="M3 18c4 0 5-11 9-11s4 5 6.5 5"/><circle cx="20" cy="12" r="2" fill="currentColor"/>'),
  grid: sv('<path d="M3 7c6 3 12 3 18 0M3 17c6-3 12-3 18 0M7 3c3 6 3 12 0 18M17 3c-3 6-3 12 0 18"/>'),
  zones: sv('<circle cx="12" cy="12" r="2.5" fill="currentColor"/><circle cx="12" cy="12" r="6"/><circle cx="12" cy="12" r="9.5" stroke-dasharray="2.5 3"/>'),
  labels: sv('<path d="M3 12V4h8l10 10-8 8z"/><circle cx="7.5" cy="8" r="1.4" fill="currentColor"/>'), vectors: sv('<path d="M4 20L18 6M18 6h-7M18 6v7"/>'),
  predict: sv('<path d="M4 19c3-8 8-13 16-13" stroke-dasharray="2 3.2"/><circle cx="4" cy="19" r="2.2" fill="currentColor"/>'),
  cine: sv('<rect x="2.5" y="7" width="13" height="10" rx="2.5"/><path d="M15.5 11l6-3.5v9l-6-3.5z"/>'), fit: sv('<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/><circle cx="12" cy="12" r="2.5"/>')
};
const TOOLS = [
  ['select', 'v', 'Select & move', 'Click a body to inspect it. <b>Drag</b> it to move or fling. Drag empty space to pan.'],
  ['spawn', 'b', 'Create', 'Click to place · <b>drag</b> to throw · auto-orbit drops it into a circular orbit · hold Shift to orbit the other way'],
  ['spray', 's', 'Asteroid spray', '<b>Hold and sweep</b> to spray small bodies into orbit.'],
  ['attract', 'a', 'Gravity well', '<b>Hold</b> to pull everything toward the cursor.'],
  ['repel', 'r', 'Repulsor', '<b>Hold</b> to push everything away.'],
  ['boom', 'x', 'Detonate', 'Click a body to <b>blow it apart</b>. Click empty space for a blast wave.'],
  ['erase', 'e', 'Eraser', '<b>Hold and sweep</b> to remove bodies.'],
  ['pan', 'h', 'Pan', 'Drag to move the view. Scroll or pinch to zoom.']
];
const VIEWS = [['trails', 't', 'Trails'], ['grid', 'g', 'Spacetime grid'], ['zones', 'z', 'Habitable zones and spheres of influence'], ['labels', 'l', 'Labels'], ['vectors', 'k', 'Velocity vectors'], ['predict', 'y', 'Orbit preview'], ['cine', 'c', 'Cinematic camera']];

/* ================= toasts & discoveries ================= */
function toast(msg, cls = '') {
  const box = $('#toasts'), d = document.createElement('div'); d.className = 'toast ' + cls; d.textContent = msg; box.appendChild(d);
  while (box.children.length > 4) box.firstChild.remove();
  setTimeout(() => d.classList.add('out'), cls === 'ach' ? 4200 : 3400); setTimeout(() => d.remove(), 4900);
}
function unlock(id) {
  if (ACH.has(id)) return; const a = ACHS.find(x => x[0] === id); if (!a) return;
  ACH.add(id); store.set('ach', [...ACH]); toast('Discovery: ' + a[1] + ' · ' + a[2], 'ach'); Snd.chime();
}

/* ================= undo ================= */
function pushUndo() { undoS.push(JSON.stringify(serWorld())); if (undoS.length > 25) undoS.shift(); redoS.length = 0; }
function restore(s) { const sel = UI.sel; loadWorld(JSON.parse(s)); if (!W.map.get(sel)) closeInsp(); if (UI.pilot && !W.map.get(UI.pilot)) stopPilot(); }
function undo() { if (!undoS.length) return toast('Nothing to undo'); redoS.push(JSON.stringify(serWorld())); restore(undoS.pop()); toast('Undone'); }
function redo() { if (!redoS.length) return toast('Nothing to redo'); undoS.push(JSON.stringify(serWorld())); restore(redoS.pop()); toast('Redone'); }

/* ================= events from the simulation ================= */
function log(msg, cls) { toast(msg, cls); }
emit = (k, d) => {
  const S = W.script;
  switch (k) {
    case 'merge': {
      Snd.thud(d.e);
      if (UI.sel === d.sm.id) { UI.sel = d.big.id; fillInsp(true); }
      if (cam.follow === d.sm.id) cam.follow = d.big.id;
      const Tb = TYPES[d.big.type], Ts = TYPES[d.sm.type];
      if (Tb.bh && Ts.stellar && !Ts.bh) { log(`${d.big.name} swallowed the star ${d.sm.name}`, 'big'); unlock('horizon'); }
      else if (Tb.bh && Ts.bh) { log('Two black holes merged. Spacetime rings like a bell.', 'big'); unlock('waves'); Snd.wave(); }
      else if (Tb.stellar && Ts.stellar) log(`${d.big.name} and ${d.sm.name} merged into one star`, 'big');
      else if (d.sm.m >= 1 && !Ts.mini && RT > UI.mergeToastT) { UI.mergeToastT = RT + 1800; log(`${d.big.name} absorbed ${d.sm.name}`); }
      if (S && S.kind === 'defend' && d.big.id === S.home && d.sm.foe) hitHome(d.sm);
      break;
    }
    case 'crater': Snd.boom(d.e * .6); if (S && S.kind === 'defend' && d.big.id === S.home && d.sm.foe) hitHome(d.sm); break;
    case 'shatter': Snd.boom(d.e); break;
    case 'catastrophe': log(`${d.a.name} and ${d.b.name} smashed each other to pieces`, 'big'); unlock('catast'); break;
    case 'detonate': unlock('kaboom'); log(`${d.b.name} was blown apart`); break;
    case 'supernova':
      Snd.nova(); unlock('nova');
      log(`Supernova! ${d.b.name} exploded${d.rem ? ' and left a ' + TYPES[d.rem.type].label.toLowerCase() : ''}`, 'big');
      if (d.rem) { if (UI.sel === d.b.id) { UI.sel = d.rem.id; fillInsp(true); } if (cam.follow === d.b.id) cam.follow = d.rem.id; }
      break;
    case 'evolve': {
      const to = TYPES[d.to].label.toLowerCase();
      if (d.ev === 'ignite') { log(`Fusion ignition! ${d.b.name} became a red dwarf`, 'big'); unlock('ignite'); }
      else if (d.ev === 'born') { log(`${d.b.name} ignited as a ${to}`, 'big'); unlock('ignite'); }
      else if (d.ev === 'giant') { log(`${d.b.name} ran low on hydrogen and swelled into a red giant`, 'big'); unlock('aging'); }
      else if (d.ev === 'supergiant') { log(`${d.b.name} swelled into a red supergiant. A supernova is coming`, 'big'); unlock('aging'); }
      else if (d.ev === 'collapse') log(`${d.b.name} collapsed into a black hole`, 'big');
      else log(`${d.b.name} grew into a ${to}`);
      ftext(d.b.x, d.b.y - d.b.r, TYPES[d.to].label, [255, 220, 160]); Snd.whoosh();
      if (UI.sel === d.b.id) fillInsp(true);
      break;
    }
    case 'tidal': log(`Tides tore ${d.b.name} apart near ${d.h.name}`, 'big'); unlock('rings'); Snd.boom(.4); break;
    case 'spaghetti': log(`${d.b.name} was spaghettified by ${d.h.name}`); Snd.whoosh(); break;
    case 'tde': log(`${d.h.name} shredded the star ${d.b.name}!`, 'big'); unlock('horizon'); Snd.nova(); break;
    case 'worm': Snd.whoosh(); unlock('worm'); break;
    case 'evaporate': log(`${d.b.name} evaporated in a flash of Hawking radiation`, 'big'); Snd.nova(); unlock('kaboom'); break;
    case 'collapse': log('The wormhole pair collapsed'); Snd.boom(.5); unlock('kaboom'); break;
    case 'magma': log(`${d.b.name} is now covered in a magma ocean`); unlock('magma'); break;
    case 'climate': log(`${d.b.name} ${d.why}`); unlock('climate'); if (UI.sel === d.b.id) fillInsp(true); break;
    case 'kill': UI.kills++; if (S) S.kills = (S.kills || 0) + 1; if (UI.kills >= 10) unlock('ace'); Snd.boom(.25); ftext(d.b.x, d.b.y, '+1', [255, 210, 140]); break;
    case 'shipdown': Snd.boom(d.big ? 1 : .5); if (UI.pilot === d.b.id && !UI.leaving) { UI.lastShip = { x: d.b.x, y: d.b.y }; UI.respawn = RT + 2200; log('Ship destroyed. Respawning…'); } break;
    case 'bounce': Snd.click(); break;
    case 'nebula': log(`${d.b.name} shed its outer layers as a planetary nebula, leaving a white dwarf`, 'big'); Snd.nova(); unlock('aging'); if (UI.sel === d.b.id) { if (d.wd) openInsp(d.wd); else closeInsp(); } break;
    case 'land': if (UI.pilot === d.b.id) toast('Touched down on ' + d.on.name); break;
  }
};

/* ================= building the interface ================= */
function setBtn(el, icon, text) { el.innerHTML = icon + (text ? `<span>${text}</span>` : ''); }
function buildChrome() {
  $('#tools').innerHTML = TOOLS.map(t => `<button data-tool="${t[0]}" title="${t[2]} (${t[1].toUpperCase()})" aria-label="${t[2]}">${I[t[0]]}</button>`).join('');
  $('#views').innerHTML = VIEWS.map(v => `<button data-view="${v[0]}" title="${v[2]} (${v[1].toUpperCase()})" aria-label="${v[2]}">${I[v[0]]}</button>`).join('') + '<div class="sep"></div>' + `<button id="bfit" title="Fit everything in view (Home)" aria-label="Fit view">${I.fit}</button>`;
  setBtn($('#bstep'), I.step); setBtn($('#bslow'), I.slow); setBtn($('#bfast'), I.fast);
  setBtn($('#bundo'), I.undo); setBtn($('#bredo'), I.redo); setBtn($('#bsave'), I.save); setBtn($('#bach'), I.trophy); setBtn($('#bset'), I.gear); setBtn($('#bhelp'), I.help); setBtn($('#bhide'), I.eye);
  $('#cats').innerHTML = CATS.map(c => `<button role="tab" data-c="${c.id}">${c.label}</button>`).join('');
  refreshChrome(); renderItems();
}
function refreshChrome() {
  document.querySelectorAll('#tools button').forEach(b => b.classList.toggle('on', b.dataset.tool === UI.tool));
  document.querySelectorAll('#views button[data-view]').forEach(b => b.classList.toggle('on', !!SET[b.dataset.view]));
  document.querySelectorAll('#cats button').forEach(b => { b.classList.toggle('on', b.dataset.c === UI.cat); b.setAttribute('aria-selected', b.dataset.c === UI.cat); });
  setBtn($('#bplay'), UI.paused ? I.play : I.pause); $('#bplay').classList.toggle('on', UI.paused);
  $('#spd').textContent = (SPEEDS[UI.spd] < 1 ? '1/' + (1 / SPEEDS[UI.spd]) : SPEEDS[UI.spd]) + '×';
  setBtn($('#bsnd'), Snd.on ? I.snd : I.mute);
  $('#aorb').classList.toggle('on', UI.aorb);
  const m = Math.pow(2, UI.mmul); $('#mmv').textContent = '×' + (m < 1 ? m.toFixed(2).replace(/0$/, '') : m % 1 ? m.toFixed(1) : m);
  $('#mmul').value = UI.mmul;
  const t = TOOLS.find(x => x[0] === UI.tool);
  let h = t[3]; if (UI.tool === 'spawn') h = `<b>${TYPES[UI.type].label}</b> · ` + h;
  if (UI.pilot) h = '<b>Piloting</b> · W or ↑ thrust · A D turn · S brake · Shift boost · Space fire · Esc to leave';
  $('#hint').innerHTML = h;
}
const PV = {};
function pvBody(type) {
  if (!PV[type]) { const b = makeBody(type, 0, 0, 0, 0, { id: -1, name: '', seed: 1234 + type.length * 77, hue: 0 }); W.nid = Math.max(1, W.nid); b.rot = 1; PV[type] = b; }
  return PV[type];
}
function drawPreview(cvs, b, sr) {
  const c = cvs.getContext('2d'), s = cvs.width / 64, T = TYPES[b.type];
  c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, cvs.width, cvs.height); c.setTransform(s, 0, 0, s, 0, 0);
  if (T.tex && !b.tex) b.tex = genTex(b) || { none: true };
  const zs = cam.z; cam.z = 1; const savedL = W.lights; W.lights = [];
  drawBody(c, b, 32, 32, sr ?? T.pv ?? 20, DEF_LIGHT);
  W.lights = savedL; cam.z = zs;
}
function renderItems() {
  const list = Object.values(TYPES).filter(t => t.cat === UI.cat);
  $('#items').innerHTML = list.map(t => `<button role="option" data-t="${t.key}" class="${t.key === UI.type ? 'on' : ''}" aria-selected="${t.key === UI.type}" title="${esc(t.desc)}"><canvas width="120" height="120" data-pv="${t.key}"></canvas>${t.label}</button>`).join('');
  for (const c of $('#items').querySelectorAll('canvas')) drawPreview(c, pvBody(c.dataset.pv));
}
function setTool(t) { UI.tool = t; UI.drag = null; FORCE.on = false; UI.predSpawn = null; refreshChrome(); Snd.click(); }
function pickType(t) { UI.type = t; UI.tool = 'spawn'; document.querySelectorAll('#items button').forEach(b => { b.classList.toggle('on', b.dataset.t === t); b.setAttribute('aria-selected', b.dataset.t === t); }); refreshChrome(); }

/* ================= inspector ================= */
const KV = [['mass', 'Mass'], ['rad', 'Radius'], ['spd', 'Speed'], ['par', 'Orbiting'], ['dist', 'Distance'], ['per', 'Orbit period'], ['ecc', 'Eccentricity'], ['stab', 'Orbit stability'], ['temp', 'Surface temperature'], ['hab', 'Life'], ['age', 'Age']];
$('#ikv').innerHTML = KV.map(k => `<dt>${k[1]}</dt><dd id="k_${k[0]}"></dd>`).join('');
const fmt = v => v >= 1e5 ? Math.round(v / 1000) + 'k' : v >= 1000 ? (v / 1000).toFixed(1) + 'k' : v >= 100 ? Math.round(v) + '' : v >= 10 ? v.toFixed(1) : v >= 1 ? v.toFixed(2) : v.toFixed(3);
function openInsp(b) { UI.sel = b.id; $('#insp').hidden = false; document.body.classList.add('iopen'); fillInsp(true); }
function closeInsp() { UI.sel = 0; UI.predSel = null; $('#insp').hidden = true; document.body.classList.remove('iopen'); }
function starLife(b) {
  const T = TYPES[b.type];
  if (T.bh || !T.stellar) return ['—', ''];
  if (T.compact) return ['Dead star, slowly cooling', ''];
  if (T.planetLook) return ['Never ignites', ''];
  if (!T.life) return ['Burns for trillions of years', 'good'];
  if (!SET.aging || !SET.evo) return ['Aging is off', ''];
  const left = Math.max(0, T.life - b.age / YEAR), next = { protostar: 'ignites', orange: 'becomes a red giant', yellow: 'becomes a red giant', blue: 'becomes a supergiant', redgiant: 'sheds its shell', supergiant: 'explodes' }[b.type];
  return [`${next[0].toUpperCase() + next.slice(1)} in ${left < 10 ? left.toFixed(1) : Math.round(left)} yr`, left < T.life * .15 ? 'meh' : ''];
}
function habitText(b, T) {
  const t = TYPES[b.type]; if (t.stellar || t.worm || t.ship || t.bh) return ['—', ''];
  if (!W.lights.length) return ['Frozen in the dark', 'badc'];
  if (T > 373) return [T > 900 ? 'Molten' : 'Far too hot', 'badc'];
  if (T < 200) return ['Frozen', 'badc'];
  const ok = T >= 273 && T <= 323;
  if (ok && (b.type === 'terran' || b.type === 'ocean')) return ['Habitable', 'good'];
  if (ok && PLANETS.has(b.type) && b.type !== 'lava') return ['Marginal', 'meh'];
  if (ok) return ['In the zone, wrong world', 'meh'];
  return [T < 273 ? 'Too cold' : 'Too hot', 'meh'];
}
function fillInsp(full) {
  const b = W.map.get(UI.sel); if (!b || b.dead) { closeInsp(); return; }
  const T = TYPES[b.type];
  if (full) {
    $('#iname').value = b.name;
    $('#imass').value = Math.log10(Math.max(.01, b.m)).toFixed(2); $('#imass').disabled = !!T.worm || !!T.ship;
    $('#ihue').value = Math.round(b.hue || 0);
    const A = [['follow', cam.follow === b.id ? 'Unfollow' : 'Follow'], ['pin', b.fixed && !T.worm ? 'Unpin' : 'Pin']];
    if (T.ship) A.unshift(['pilot', UI.pilot === b.id ? 'Stop piloting' : 'Pilot']);
    if (!T.worm) A.push(['orbit', 'Stabilize orbit'], ['stop', 'Stop'], ['rev', 'Reverse']);
    if (PLANETS.has(b.type) || GIANTS.has(b.type) || b.type === 'moon' || T.planetLook) A.push(['moon', 'Add moon']);
    if ((PLANETS.has(b.type) || GIANTS.has(b.type) || T.planetLook)) A.push(['rings', b.rings ? 'Remove rings' : 'Add rings']);
    if (T.life) A.push(['age', b.type === 'protostar' ? 'Ignite now' : b.type === 'redgiant' ? 'Shed its shell' : b.type === 'supergiant' ? 'Go supernova' : 'Skip to old age']);
    if (T.tex || T.lumpy) A.push(['look', 'New look']);
    if (!T.worm) A.push(['clone', 'Clone']);
    A.push(['boom', 'Detonate'], ['del', 'Delete']);
    $('#ibtns').innerHTML = A.map(a => `<button data-a="${a[0]}" class="${a[0] === 'del' || a[0] === 'boom' ? 'danger' : ''}${(a[0] === 'follow' && cam.follow === b.id) || (a[0] === 'pin' && b.fixed && !T.worm) || (a[0] === 'pilot' && UI.pilot === b.id) ? ' on' : ''}">${a[1]}</button>`).join('');
    const pvc = $('#ipv'); drawPreview(pvc, b, inspSr(b));
  }
  $('#itype').textContent = T.label + (b.fixed && !T.worm ? ' · pinned' : '') + (UI.pilot === b.id ? ' · your ship' : '');
  $('#imassv').textContent = fmt(b.m); $('#ihuev').textContent = Math.round(b.hue || 0) + '°';
  const set = (k, v, c = '') => { const e = $('#k_' + k); if (e.textContent !== v) e.textContent = v; e.className = c; };
  set('mass', fmt(b.m)); set('rad', fmt(b.r));
  const o = orbitInfo(b);
  set('spd', o ? o.v.toFixed(2) + ' rel.' : Math.hypot(b.vx, b.vy).toFixed(2));
  set('par', o ? o.p.name : 'Nothing'); set('dist', o ? fmt(o.r) : '—');
  set('per', o ? (o.bound ? (o.period / YEAR).toFixed(2) + ' yr' : 'Escaping') : '—', o && !o.bound ? 'meh' : '');
  set('ecc', o && o.bound ? o.e.toFixed(3) : '—');
  if (UI.fN % 16 === 0 || full) { const st = o && o.bound && !T.worm && !b.fixed ? stabilityOf(b.x, b.y, b.m, b) : null; set('stab', st ? st[1] : '—', st ? ['badc', 'meh', 'good'][st[0]] : ''); }
  const tk = T.stellar && !T.planetLook ? null : tempAt(b.x, b.y, b);
  set('temp', tk == null ? (T.bh ? '—' : 'Stellar') : Math.round(tk - 273) + ' °C');
  const h = tk == null ? starLife(b) : habitText(b, tk); set('hab', h[0], h[1]);
  set('age', (b.age / YEAR).toFixed(1) + ' yr');
}
function inspSr(b) { const T = TYPES[b.type]; return T.pv ?? 20; }
const ACT = {
  follow(b) { cam.follow = cam.follow === b.id ? 0 : b.id; if (cam.follow) { cam.fx = b.x; cam.fy = b.y; } },
  pin(b) { pushUndo(); b.fixed = !b.fixed; if (b.fixed) { b.vx = 0; b.vy = 0; } },
  pilot(b) { if (UI.pilot === b.id) stopPilot(); else startPilot(b); },
  orbit(b) {
    pushUndo(); const p = primaryOf(b.x, b.y, b, b.m); if (!p) return toast('Nothing heavy enough to orbit');
    const h = (b.x - p.x) * (b.vy - p.vy) - (b.y - p.y) * (b.vx - p.vx), v = circVel(b.x, b.y, p, Math.sign(h) || SET.orbitDir, b.m); b.vx = v.vx; b.vy = v.vy; toast(`${b.name} now circles ${p.name}`);
  },
  stop(b) { pushUndo(); const p = primaryOf(b.x, b.y, b, b.m); b.vx = p ? p.vx : 0; b.vy = p ? p.vy : 0; },
  rev(b) { pushUndo(); const p = primaryOf(b.x, b.y, b, b.m), px = p ? p.vx : 0, py = p ? p.vy : 0; b.vx = 2 * px - b.vx; b.vy = 2 * py - b.vy; },
  moon(b) {
    pushUndo(); const d = b.r * (b.rings ? 3.4 : 2.6) + 12 + Math.random() * b.r;
    const m = orbitAround(b, 'moon', d, { user: true, m: Math.min(3, b.m / 14) }); if (m) { Snd.pop(); toast(`${m.name} now orbits ${b.name}`); }
  },
  rings(b) { pushUndo(); b.rings = b.rings ? null : makeRings(b); },
  look(b) { pushUndo(); b.seed = (Math.random() * 1e9) | 0; b.tex = null; if (b.shape) makeShape(b); if (b.rings) b.rings = makeRings(b); },
  clone(b) {
    pushUndo(); const p = primaryOf(b.x, b.y, b, b.m), a = Math.random() * TAU, d = b.r * 3 + 20;
    const c = addBody(makeBody(b.type, b.x + Math.cos(a) * d, b.y + Math.sin(a) * d, b.vx, b.vy, { m: b.m, rs: b.rs, hue: b.hue, user: true, col: b.col, rings: b.rings ? JSON.parse(JSON.stringify(b.rings)) : false }));
    if (c && p) { const h = (b.x - p.x) * (b.vy - p.vy) - (b.y - p.y) * (b.vx - p.vx), v = circVel(c.x, c.y, p, Math.sign(h) || 1, c.m); c.vx = v.vx; c.vy = v.vy; }
    if (c) { openInsp(c); Snd.pop(); }
  },
  age(b) { pushUndo(); ageStar(b); if (UI.sel !== b.id) return; if (b.dead) closeInsp(); else fillInsp(true); },
  boom(b) { pushUndo(); closeInsp(); detonate(b); },
  del(b) { pushUndo(); poof(b); kill(b); closeInsp(); if (TYPES[b.type].worm) { const L = W.map.get(b.link); if (L) { poof(L); kill(L); } } }
};
function poof(b) { const col = bodyColor(b); puff(b.x, b.y, shade(col, .9), 10, .4, Math.max(2, b.r * .5)); burst(b.x, b.y, col, 12, .8, { k: 'glow', life: 30, size: 1.5 }); }
function orbitAround(p, type, dist, o = {}) {
  const a = o.ang ?? rand(0, TAU), x = p.x + Math.cos(a) * dist, y = p.y + Math.sin(a) * dist, m = o.m ?? TYPES[type].m;
  const v = Math.sqrt(SET.G * (p.m + m) / dist) * (o.v ?? 1) * (o.dir ?? SET.orbitDir);
  return addBody(makeBody(type, x, y, p.vx - Math.sin(a) * v, p.vy + Math.cos(a) * v, Object.assign({}, o, { m })));
}

/* ================= modals ================= */
function openModal(html) { $('#mbody').innerHTML = html; $('#modal').hidden = false; UI.modal = true; setTimeout(() => { const f = $('#mbody button, #mbody input'); if (f) f.focus({ preventScroll: true }); }, 30); }
function closeModal() { $('#modal').hidden = true; UI.modal = false; }
const SCEN = [
  ['real', 'Our Solar System', 'The Sun, Mercury to Neptune and their best-known moons, on orbits that hold.'],
  ['solar', 'Solar system', 'A sunny system with eight worlds, moons, an asteroid belt and a comet.'],
  ['nursery', 'Star nursery', 'Stars of every kind, from newborn protostars to a dying red supergiant.'],
  ['binary', 'Binary stars', 'Two suns dancing, with worlds orbiting one, the other, or both.'],
  ['ballet', 'Three-body ballet', 'Three stars chasing each other along a figure eight. It won’t last forever.'],
  ['bh', 'Black hole feast', 'A hungry black hole, a doomed star and a swirl of hot debris.'],
  ['galaxy', 'Galaxy collision', 'Two spiral galaxies on a collision course. Watch the tidal tails.'],
  ['rings', 'Ring factory', 'A wandering moon dips inside its giant’s Roche limit and is torn into rings.'],
  ['disk', 'Planet nursery', 'A young star in a disk of planetesimals. Speed up time and watch worlds grow.'],
  ['defend', 'Defend the planet', 'Pilot a ship and blast six waves of asteroids before they hit home.'],
  ['exotic', 'Pulsar and wormholes', 'A spinning pulsar, a white dwarf and a wormhole pair swallowing comets.'],
  ['flyby', 'Rogue star flyby', 'A red dwarf barrels straight through a calm planetary system.'],
  ['empty', 'Empty space', 'Nothing but you and the void. Make something.']
];
function scenModal() {
  openModal(`<h2>Scenarios</h2><p>Pick a universe to start from. Your current one can be brought back with Undo.</p><div class="cards">${SCEN.map(s => `<button class="card" data-scen="${s[0]}"><b>${s[1]}</b><span>${s[2]}</span></button>`).join('')}</div>`);
}
function helpModal() {
  const keys = [['Space', 'Pause / play'], ['.', 'Step forward'], ['[  ]', 'Slower / faster'], ['V', 'Select & move'], ['B', 'Create'], ['S', 'Asteroid spray'], ['A', 'Gravity well'], ['R', 'Repulsor'], ['X', 'Detonate'], ['E', 'Eraser'], ['H', 'Pan'], ['O', 'Auto-orbit on/off'], ['Shift + click', 'Orbit the other way'], ['F', 'Follow selected'], ['Home', 'Fit everything'], ['T G Z L K Y C', 'Trails, grid, zones, labels, vectors, preview, cinematic'], ['Del', 'Delete selected'], ['Ctrl+Z / Ctrl+Y', 'Undo / redo'], ['U', 'Hide interface'], ['M', 'Sound on/off'], ['Esc', 'Cancel / deselect'], ['Right-drag or wheel', 'Pan / zoom'], ['W A S D, Space', 'Fly and fire your ship'], ['Shift (flying)', 'Boost'], ['Esc or × (flying)', 'Leave the ship']];
  openModal(`<h2>How to play</h2><p>Orbitoy is a sandbox with real gravity: every heavy object pulls on every other. Pick something from the tray at the bottom, click to place it, or drag to throw it. With auto-orbit on, a click drops it into a neat circular orbit around whatever pulls on it hardest.</p>
  <h3>Things to try</h3><p>Throw a moon at a planet fast enough and it shatters. Keep feeding a gas giant until it becomes a brown dwarf, then a star. Overfeed a blue giant for a supernova. Drop a black hole into a busy system. Put an Earth-like world in the green habitable zone and watch its climate. Spawn a spaceship and fly it yourself.</p>
  <h3>Why planets sometimes fly away</h3><p>Inside a planet’s sphere of influence (turn on zones with Z) its own gravity beats the star’s. By default a planet only pulls on bodies inside its sphere of influence (its moons, or anything passing close), like the real Solar System where planets barely disturb each other. Turn on “Planets pull on each other” in Settings for full N-body gravity, where crowded systems slowly fall apart; the placement preview then tells you whether an orbit will last.</p>
  <h3>Stars grow old</h3><p>Stars burn for a set time. A Sun-like star swells into a red giant, then sheds a glowing shell and leaves a white dwarf. A blue giant becomes a red supergiant and explodes. Select a star to see how long it has left, or skip straight to old age.</p>
  <h3>Keys</h3><div class="keys">${keys.map(k => `<div><span>${k[1]}</span><kbd>${k[0]}</kbd></div>`).join('')}</div>
  <h3>Physics notes</h3><p>Gravity uses Newton’s law with velocity-Verlet integration. Collisions merge, crater or shatter depending on impact speed versus escape velocity. Bodies that wander inside a giant’s Roche limit are torn apart. Temperatures come from the light of every star, so worlds freeze, thaw and boil as they move.</p>`);
}
function achModal() {
  openModal(`<h2>Discoveries</h2><p>${ACH.size} of ${ACHS.length} found. They stay in this browser.</p><div class="ach">${ACHS.map(a => `<div class="medal ${ACH.has(a[0]) ? 'got' : ''}"><i></i><div><b>${a[1]}</b><span>${a[2]}</span></div></div>`).join('')}</div>`);
}
function slotInfo(i) { return store.get('slot' + i, null); }
function saveModal() {
  const rows = [1, 2, 3, 4].map(i => {
    const s = slotInfo(i);
    return `<div class="slot"><div><b>Slot ${i}</b><small>${s ? esc(s.name) + ' · ' + s.n + ' objects · ' + esc(s.when) : 'Empty'}</small></div><button data-save="${i}">Save here</button>${s ? `<button data-load="${i}">Load</button><button class="danger" data-delslot="${i}">Delete</button>` : ''}</div>`;
  }).join('');
  const au = store.get('auto', null);
  openModal(`<h2>Save and load</h2><p>Worlds are saved in this browser. To move one elsewhere, copy its world code and paste it on the other device.</p>
  <div class="slots">${rows}${au ? `<div class="slot"><div><b>Autosave</b><small>${au.n} objects · ${esc(au.when)}</small></div><button data-load="auto">Load</button></div>` : ''}</div>
  <h3>World code</h3><div class="row"><button id="bcopy">Copy world code</button><button id="bimport">Load pasted code</button></div>
  <textarea id="codebox" aria-label="World code" placeholder="Paste a world code here"></textarea>`);
}
function settingsModal() {
  const tg = (id, on) => `<button id="${id}" class="sw ${on ? 'on' : ''}">${on ? 'On' : 'Off'}</button>`;
  openModal(`<h2>Settings</h2><p>Changes apply right away and are remembered in this browser.</p><div class="set" style="margin-top:14px">
  <label for="sG">Gravity strength</label><div class="sl" style="grid-template-columns:minmax(0,1fr) 48px"><input type="range" id="sG" min="0.2" max="3" step="0.05" value="${SET.G}"><span id="sGv">${SET.G}×</span></div>
  <label for="sC">Collisions</label><select id="sC">${[['real', 'Realistic: merge, crater or shatter'], ['merge', 'Always merge'], ['bounce', 'Bounce off'], ['off', 'Pass through']].map(o => `<option value="${o[0]}" ${SET.coll === o[0] ? 'selected' : ''}>${o[1]}</option>`).join('')}</select>
  <label for="sP">Planets pull on each other</label>${tg('sP', SET.pp)}
  <label for="sE">Stellar evolution</label>${tg('sE', SET.evo)}
  <label for="sY">Stars age</label>${tg('sY', SET.aging)}
  <label for="sT">Tidal disruption</label>${tg('sT', SET.tidal)}
  <label for="sK">Climate change</label>${tg('sK', SET.climate)}
  <label for="sD">Auto-orbit direction</label><select id="sD"><option value="1" ${SET.orbitDir === 1 ? 'selected' : ''}>Clockwise</option><option value="-1" ${SET.orbitDir === -1 ? 'selected' : ''}>Counter-clockwise</option></select>
  <label for="sL">Trail length</label><div class="sl" style="grid-template-columns:minmax(0,1fr) 48px"><input type="range" id="sL" min="20" max="600" step="10" value="${SET.trailLen}"><span id="sLv">${SET.trailLen}</span></div>
  <label for="sQ">Graphics quality</label><select id="sQ">${['Low', 'Medium', 'High'].map((n, i) => `<option value="${i}" ${SET.quality === i ? 'selected' : ''}>${n}</option>`).join('')}</select>
  <label for="sM">Object limit</label><div class="sl" style="grid-template-columns:minmax(0,1fr) 48px"><input type="range" id="sM" min="300" max="4000" step="100" value="${SET.maxBodies}"><span id="sMv">${SET.maxBodies}</span></div>
  <label for="sV">Sound volume</label><input type="range" id="sV" min="0" max="1" step="0.05" value="${SET.vol}">
  <label for="sA">Ambient music</label>${tg('sA', SET.music)}
  </div><div class="row" style="margin-top:16px"><button id="sReset">Reset settings</button><button id="sAch" class="danger">Reset discoveries</button></div>`);
}
function welcomeModal() {
  openModal(`<h2>Welcome to Orbitoy</h2><p>A pocket universe with real gravity, where every planet, star and black hole is a soft, glossy toy. A solar system is already spinning behind this card.</p>
  <div class="cards"><button class="card on" data-close="1"><b>Play with this system</b><span>Pick a planet in the tray and click near the star.</span></button><button class="card" data-scen="galaxy"><b>Galaxy collision</b><span>Two spirals, one big mess.</span></button><button class="card" data-scen="defend"><b>Defend the planet</b><span>Fly a ship and shoot asteroids.</span></button><button class="card" data-scen="empty"><b>Empty space</b><span>Start from nothing.</span></button></div>
  <div class="row" style="margin-top:14px"><button id="bwhelp">Show controls</button></div>`);
  store.set('seen', 1);
}
function saveSettings() { store.set('settings', SET); }
function applySetting(id, el) {
  switch (id) {
    case 'sG': SET.G = +el.value; $('#sGv').textContent = SET.G + '×'; break;
    case 'sC': SET.coll = el.value; break;
    case 'sD': SET.orbitDir = +el.value; break;
    case 'sL': SET.trailLen = +el.value; $('#sLv').textContent = el.value; break;
    case 'sQ': SET.quality = +el.value; for (const b of W.bodies) b.tex = null; for (const k in PV) PV[k].tex = null; resize(); renderItems(); break;
    case 'sM': SET.maxBodies = +el.value; $('#sMv').textContent = el.value; break;
    case 'sV': SET.vol = +el.value; Snd.vol = SET.vol; Snd.setVol(); break;
  }
  saveSettings();
}
$('#modal').addEventListener('input', e => { if (e.target.tagName !== 'SELECT' && e.target.id && e.target.id[0] === 's' && e.target.id.length === 2) applySetting(e.target.id, e.target); });
$('#modal').addEventListener('change', e => { if (e.target.tagName === 'SELECT') applySetting(e.target.id, e.target); });
$('#modal').addEventListener('click', e => {
  if (e.target === $('#modal')) return closeModal();
  const t = e.target.closest('button'); if (!t) return;
  Snd.init(); Snd.click();
  const d = t.dataset;
  if (d.scen) { closeModal(); loadScenario(d.scen, true); return; }
  if (d.close) { closeModal(); return; }
  if (d.save) {
    const data = serWorld(), now = new Date();
    const ok = store.set('slot' + d.save, { name: (UI.scenName || 'My universe'), n: data.bodies.length, when: now.toLocaleDateString() + ' ' + now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }), data });
    toast(ok ? 'Saved to slot ' + d.save : 'This browser would not save. Copy the world code instead.'); saveModal(); return;
  }
  if (d.load) { const s = store.get(d.load === 'auto' ? 'auto' : 'slot' + d.load, null); if (s && s.data) { pushUndo(); loadWorld(s.data); closeInsp(); stopPilot(); fitAll(); closeModal(); toast('World loaded'); } return; }
  if (d.delslot) { store.del('slot' + d.delslot); saveModal(); return; }
  switch (t.id) {
    case 'mclose': closeModal(); break;
    case 'bwhelp': helpModal(); break;
    case 'bcopy': {
      const code = btoa(unescape(encodeURIComponent(JSON.stringify(serWorld()))));
      $('#codebox').value = code;
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(code).then(() => toast('World code copied'), () => { $('#codebox').select(); toast('Select the code and copy it'); });
      else { $('#codebox').select(); toast('Select the code and copy it'); }
      break;
    }
    case 'bimport': {
      try { const d2 = JSON.parse(decodeURIComponent(escape(atob($('#codebox').value.trim())))); if (!d2.bodies) throw 0; pushUndo(); loadWorld(d2); closeInsp(); stopPilot(); fitAll(); closeModal(); toast('World loaded from code'); }
      catch (err) { toast('That code could not be read'); }
      break;
    }
    case 'sE': case 'sT': case 'sK': case 'sA': case 'sP': case 'sY': {
      const key = { sE: 'evo', sT: 'tidal', sK: 'climate', sA: 'music', sP: 'pp', sY: 'aging' }[t.id]; SET[key] = !SET[key]; t.classList.toggle('on', SET[key]); t.textContent = SET[key] ? 'On' : 'Off';
      if (key === 'music') Snd.ambient(SET.music);
      saveSettings(); break;
    }
    case 'sReset': Object.assign(SET, SET_DEFAULT); saveSettings(); Snd.vol = SET.vol; Snd.setVol(); Snd.ambient(false); settingsModal(); refreshChrome(); toast('Settings reset'); break;
    case 'sAch': ACH.clear(); store.set('ach', []); toast('Discoveries reset'); break;
  }
});

/* ================= scenarios ================= */
function zeroMomentum() { let px = 0, py = 0, M = 0; for (const b of W.bodies) { if (b.fixed || TYPES[b.type].light) continue; px += b.vx * b.m; py += b.vy * b.m; M += b.m; } if (!M) return; for (const b of W.bodies) { if (b.fixed) continue; b.vx -= px / M; b.vy -= py / M; } }
function view(x, y, span) { cam.follow = 0; cam.tx = x; cam.ty = y; cam.tz = Math.min(VW, VH) / span; }
function belt(p, r0, r1, n, o = {}) {
  for (let i = 0; i < n; i++) { const d = rand(r0, r1); orbitAround(p, o.type || 'asteroid', d, { m: rand(o.m0 || .12, o.m1 || .4), rs: o.rs, col: o.col ? mixc(o.col, pick(o.col2 || [o.col]), Math.random()) : undefined, v: 1 + rand(-(o.jit || .01), o.jit || .01), hue: rand(-15, 15) }); }
}
const BUILD = {
  real() {
    // Our Solar System. Distances keep the real order and roughly the real ratios (compressed), masses keep the
    // real ranking but are evened out so worlds stay big enough to see; neighbours sit far enough apart in Hill
    // radii that the Sun holds every planet. rs keeps light worlds their usual on-screen size.
    const s = addBody(makeBody('yellow', 0, 0, 0, 0, { name: 'Sun', hue: 0, m: 13000 }));
    orbitAround(s, 'rocky', 515, { name: 'Mercury', m: 1, rs: 1.4, hue: 25, ang: 2.1 });
    orbitAround(s, 'toxic', 893, { name: 'Venus', m: 6, rs: 1.2, hue: -8, ang: 4.4 });
    const e = orbitAround(s, 'terran', 1200, { name: 'Earth', m: 12, rs: 1.05, hue: 0, ang: .4 }); orbitAround(e, 'moon', 25, { name: 'Moon', m: .4, rs: 1.1, hue: 0 });
    const ma = orbitAround(s, 'rocky', 1750, { name: 'Mars', m: 2, rs: 1.3, hue: -6, ang: 5.6 });
    belt(s, 2650, 3250, 200, { m0: .015, m1: .05, rs: 1.9, jit: .004 });
    const j = orbitAround(s, 'gas', 5290, { name: 'Jupiter', m: 40, rs: 1.37, hue: 0, ang: 1.2 });
    [['Io', 92, 30], ['Europa', 115, -20], ['Ganymede', 140, 0], ['Callisto', 165, 15]].forEach(([n, d, h]) => orbitAround(j, 'moon', d, { name: n, m: .45, rs: 1.3, hue: h }));
    const sa = orbitAround(s, 'ringed', 9100, { name: 'Saturn', m: 25, rs: 1.39, hue: 0, ang: 3.5 }); orbitAround(sa, 'moon', 155, { name: 'Titan', m: .45, rs: 1.5, hue: 35 });
    const u = orbitAround(s, 'icegiant', 17150, { name: 'Uranus', m: 10, rs: 1.41, hue: -10, ang: 5.2 }); orbitAround(u, 'moon', 62, { name: 'Titania', m: .3, rs: 1.3 });
    const n = orbitAround(s, 'icegiant', 25600, { name: 'Neptune', m: 11, rs: 1.37, hue: 22, ang: .9 }); orbitAround(n, 'moon', 66, { name: 'Triton', m: .35, rs: 1.3, hue: -15, dir: -SET.orbitDir });
    orbitAround(s, 'comet', 21000, { name: 'Halley', v: .26, ang: 2.7 });
    zeroMomentum(); view(0, 0, 3800);
    laterToast('Zoom out to find Jupiter, Saturn, Uranus and Neptune', '', 1600);
  },
  nursery() {
    // A gallery of stellar life stages, far enough apart that they barely disturb each other.
    const P = [['protostar', -6400, -2600, 'Newborn'], ['brown', -3600, -3000, 'Ember dwarf'], ['red', -800, -3200, 'Proxima'], ['orange', 2600, -3000, 'Amber'],
      ['yellow', -5600, 2600, 'Helios'], ['blue', -1400, 2900, 'Rigel'], ['redgiant', 2400, 2600, 'Aldebaran'], ['white', 5600, -900, 'Sirius B'], ['supergiant', 7400, 2800, 'Betelgeuse'], ['magnetar', -8600, 0, 'Crackle']];
    for (const [t, x, y, n] of P) { const b = addBody(makeBody(t, x, y, 0, 0, { name: n })); b.fixed = true; }
    const h = W.bodies.find(b => b.name === 'Helios'); orbitAround(h, 'terran', 520, { name: 'Verdant', m: 12 }); orbitAround(h, 'gas', 900, { name: 'Bulwark', m: 40 });
    const a = W.bodies.find(b => b.name === 'Amber'); orbitAround(a, 'desert', 300, { name: 'Dune', m: 8 });
    view(0, 0, 17000);
    laterToast('Stars are pinned so you can compare them. Select one and use “Skip to old age” to see what it becomes.', '', 1600);
  },
  solar() {
    // Planet masses are small fractions of the star's (0.02-0.3%), neighbours sit several Hill radii apart and off
    // each other's strong resonances, so the system stays orderly. rs keeps the light worlds as big on screen as usual.
    const s = addBody(makeBody('yellow', 0, 0, 0, 0, { name: 'Sol Prime', hue: 0, m: 13000 }));
    orbitAround(s, 'lava', 450, { name: 'Ember', m: 3, rs: 2 });
    orbitAround(s, 'toxic', 720, { name: 'Veil', m: 4, rs: 2 });
    const e = orbitAround(s, 'terran', 1200, { name: 'Gaia', hue: 0, m: 40, rs: 1.1 }); orbitAround(e, 'moon', 36, { name: 'Luna', m: 1 });
    const r = orbitAround(s, 'rocky', 2000, { name: 'Rust', m: 3, rs: 1.7 }); orbitAround(r, 'asteroid', 25, { name: 'Pebble', m: .2 });
    orbitAround(s, 'ice', 2700, { name: 'Frost', m: 2, rs: 2.1 });
    belt(s, 3250, 3650, 170, { m0: .015, m1: .05, rs: 1.9, jit: .004 });
    const g = orbitAround(s, 'gas', 5200, { name: 'Jovan', m: 40, rs: 1.32 }); [74, 98, 124, 150].forEach((d, i) => orbitAround(g, 'moon', d, { m: .45, rs: 1.4, hue: [-30, 10, 40, 0][i] }));
    const rg = orbitAround(s, 'ringed', 8800, { name: 'Halo', m: 30, rs: 1.355 }); orbitAround(rg, 'moon', 115, { m: .45, rs: 1.4 }); orbitAround(rg, 'moon', 160, { m: .45, rs: 1.4, hue: 30 });
    const ig = orbitAround(s, 'icegiant', 13500, { name: 'Glacia', m: 15, rs: 1.386 }); orbitAround(ig, 'moon', 85, { m: .45, rs: 1.4, hue: -40 });
    orbitAround(s, 'comet', 6800, { name: 'Wanderer', v: .4 });
    zeroMomentum(); view(0, 0, 2900);
  },
  binary() {
    const A = addBody(makeBody('blue', -91, 0, 0, -.75, { name: 'Aster' })), B = addBody(makeBody('red', 609, 0, 0, 4.98, { name: 'Brann' }));
    orbitAround(A, 'lava', 210, { name: 'Cinder' }); orbitAround(B, 'desert', 85, { name: 'Shard' });
    const C = { x: 0, y: 0, vx: 0, vy: 0, m: 23000 };
    orbitAround(C, 'terran', 2600, { name: 'Twinlight', m: 60 }); orbitAround(C, 'ocean', 3300, { name: 'Tide' });
    const g = orbitAround(C, 'gas', 4300, { name: 'Colossus' }); orbitAround(g, 'moon', 100, {}); orbitAround(g, 'moon', 150, { hue: 30 });
    belt(C, 5200, 5500, 140);
    zeroMomentum(); view(0, 0, 6400);
  },
  ballet() {
    const L = 450, M = 5000, vs = Math.sqrt(SET.G * M / L);
    const P = [[.97000436, -.24308753], [-.97000436, .24308753], [0, 0]], V = [[.466203685, .43236573], [.466203685, .43236573], [-.93240737, -.86473146]];
    ['yellow', 'red', 'blue'].forEach((t, i) => addBody(makeBody(t, P[i][0] * L, P[i][1] * L, V[i][0] * vs, V[i][1] * vs, { m: M, name: ['Alba', 'Rhea', 'Cyan'][i] })));
    view(0, 0, 1500);
  },
  bh() {
    const h = addBody(makeBody('blackhole', 0, 0, 0, 0, { m: 40000, name: 'The Maw' }));
    belt(h, 260, 640, 260, { col: [255, 150, 90], col2: [[255, 200, 120], [200, 90, 70]], m0: .1, m1: .3 });
    orbitAround(h, 'yellow', 1400, { m: 6000, name: 'Doomed', v: .38, ang: 0 });
    orbitAround(h, 'lava', 1900, { name: 'Scorch' }); orbitAround(h, 'rocky', 2400, {});
    const r = orbitAround(h, 'red', 3200, { name: 'Witness' }); orbitAround(r, 'ice', 140, {});
    zeroMomentum(); view(0, 0, 2600);
  },
  galaxy() {
    const G1 = addBody(makeBody('blackhole', -1700, -650, 1.75, .1, { m: 20000, name: 'Core A' })), G2 = addBody(makeBody('blackhole', 1700, 650, -1.75, -.1, { m: 20000, name: 'Core B' }));
    const cols = [[200, 220, 255], [255, 232, 200], [255, 205, 170], [170, 200, 255], [255, 255, 255]];
    [[G1, 1], [G2, -1]].forEach(([g, dir]) => {
      for (let i = 0; i < 620; i++) {
        const arm = i % 2, rr = 150 + Math.pow(Math.random(), .8) * 780, a = arm * Math.PI + Math.log(rr / 100) * 2.4 * dir + rand(-.35, .35);
        const x = g.x + Math.cos(a) * rr, y = g.y + Math.sin(a) * rr, v = Math.sqrt(SET.G * g.m / rr) * dir;
        const c = rr < 300 ? mixc([255, 225, 170], pick(cols), Math.random() * .5) : pick(cols);
        addBody(makeBody('mini', x, y, g.vx - Math.sin(a) * v, g.vy + Math.cos(a) * v, { col: c, name: 'Star' }));
      }
    });
    view(0, 0, 5200);
  },
  rings() {
    const g = addBody(makeBody('ringed', 0, 0, 0, 0, { m: 900, rs: GIANT_RS, name: 'Saturnine', rings: false }));
    belt(g, 88, 140, 460, { col: [225, 228, 236], col2: [[200, 214, 230], [236, 222, 196]], m0: .04, m1: .12 });
    orbitAround(g, 'moon', 165, { m: .9, name: 'Shepherd' });
    orbitAround(g, 'moon', 190, { m: 6, name: 'Icarus', v: .75, ang: -1.2, hue: -20 });
    orbitAround(g, 'moon', 300, { m: 3, name: 'Distant' });
    zeroMomentum(); view(0, 0, 640);
  },
  disk() {
    const s = addBody(makeBody('yellow', 0, 0, 0, 0, { name: 'Natal' }));
    for (let i = 0; i < 700; i++) { const d = 300 + Math.pow(Math.random(), .7) * 1700; orbitAround(s, 'asteroid', d, { m: rand(.2, .45), v: 1 + rand(-.05, .05), col: mixc([170, 140, 110], [140, 150, 170], Math.random()) }); }
    zeroMomentum(); view(0, 0, 3200);
    laterToast('Tip: speed time up to 16× and watch planetesimals collide and grow', '', 1200);
  },
  defend() {
    const h = addBody(makeBody('terran', 0, 0, 0, 0, { m: 60, name: 'Home', hue: 0, fixed: true }));
    orbitAround(h, 'moon', 80, { name: 'Selene' });
    const s = orbitAround(h, 'ship', 130, { name: 'Defender 1' });
    W.script = { kind: 'defend', home: h.id, wave: 0, hp: 100, next: 120, kills: 0 };
    view(0, 0, 900);
    if (s) { s.ang = Math.atan2(s.vy, s.vx); startPilot(s); }
    laterToast(matchMedia('(pointer:coarse)').matches ? 'Asteroids are coming. Fly with the pad below and tap Fire.' : 'Asteroids are coming. Fly with W A S D and fire with Space.', 'big', 400);
  },
  exotic() {
    const n = addBody(makeBody('neutron', 0, 0, 0, 0, { name: 'Lighthouse' }));
    orbitAround(n, 'rocky', 420, { name: 'Strobe' }); orbitAround(n, 'ice', 720, { name: 'Pale' });
    belt(n, 1050, 1200, 110);
    const w = orbitAround(n, 'white', 2600, { name: 'Ghost', m: 4000 }); orbitAround(w, 'desert', 160, { name: 'Ash' });
    const a = addBody(makeBody('wormhole', -1500, -1100, 0, 0, { name: 'Gate A' })), b = addBody(makeBody('wormhole', 1700, 900, 0, 0, { name: 'Gate B' })); a.link = b.id; b.link = a.id;
    for (let i = 0; i < 6; i++) addBody(makeBody('comet', -1500 - 420 - i * 220, -1100 - 210 - i * 110, 2.3, 1.15, { name: 'Comet ' + (i + 1) }));
    zeroMomentum(); view(0, 0, 4600);
  },
  flyby() {
    const s = addBody(makeBody('yellow', 0, 0, 0, 0, { name: 'Calm' }));
    orbitAround(s, 'rocky', 420); orbitAround(s, 'terran', 820, { name: 'Serene', m: 60 }); const g = orbitAround(s, 'gas', 1500); orbitAround(g, 'moon', 100);
    orbitAround(s, 'icegiant', 2300); belt(s, 1000, 1150, 90);
    zeroMomentum();
    addBody(makeBody('red', -4600, 950, 3.6, 0, { name: 'Intruder', m: 5000 }));
    view(-800, 0, 5000);
  },
  empty() { view(0, 0, 1600); }
};
function laterToast(msg, kind, ms) { const gen = UI.scenGen; setTimeout(() => { if (UI.scenGen === gen) toast(msg, kind); }, ms); }
function loadScenario(id, undoable) {
  UI.scenGen = (UI.scenGen || 0) + 1;
  if (undoable) pushUndo();
  stopPilot(); closeInsp(); loadWorld({ bodies: [] }); W.script = null; cam.follow = 0;
  BUILD[id](); computeAcc(); updateLights();
  const s = SCEN.find(x => x[0] === id); UI.scenName = s ? s[1] : 'Universe';
  cam.x = cam.tx; cam.y = cam.ty; cam.z = cam.tz * .6;
  if (FL.on) { cam.z = FL.prevZ * .6; FL.z0 = cam.z; FL.t0 = RT; }
  if (undoable) toast(UI.scenName);
}

/* ================= pilot & mini-game ================= */
function startPilot(b) {
  if (SPEEDS[UI.spd] > 1) { UI.spdBefore = UI.spd; UI.spd = SPEEDS.indexOf(1); toast('Time set to 1× while you fly'); }
  UI.pilot = b.id; cam.follow = b.id; cam.fx = b.x; cam.fy = b.y;
  enterFlight();
  $('#hud').style.display = W.script && W.script.kind === 'defend' ? 'block' : 'none'; refreshChrome();
}
function stopPilot() { if (!UI.pilot) return; const s = W.map.get(UI.pilot); if (s) { s.tx = 0; s.ty = 0; s.thr = 0; s.rthr = false; } UI.pilot = 0; UI.respawn = 0; Snd.thrust(false); UI.keys.clear(); UI.leaving = false; UI.predShip = null;
  if (UI.spdBefore != null) { UI.spd = UI.spdBefore; UI.spdBefore = null; } $('#hud').style.display = 'none';
  if (FL.on) { FL.on = false; clearTimeout(FL.timer); document.body.classList.remove('flight', 'flight-out'); cam.follow = 0; if (FL.prevZ) cam.tz = FL.prevZ; }
  refreshChrome(); if (UI.sel) fillInsp(true); }

/* ================= flight mode ================= */
const FL = { on: false, out: 0, t0: 0, dur: 1500, z0: 1, zT: 1.4, prevZ: 0, streaks: [], timer: 0 };
function enterFlight() {
  if (FL.on) return;
  FL.on = true; FL.out = 0; FL.t0 = RT; FL.z0 = cam.z; FL.prevZ = cam.tz; FL.zT = clamp(cam.tz, 1.4, 2.2); cam.tz = FL.zT;
  FL.streaks = Array.from({ length: 150 }, () => [rand(0, TAU), rand(.05, 1), rand(.5, 1.6), rand(.3, 1)]);
  closeInsp(); cancelDrag(); UI.hover = 0; cv.className = ''; if (SET.cine) { SET.cine = false; refreshChrome(); }
  document.body.classList.remove('flight-out'); document.body.classList.add('flight');
  Snd.whoosh();
}
// the × button: the ship blows up and the editor comes back
function leaveFlight() {
  if (!FL.on || FL.out) return;
  FL.out = RT; UI.leaving = true; UI.keys.clear(); Snd.thrust(false); UI.predShip = null;
  const s = W.map.get(UI.pilot); if (s) shipDown(s, true);
  if (W.script && W.script.kind === 'defend') W.script = null;
  $('#hud').style.display = 'none';
  document.body.classList.add('flight-out');
  FL.timer = setTimeout(stopPilot, 1150);
}
function flightCam() {
  if (!FL.on || FL.out) return;
  const k = (RT - FL.t0) / FL.dur; if (k >= 1 || k < 0) return;
  const e = k < .5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2;
  cam.z = Math.exp(lerp(Math.log(FL.z0), Math.log(FL.zT), e));
}
function setTxt(id, v) { const el = $(id); if (el._v !== v) { el.textContent = v; el._v = v; } }
function flightHud() {
  const s = W.map.get(UI.pilot);
  if (!s) { for (const id of ['#fvel', '#falt', '#fref', '#fhdg']) setTxt(id, '—'); setTxt('#fst', UI.leaving ? 'Ejected' : 'Respawning…'); $('#fthr').style.width = '0%'; return; }
  const p = primaryOf(s.x, s.y, s, 0), vx = s.vx - (p ? p.vx : 0), vy = s.vy - (p ? p.vy : 0), v = Math.hypot(vx, vy);
  const r = p ? Math.hypot(s.x - p.x, s.y - p.y) : 0, alt = p ? Math.max(0, r - p.r - s.r) : 0;
  let st = 'Drifting';
  if (p) st = alt < 2 && v < .2 ? 'Landed' : v * v / 2 - SET.G * p.m / r < 0 ? 'In orbit' : 'Escaping';
  if (st !== 'Landed' && UI.predShip && UI.predShip.hit) st = 'Impact ahead';
  if (UI.paused) st = 'Paused';
  setTxt('#fvel', v.toFixed(2)); setTxt('#falt', p ? fmt(alt) : '—'); setTxt('#fref', p ? p.name : 'Deep space');
  setTxt('#fhdg', String(Math.round(((s.ang * 180 / Math.PI + 90) % 360 + 360) % 360)).padStart(3, '0') + '°');
  setTxt('#fst', st); $('#fst').className = st === 'Impact ahead' ? 'badc' : st === 'Landed' || st === 'In orbit' ? 'good' : '';
  setTxt('#fkill', String(UI.kills)); $('#fthr').style.width = Math.round(clamp(s.thr, 0, 1) * 100) + '%';
}
function drawRadar() {
  const el = $('#rcv'); if (!FL.on || !el.offsetParent) return;
  const c = el.getContext('2d'), S = el.width, R = S / 2, s = W.map.get(UI.pilot), cx = s ? s.x : cam.x, cy = s ? s.y : cam.y;
  const range = clamp(Math.max(VW, VH) / cam.z * .8, 300, 80000), k = (R - 4) / range;
  c.clearRect(0, 0, S, S); c.save(); c.beginPath(); c.arc(R, R, R - 1, 0, TAU); c.clip();
  let g = c.createRadialGradient(R, R, 0, R, R, R); g.addColorStop(0, 'rgba(18,36,58,.92)'); g.addColorStop(1, 'rgba(5,9,20,.96)'); c.fillStyle = g; c.fillRect(0, 0, S, S);
  c.strokeStyle = 'rgba(120,200,255,.16)'; c.lineWidth = 1.5;
  for (const f of [1 / 3, 2 / 3]) { c.beginPath(); c.arc(R, R, (R - 4) * f, 0, TAU); c.stroke(); }
  c.beginPath(); c.moveTo(R, 0); c.lineTo(R, S); c.moveTo(0, R); c.lineTo(S, R); c.stroke();
  if (c.createConicGradient) { g = c.createConicGradient(RT * .0022, R, R); g.addColorStop(0, 'rgba(108,196,255,0)'); g.addColorStop(.86, 'rgba(108,196,255,0)'); g.addColorStop(1, 'rgba(108,196,255,.3)'); c.fillStyle = g; c.fillRect(0, 0, S, S); }
  for (const b of W.bodies) {
    if (b.dead || b === s) continue; const T = TYPES[b.type]; if (T.bolt || T.mini) continue;
    const dx = (b.x - cx) * k, dy = (b.y - cy) * k, rr = clamp(b.r * k, T.stellar || T.bh ? 2.6 : 1.5, R * .6);
    if (Math.hypot(dx, dy) - rr > R) continue;
    c.fillStyle = b.foe ? '#ff6b7d' : T.bh ? '#c9a0ff' : T.stellar && !T.planetLook ? '#ffd98a' : T.worm ? '#5ae6d2' : T.ship ? '#6cc4ff' : rgb(shade(bodyColor(b), 1.25));
    c.beginPath(); c.arc(R + dx, R + dy, rr, 0, TAU); c.fill();
  }
  c.restore();
  c.save(); c.translate(R, R); c.rotate(s ? s.ang : -Math.PI / 2); c.fillStyle = '#fff'; c.beginPath(); c.moveTo(8, 0); c.lineTo(-5, -5); c.lineTo(-2.5, 0); c.lineTo(-5, 5); c.closePath(); c.fill(); c.restore();
  c.strokeStyle = 'rgba(255,255,255,.16)'; c.lineWidth = 2; c.beginPath(); c.arc(R, R, R - 1.5, 0, TAU); c.stroke();
  setTxt('#frng', fmt(range));
}
function drawFlight(c) {
  if (!FL.on) return;
  const k = (RT - FL.t0) / FL.dur;
  if (k < 1 && !FL.out) {   // warp-speed streaks while the camera dives in
    const cx = VW / 2, cy = VH / 2, M = Math.hypot(VW, VH) / 2, a = Math.sin(Math.PI * Math.min(1, k * 1.15)) * .6;
    c.save(); c.globalCompositeOperation = 'lighter'; c.lineCap = 'round';
    for (const [ang, r0, sp, w] of FL.streaks) {
      const p = (r0 + k * sp * 1.6) % 1.2, r1 = p * M, len = M * .22 * sp * (1 - k * .6), x = Math.cos(ang), y = Math.sin(ang);
      c.strokeStyle = `rgba(190,222,255,${a * w})`; c.lineWidth = .8 + w * 1.4;
      c.beginPath(); c.moveTo(cx + x * r1, cy + y * r1); c.lineTo(cx + x * (r1 + len), cy + y * (r1 + len)); c.stroke();
    }
    if (k < .18) { c.fillStyle = `rgba(210,232,255,${(1 - k / .18) * .22})`; c.fillRect(0, 0, VW, VH); }
    c.restore();
  }
  const s = W.map.get(UI.pilot);
  if (!s || FL.out) return;
  const [x, y] = w2s(s.x, s.y), al = clamp((k - .55) * 2.5, 0, 1), R = Math.max(30, s.r * cam.z * 2.8);
  if (al <= 0) return;
  c.save(); c.globalAlpha = al; c.strokeStyle = 'rgba(108,196,255,.5)'; c.lineWidth = 1.2;
  for (let i = 0; i < 4; i++) { c.beginPath(); c.arc(x, y, R, i * TAU / 4 + .28, (i + 1) * TAU / 4 - .28); c.stroke(); }
  const ha = s.ang; c.fillStyle = 'rgba(255,255,255,.92)'; c.beginPath();
  c.moveTo(x + Math.cos(ha) * (R + 10), y + Math.sin(ha) * (R + 10)); c.lineTo(x + Math.cos(ha - .1) * (R + 3), y + Math.sin(ha - .1) * (R + 3)); c.lineTo(x + Math.cos(ha + .1) * (R + 3), y + Math.sin(ha + .1) * (R + 3)); c.fill();
  const p = primaryOf(s.x, s.y, s, 0), vx = s.vx - (p ? p.vx : 0), vy = s.vy - (p ? p.vy : 0);
  if (Math.hypot(vx, vy) > .03) {
    const va = Math.atan2(vy, vx), px = x + Math.cos(va) * R, py = y + Math.sin(va) * R;
    c.strokeStyle = 'rgba(255,209,102,.95)'; c.lineWidth = 1.6; c.beginPath(); c.arc(px, py, 4.5, 0, TAU); c.stroke();
    c.beginPath(); c.moveTo(px + Math.cos(va) * 4.5, py + Math.sin(va) * 4.5); c.lineTo(px + Math.cos(va) * 10, py + Math.sin(va) * 10); c.stroke();
  }
  c.restore();
}
function pilotTick(rdt) {
  if (!UI.pilot || UI.leaving) return;
  let s = W.map.get(UI.pilot);
  if (!s) {
    Snd.thrust(false);
    if (!UI.respawn) UI.respawn = RT + 1500;
    if (UI.respawn && RT > UI.respawn) {
      UI.respawn = 0; const L = UI.lastShip || { x: 0, y: 0 }, S = W.script, home = S && S.home ? W.map.get(S.home) : null, p = home || primaryOf(L.x, L.y, null, 0);
      s = p ? orbitAround(p, 'ship', p.r * 2.2 + 60, { name: genName('ship') }) : addBody(makeBody('ship', L.x, L.y, 0, 0));
      if (s) { s.ang = Math.atan2(s.vy - (p ? p.vy : 0), s.vx - (p ? p.vx : 0)); UI.pilot = s.id; cam.follow = s.id; flash(s.x, s.y, 40, [140, 220, 255], 30); }
    }
    hud(); return;
  }
  const K = UI.keys, f = rdt * 60, turn = (K.has('a') || K.has('arrowleft') ? -1 : 0) + (K.has('d') || K.has('arrowright') ? 1 : 0);
  s.ang += turn * .06 * f;
  const th = K.has('w') || K.has('arrowup'), br = K.has('s') || K.has('arrowdown'), boost = K.has('shift'), gl = Math.hypot(s.ax - s.tx, s.ay - s.ty), A = (boost ? .05 : .02) + Math.min(gl, 2) * 1.15; // engine always beats local gravity, so take-off works anywhere
  if ((th || br || turn) && cam.follow !== s.id) cam.follow = s.id;
  s.thr = lerp(s.thr, th ? (boost ? 1 : .65) : 0, .3); s.rthr = br; s.tx = 0; s.ty = 0;
  if (th) { s.tx = Math.cos(s.ang) * A; s.ty = Math.sin(s.ang) * A; if (Math.random() < (boost ? .9 : .6) && !UI.paused) burst(s.x - Math.cos(s.ang) * 10, s.y - Math.sin(s.ang) * 10, [150, 200, 255], 1, 1.4, { dir: s.ang + Math.PI, spread: .25, life: 22, vx: s.vx, vy: s.vy, hot: true, size: 1.4 }); }
  if (br) {
    const p = primaryOf(s.x, s.y, s, 0), rx = s.vx - (p ? p.vx : 0), ry = s.vy - (p ? p.vy : 0), sp = Math.hypot(rx, ry);
    const fdt = Math.max(.001, SPEEDS[UI.spd] * 60 * rdt), a = Math.min((boost ? .05 : .02) * 1.5 + Math.min(gl, 2), sp / fdt); // never brake past zero in one frame
    if (sp > 1e-4) { s.tx -= rx / sp * a; s.ty -= ry / sp * a; }
  }
  Snd.thrust((th || br) && !UI.paused);
  if ((K.has(' ') || UI.fireTap) && RT > UI.fireT && !UI.paused) {
    UI.fireTap = false;
    UI.fireT = RT + 150; const c = Math.cos(s.ang), si = Math.sin(s.ang);
    const bl = addBody(makeBody('bolt', s.x + c * 13, s.y + si * 13, s.vx + c * 7, s.vy + si * 7, { name: 'bolt' }));
    if (bl) { bl.ign = s.id; bl.ignT = 1e12; } Snd.zap();
  }
  hud();
}
function hud() {
  if (!UI.pilot) return;
  if (UI.fN % 4 === 0) flightHud();
  const S = W.script; if (!(S && S.kind === 'defend')) return;
  const h = S.over ? (S.won ? '<b>Victory</b> · The planet is safe' : '<b>Game over</b>') + ` · ${S.kills} destroyed` : `Wave <b>${S.wave}</b> of 6 · Planet <b>${Math.max(0, S.hp)}%</b> · <b>${S.kills}</b> destroyed`;
  const el = $('#hud'); if (el._h !== h) { el.innerHTML = h; el._h = h; }
}
function hitHome(sm) {
  const S = W.script; if (!S || S.over) return; const home = W.map.get(S.home); if (!home) return;
  const dmg = Math.round(6 + sm.m * 8); S.hp -= dmg; ftext(home.x, home.y - home.r, '−' + dmg + '%', [255, 120, 120]); W.shake += 6;
  if (S.hp <= 0) { S.over = true; home.fixed = false; shatter(home, 1.6); log('The planet was destroyed. Game over.', 'big'); }
}
function defendTick() {
  const S = W.script; if (!S || S.kind !== 'defend' || S.over) return;
  const home = W.map.get(S.home); if (!home) { S.over = true; return; }
  let foes = 0;
  for (const b of W.bodies) if (b.foe && !b.dead) { if (Math.hypot(b.x - home.x, b.y - home.y) > 2600) kill(b); else foes++; }
  if (foes === 0 && W.time > S.next) {
    if (S.wave >= 6) { S.over = true; S.won = true; unlock('defend'); log('All six waves survived. The planet is safe!', 'big'); return; }
    S.wave++; const k = 3 + S.wave * 2, base = rand(0, TAU);
    for (let i = 0; i < k; i++) {
      const a = base + rand(-.9, .9), d = 1100 + rand(0, 400), x = home.x + Math.cos(a) * d, y = home.y + Math.sin(a) * d;
      const off = rand(-70, 70), tx = home.x - Math.sin(a) * off, ty = home.y + Math.cos(a) * off, dx = tx - x, dy = ty - y, dl = Math.hypot(dx, dy), sp = 1.2 + S.wave * .14 + rand(0, .5);
      addBody(makeBody(Math.random() < .12 ? 'comet' : 'asteroid', x, y, dx / dl * sp, dy / dl * sp, { m: rand(.4, 1.8), foe: true }));
    }
    S.next = W.time + 360; log(`Wave ${S.wave}: ${k} asteroids incoming`, 'big'); Snd.whoosh();
  }
}

/* ================= camera ================= */
function fitAll() {
  const B = W.bodies.filter(b => !b.dead && !TYPES[b.type].bolt);
  cam.follow = 0;
  if (!B.length) { cam.tx = 0; cam.ty = 0; cam.tz = .5; return; }
  const xs = B.map(b => b.x).sort((a, b) => a - b), ys = B.map(b => b.y).sort((a, b) => a - b), q = Math.floor(B.length * .02), n = B.length - 1;
  const x0 = xs[q], x1 = xs[n - q], y0 = ys[q], y1 = ys[n - q], big = B.reduce((m, b) => Math.max(m, b.r), 0);
  cam.tx = (x0 + x1) / 2; cam.ty = (y0 + y1) / 2; cam.tz = clamp(Math.min(VW / (x1 - x0 + big * 8 + 200), VH / (y1 - y0 + big * 8 + 200)), .012, 3);
}
function camTick(rdt) {
  const f = cam.follow ? W.map.get(cam.follow) : null;
  if (cam.follow && !f) cam.follow = 0;
  const k = 1 - Math.pow(1 - .16, rdt * 60);
  if (f) {
    if (cam.fx != null) { cam.x += f.x - cam.fx; cam.y += f.y - cam.fy; }
    cam.fx = f.x; cam.fy = f.y; cam.tx = f.x; cam.ty = f.y;
  } else cam.fx = null;
  cam.x = lerp(cam.x, cam.tx, k); cam.y = lerp(cam.y, cam.ty, k);
  cam.z = Math.exp(lerp(Math.log(cam.z), Math.log(cam.tz), k));
  W.shake = Math.min(30, W.shake) * Math.pow(.88, rdt * 60);
  const sh = W.shake < .3 ? 0 : W.shake; cam.sx = (Math.random() - .5) * sh; cam.sy = (Math.random() - .5) * sh;
  if (SET.cine && !UI.pilot) {
    UI.cineT -= rdt;
    if (UI.cineT <= 0) {
      UI.cineT = 8; UI.cineN++;
      const C = W.bodies.filter(b => !b.dead && !TYPES[b.type].mini && !TYPES[b.type].bolt && (b.m > .4 || TYPES[b.type].worm));
      if (UI.cineN % 4 === 0 || !C.length) fitAll();
      else {
        const w = C.map(b => Math.log(2 + b.m) + Math.random() * 3), tot = w.reduce((a, b) => a + b, 0); let r = Math.random() * tot, t = C[0];
        for (let i = 0; i < C.length; i++) { r -= w[i]; if (r <= 0) { t = C[i]; break; } }
        cam.follow = t.id; cam.fx = null; cam.tz = clamp(Math.min(VW, VH) * .13 / (t.r * (t.rings ? 2.4 : TYPES[t.type].bh ? 6 : 1.4) + 4), .03, 5);
      }
    }
  }
}

/* ================= input ================= */
const ptrs = new Map(); let pinch = null;
const brushR = () => UI.tool === 'erase' ? 34 : 40;
function mw() { return s2w(UI.mouse.x, UI.mouse.y); }
function bodyAt(sx, sy) {
  let best = null, bd = 1e9;
  for (const b of W.bodies) {
    if (b.dead) continue; const T = TYPES[b.type]; if (T.bolt) continue;
    const [x, y] = w2s(b.x, b.y), r = Math.max(b.r * cam.z, T.mini ? 4 : 10), d = Math.hypot(x - sx, y - sy);
    if (d < r && d / r < bd) { bd = d / r; best = b; }
  }
  return best;
}
function spawnVel(wx, wy, drag, m) {
  const p = primaryOf(wx, wy, null, m || 0), dir = SET.orbitDir * (UI.keys.has('shift') ? -1 : 1);
  if (!drag) { if (UI.aorb && p) return circVel(wx, wy, p, dir, m); return { vx: p ? p.vx : 0, vy: p ? p.vy : 0 }; }
  return { vx: (p ? p.vx : 0) + drag[0], vy: (p ? p.vy : 0) + drag[1] };
}
function dragVel(d) { if (!d) return null; const dx = (d.cx - d.sx) / cam.z, dy = (d.cy - d.sy) / cam.z; if (Math.hypot(d.cx - d.sx, d.cy - d.sy) < 7) return null; return [dx * .01, dy * .01]; }
function spawnNow(wx, wy, vel) {
  const type = UI.type, T = TYPES[type];
  if (T.worm) {
    const off = Math.max(320, 200 / cam.z), a = addBody(makeBody('wormhole', wx, wy, 0, 0, { user: true })), b = addBody(makeBody('wormhole', wx + off, wy, 0, 0, { user: true }));
    if (a && b) { a.link = b.id; b.link = a.id; b.hue = a.hue; toast('Wormhole pair created. Drag the portals with the select tool.'); }
    Snd.pop(); unlock('bigbang'); return a;
  }
  const m = T.m * Math.pow(2, UI.mmul), v = vel || spawnVel(wx, wy, null, m);
  const b = addBody(makeBody(type, wx, wy, v.vx, v.vy, { m, user: true }));
  if (!b) { toast('Object limit reached. Raise it in Settings.'); return null; }
  flash(wx, wy, b.r * 3 + 10, [255, 255, 255], 14); burst(wx, wy, bodyColor(b), 10, .5, { k: 'glow', life: 26, size: 1.2 });
  Snd.pop(); unlock('bigbang');
  if (T.ship) { const p = primaryOf(wx, wy, b, 0); b.ang = Math.atan2(b.vy - (p ? p.vy : 0), b.vx - (p ? p.vx : 0)) || 0; startPilot(b); }
  if (W.bodies.length >= 500) unlock('crowd');
  return b;
}
function sprayTick() {
  const [wx, wy] = mw(), small = TYPES[UI.type].cat === 'small' ? UI.type : 'asteroid';
  for (let i = 0; i < 2; i++) {
    const a = rand(0, TAU), d = Math.sqrt(Math.random()) * brushR() / cam.z, x = wx + Math.cos(a) * d, y = wy + Math.sin(a) * d, m = TYPES[small].m * Math.pow(2, UI.mmul) * rand(.5, 1.3);
    const v = spawnVel(x, y, null, m), b = addBody(makeBody(small, x, y, v.vx + rand(-.03, .03), v.vy + rand(-.03, .03), { m, user: true }));
    if (!b) { if (RT > (UI.capT || 0)) { UI.capT = RT + 3000; toast('Object limit reached. Raise it in Settings.'); } break; }
  }
  if (W.bodies.length >= 500) unlock('crowd');
}
function eraseTick() {
  const R = brushR();
  for (const b of W.bodies) {
    if (b.dead) continue; const [x, y] = w2s(b.x, b.y);
    if (Math.hypot(x - UI.mouse.x, y - UI.mouse.y) < R + b.r * cam.z * .6) {
      poof(b); kill(b); if (TYPES[b.type].worm) { const L = W.map.get(b.link); if (L) { poof(L); kill(L); } }
      if (UI.pilot === b.id) stopPilot(); Snd.click();
    }
  }
  compact();
}
function toolTick(rdt) {
  const d = UI.drag; if (!d) return;
  if (d.k === 'spray') sprayTick();
  if (d.k === 'erase') eraseTick();
  if (d.k === 'force') { const [x, y] = mw(); FORCE.x = x; FORCE.y = y; FORCE.R = 220 / cam.z; if (Math.random() < .5) burst(x + rand(-1, 1) * FORCE.R * .5, y + rand(-1, 1) * FORCE.R * .5, FORCE.s > 0 ? [120, 200, 255] : [255, 150, 110], 1, .1, { k: 'glow', life: 25, size: 1.5 / cam.z * .5 }); }
  if (d.k === 'move') {
    const b = W.map.get(d.id); if (!b) { UI.drag = null; return; }
    const [x, y] = mw(); b.x = x + d.ox; b.y = y + d.oy; b.vx = 0; b.vy = 0;
    d.hist.push([performance.now(), b.x, b.y]); while (d.hist.length > 2 && performance.now() - d.hist[0][0] > 120) d.hist.shift();
    if (TYPES[b.type].worm) return;
  }
}
cv.addEventListener('contextmenu', e => e.preventDefault());
cv.addEventListener('pointerdown', e => {
  Snd.init(); cv.setPointerCapture(e.pointerId); ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY });
  UI.mouse.x = e.clientX; UI.mouse.y = e.clientY;
  if (SET.cine) { SET.cine = false; refreshChrome(); toast('Cinematic camera off'); }
  if (ptrs.size === 2) {
    cancelDrag();
    const [a, b] = [...ptrs.values()]; pinch = { d: Math.hypot(a.x - b.x, a.y - b.y), cx: (a.x + b.x) / 2, cy: (a.y + b.y) / 2, z: cam.tz };
    return;
  }
  if (ptrs.size > 2 || FL.on) return;
  if (e.button === 1 || e.button === 2 || UI.tool === 'pan') { UI.drag = { k: 'pan', lx: e.clientX, ly: e.clientY }; cv.className = 'grabbing'; return; }
  if (e.button !== 0) return;
  const [wx, wy] = s2w(e.clientX, e.clientY), hit = bodyAt(e.clientX, e.clientY);
  switch (UI.tool) {
    case 'select':
      if (hit) { openInsp(hit); pushUndo(); hit.held = true; hit.trail.push(null); UI.drag = { k: 'move', id: hit.id, ox: hit.x - wx, oy: hit.y - wy, hist: [[performance.now(), hit.x, hit.y]] }; cv.className = 'grabbing'; Snd.click(); }
      else { closeInsp(); UI.drag = { k: 'pan', lx: e.clientX, ly: e.clientY, sel: 1 }; cv.className = 'grabbing'; }
      break;
    case 'spawn': UI.drag = { k: 'spawn', sx: e.clientX, sy: e.clientY, cx: e.clientX, cy: e.clientY, wx, wy }; break;
    case 'spray': pushUndo(); UI.drag = { k: 'spray' }; break;
    case 'erase': pushUndo(); UI.drag = { k: 'erase' }; eraseTick(); break;
    case 'attract': case 'repel': UI.drag = { k: 'force' }; FORCE.on = true; FORCE.s = UI.tool === 'attract' ? 1 : -1; FORCE.x = wx; FORCE.y = wy; FORCE.R = 220 / cam.z; break;
    case 'boom':
      pushUndo();
      if (hit) { if (UI.sel === hit.id) closeInsp(); if (UI.pilot === hit.id) UI.lastShip = { x: hit.x, y: hit.y }; detonate(hit); }
      else { const R = 260 / cam.z; blast(wx, wy, R, 2.5); shock(wx, wy, R, [255, 210, 170], 50, 2); flash(wx, wy, R * .5, [255, 220, 190], 20); burst(wx, wy, [255, 200, 140], 50, 3 / cam.z * .3 + 1, { hot: true, life: 40 }); W.shake += 6; Snd.boom(.5); unlock('kaboom'); }
      break;
  }
});
cv.addEventListener('pointermove', e => {
  const p = ptrs.get(e.pointerId); if (p) { p.x = e.clientX; p.y = e.clientY; }
  UI.mouse.x = e.clientX; UI.mouse.y = e.clientY; UI.mouse.in = true;
  if (pinch && ptrs.size === 2) {
    const [a, b] = [...ptrs.values()], d = Math.hypot(a.x - b.x, a.y - b.y), cx = (a.x + b.x) / 2, cy = (a.y + b.y) / 2;
    const [wx, wy] = s2w(pinch.cx, pinch.cy); cam.tz = cam.z = clamp(pinch.z * d / pinch.d, .01, 8);
    if (!cam.follow) { cam.tx = cam.x = wx - (cx - VW / 2) / cam.z; cam.ty = cam.y = wy - (cy - VH / 2) / cam.z; }
    pinch.cx = cx; pinch.cy = cy; pinch.z = cam.z; pinch.d = d; return;
  }
  const d = UI.drag; if (!d) return;
  if (d.k === 'pan') { const dx = e.clientX - d.lx, dy = e.clientY - d.ly; d.lx = e.clientX; d.ly = e.clientY; if (Math.abs(dx) + Math.abs(dy) > 0) { cam.follow = 0; cam.tx -= dx / cam.z; cam.ty -= dy / cam.z; cam.x -= dx / cam.z; cam.y -= dy / cam.z; } }
  if (d.k === 'spawn') { d.cx = e.clientX; d.cy = e.clientY; }
});
function endPtr(e) {
  ptrs.delete(e.pointerId);
  if (pinch) { if (ptrs.size < 2) pinch = null; return; }
  const d = UI.drag; if (!d) return; UI.drag = null; cv.className = '';
  if (d.k === 'spawn' && e.type === 'pointerup') { pushUndo(); const m = TYPES[UI.type].m * Math.pow(2, UI.mmul), dv = dragVel(d); spawnNow(d.wx, d.wy, dv ? spawnVel(d.wx, d.wy, dv, m) : null); }
  if (d.k === 'force') FORCE.on = false;
  if (d.k === 'move') {
    const b = W.map.get(d.id); if (b) {
      b.held = false; const h = d.hist, n = h.length;
      if (n >= 2 && !TYPES[b.type].worm && performance.now() - h[n - 1][0] < 80) {
        const dt = Math.max(16, h[n - 1][0] - h[0][0]), sp = (UI.paused ? 1 : SPEEDS[UI.spd]) * .06;
        b.vx = (h[n - 1][1] - h[0][1]) / dt / sp; b.vy = (h[n - 1][2] - h[0][2]) / dt / sp;
        const v = Math.hypot(b.vx, b.vy); if (v > 25) { b.vx *= 25 / v; b.vy *= 25 / v; }
      } else if (!TYPES[b.type].worm && !b.fixed) { const p = primaryOf(b.x, b.y, b, b.m); if (p && UI.aorb) { const v = circVel(b.x, b.y, p, SET.orbitDir, b.m); b.vx = v.vx; b.vy = v.vy; } else if (p) { b.vx = p.vx; b.vy = p.vy; } }
      if (b.fixed) { b.vx = 0; b.vy = 0; }
    }
  }
}
function cancelDrag() { const d = UI.drag; if (!d) return; if (d.k === 'move') { const b = W.map.get(d.id); if (b) b.held = false; } FORCE.on = false; UI.drag = null; cv.className = ''; }
cv.addEventListener('pointerup', endPtr); cv.addEventListener('pointercancel', endPtr);
cv.addEventListener('pointerleave', () => { UI.mouse.in = false; });
cv.addEventListener('wheel', e => {
  e.preventDefault(); const f = Math.exp(-clamp(e.deltaY, -300, 300) * .0016), nz = clamp(cam.tz * f, .01, 8);
  if (!cam.follow) { const [wx, wy] = s2w(e.clientX, e.clientY); cam.tx = wx - (e.clientX - VW / 2) / nz; cam.ty = wy - (e.clientY - VH / 2) / nz; cam.x = wx - (e.clientX - VW / 2) / cam.z; cam.y = wy - (e.clientY - VH / 2) / cam.z; }
  cam.tz = nz;
}, { passive: false });

function togglePause() { UI.paused = !UI.paused; refreshChrome(); Snd.click(); }
function setSpeed(i) { UI.spd = clamp(i, 0, SPEEDS.length - 1); if (SPEEDS[UI.spd] >= 32) unlock('time'); refreshChrome(); Snd.click(); }
function toggleView(k) { SET[k] = !SET[k]; if (k === 'trails' && !SET.trails) for (const b of W.bodies) b.trail.length = 0; if (k === 'cine') { UI.cineT = 0; if (!SET.cine) cam.follow = 0; } saveSettings(); refreshChrome(); Snd.click(); const v = VIEWS.find(x => x[0] === k); toast(v[2] + (SET[k] ? ' on' : ' off')); }
function toggleUI() { UI.noui = !UI.noui; document.body.classList.toggle('noui', UI.noui); }
function delSel() { const b = W.map.get(UI.sel); if (b) ACT.del(b); }

addEventListener('keydown', e => {
  if (e.target.matches && e.target.matches('input[type=text],textarea')) { if (e.key === 'Escape') e.target.blur(); return; }
  const k = e.key.toLowerCase();
  if (e.target.tagName === 'BUTTON' && (k === ' ' || k === 'enter')) return;
  if (UI.modal) { if (k === 'escape') closeModal(); return; }
  if ((e.ctrlKey || e.metaKey) && UI.pilot) return;
  if (e.ctrlKey || e.metaKey) { if (k === 'z') { e.preventDefault(); e.shiftKey ? redo() : undo(); } else if (k === 'y') { e.preventDefault(); redo(); } return; }
  if (e.target.matches && e.target.matches('input,select') && !['escape'].includes(k)) return;
  UI.keys.add(k); if (e.shiftKey) UI.keys.add('shift');
  if (UI.pilot) {
    if (['w', 'a', 's', 'd', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(k)) { e.preventDefault(); return; }
    if (k === 'escape' || k === 'q') { leaveFlight(); return; }
    if (k === 'p') { togglePause(); return; }
    if (k === 'm') { Snd.on = !Snd.on; Snd.init(); Snd.setVol(); refreshChrome(); return; }
    return;
  }
  const tool = TOOLS.find(t => t[1] === k), vw = VIEWS.find(v => v[1] === k);
  if (tool) return setTool(tool[0]);
  if (vw) return toggleView(vw[0]);
  switch (k) {
    case ' ': e.preventDefault(); togglePause(); break;
    case '.': UI.step = true; UI.paused = true; refreshChrome(); break;
    case '[': setSpeed(UI.spd - 1); break;
    case ']': setSpeed(UI.spd + 1); break;
    case 'o': UI.aorb = !UI.aorb; refreshChrome(); toast('Auto-orbit ' + (UI.aorb ? 'on' : 'off')); break;
    case 'f': { const b = W.map.get(UI.sel); if (b) { ACT.follow(b); fillInsp(true); } break; }
    case 'home': case '0': fitAll(); break;
    case 'u': toggleUI(); break;
    case 'm': Snd.on = !Snd.on; Snd.init(); Snd.setVol(); refreshChrome(); break;
    case '?': case '/': helpModal(); break;
    case 'delete': case 'backspace': delSel(); break;
    case 'escape': if (UI.drag) cancelDrag(); else closeInsp(); break;
    case 'p': { const b = W.map.get(UI.sel); if (b && TYPES[b.type].ship) startPilot(b); break; }
  }
});
addEventListener('keyup', e => { const k = e.key.toLowerCase(); UI.keys.delete(k); if (!e.shiftKey) UI.keys.delete('shift'); });
addEventListener('blur', () => { UI.keys.clear(); cancelDrag(); });
// on-screen flight pad for touch screens
document.querySelectorAll('#pad button').forEach(btn => {
  const k = btn.dataset.k, on = e => { e.preventDefault(); btn.setPointerCapture?.(e.pointerId); UI.keys.add(k); if (k === ' ') UI.fireTap = true; btn.classList.add('on'); }, off = () => { UI.keys.delete(k); btn.classList.remove('on'); };
  btn.addEventListener('pointerdown', on); btn.addEventListener('pointerup', off); btn.addEventListener('pointercancel', off); btn.addEventListener('lostpointercapture', off);
  btn.addEventListener('contextmenu', e => e.preventDefault());
});
$('#fx').addEventListener('click', () => leaveFlight());

/* ================= chrome events ================= */
$('#tools').addEventListener('click', e => { const b = e.target.closest('button'); if (b) setTool(b.dataset.tool); });
$('#views').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; if (b.id === 'bfit') { fitAll(); Snd.click(); } else toggleView(b.dataset.view); });
$('#cats').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; UI.cat = b.dataset.c; const first = Object.values(TYPES).find(t => t.cat === UI.cat); if (TYPES[UI.type].cat !== UI.cat) UI.type = first.key; renderItems(); pickType(UI.type); Snd.click(); });
$('#items').addEventListener('click', e => { const b = e.target.closest('button'); if (b) { pickType(b.dataset.t); Snd.init(); Snd.click(); } });
$('#mmul').addEventListener('input', e => { UI.mmul = +e.target.value; refreshChrome(); });
$('#aorb').addEventListener('click', () => { UI.aorb = !UI.aorb; refreshChrome(); Snd.click(); });
$('#bclear').addEventListener('click', () => { pushUndo(); stopPilot(); closeInsp(); loadWorld({ bodies: [] }); W.script = null; toast('Universe cleared. Undo brings it back.'); Snd.boom(.3); });
$('#bplay').addEventListener('click', togglePause);
$('#bstep').addEventListener('click', () => { UI.step = true; UI.paused = true; refreshChrome(); });
$('#bslow').addEventListener('click', () => setSpeed(UI.spd - 1));
$('#bfast').addEventListener('click', () => setSpeed(UI.spd + 1));
$('#spd').addEventListener('click', () => setSpeed(UI.spd === 3 ? 5 : 3));
$('#bundo').addEventListener('click', undo); $('#bredo').addEventListener('click', redo);
$('#bscen').addEventListener('click', scenModal); $('#bsave').addEventListener('click', saveModal); $('#bach').addEventListener('click', achModal);
$('#bset').addEventListener('click', settingsModal); $('#bhelp').addEventListener('click', helpModal);
$('#bsnd').addEventListener('click', () => { Snd.on = !Snd.on; Snd.init(); Snd.setVol(); if (Snd.on && SET.music) Snd.ambient(true); refreshChrome(); });
$('#bhide').addEventListener('click', toggleUI); $('#uiback').addEventListener('click', toggleUI);
$('#iclose').addEventListener('click', closeInsp);
$('#ibtns').addEventListener('click', e => { const t = e.target.closest('button'); const b = W.map.get(UI.sel); if (!t || !b) return; Snd.click(); ACT[t.dataset.a](b); if (W.map.get(UI.sel)) fillInsp(true); });
$('#iname').addEventListener('input', e => { const b = W.map.get(UI.sel); if (b) b.name = e.target.value.slice(0, 28) || b.name; });
for (const id of ['#imass', '#ihue']) { $(id).addEventListener('pointerdown', () => pushUndo()); $(id).addEventListener('keydown', () => { if (!$(id)._u) { pushUndo(); $(id)._u = 1; setTimeout(() => $(id)._u = 0, 1500); } }); }
$('#imass').addEventListener('input', e => { const b = W.map.get(UI.sel); if (!b) return; b.m = Math.pow(10, +e.target.value); b.r = rOf(b); fillInsp(false); });
$('#ihue').addEventListener('input', e => { const b = W.map.get(UI.sel); if (!b) return; b.hue = +e.target.value; b.tex = null; if (b.col) b.col = null; if (b.rings) b.rings = makeRings(b); fillInsp(false); UI.ipvT = 0; });
$('#mcv').addEventListener('pointerdown', e => {
  const r = e.target.getBoundingClientRect(), M = UI.mm; if (!M) return;
  const x = M.x0 + (e.clientX - r.left) / r.width * M.w, y = M.y0 + (e.clientY - r.top) / r.height * M.w; cam.follow = 0; cam.tx = x; cam.ty = y;
});
const chromeRO = new ResizeObserver(() => { const r = document.documentElement.style; r.setProperty('--dockh', ($('#dock').offsetHeight + 10) + 'px'); r.setProperty('--toph', ($('#top').getBoundingClientRect().bottom + 6) + 'px'); });
chromeRO.observe($('#dock')); chromeRO.observe($('#top'));

/* ================= overlays ================= */
function drawPath(c, pts, col, dash) {
  if (!pts || pts.length < 4) return;
  c.strokeStyle = col; c.lineWidth = 2; c.setLineDash(dash); c.beginPath();
  for (let i = 0; i < pts.length; i += 2) { const [x, y] = w2s(pts[i], pts[i + 1]); i ? c.lineTo(x, y) : c.moveTo(x, y); }
  c.stroke(); c.setLineDash([]);
}
// The mass a prediction treats the body as: heavy non-stellar bodies follow the sphere-of-influence rule, everything else feels every heavy body.
const predMass = (t, m) => TYPES[t].stellar ? -1 : TYPES[t].light || m < HEAVY ? 0 : m;   // -1: a star, which planets do not pull back
function updatePredictions() {
  if (FL.on && !FL.out && UI.fN % 8 === 0) {
    const s = W.map.get(UI.pilot);
    if (s && SET.predict) { const o = orbitInfo(s), hor = o && o.bound ? clamp(o.period * 1.02, 60, 3000) : 1500; UI.predShip = predict(s.x, s.y, s.vx, s.vy, 300, hor / 300, null); } else UI.predShip = null;
  }
  const b = W.map.get(UI.sel);
  if (SET.predict && b && !TYPES[b.type].worm && !TYPES[b.type].mini && !b.fixed && (UI.fN % 10 === 0 || !UI.predSel)) {
    const o = orbitInfo(b), hor = o && o.bound ? clamp(o.period * 1.02, 60, 8000) : 2500;
    UI.predSel = predict(b.x, b.y, b.vx, b.vy, 500, hor / 500, b, predMass(b.type, b.m));
  } else if (!b) UI.predSel = null;
  const d = UI.drag;
  if (UI.tool === 'spawn' && UI.mouse.in && !UI.pilot && !TYPES[UI.type].worm && (d ? d.k === 'spawn' : SET.predict)) {
    const sx = d ? d.wx : mw()[0], sy = d ? d.wy : mw()[1], m = TYPES[UI.type].m * Math.pow(2, UI.mmul), dv = d ? dragVel(d) : null;
    const key = Math.round(sx * cam.z) + ',' + Math.round(sy * cam.z) + ',' + (dv ? dv.map(v => v.toFixed(3)) : '-') + UI.aorb + UI.keys.has('shift');
    if ((key !== UI.psKey && RT - UI.psT > 60) || RT - UI.psT > 400) {
      UI.psKey = key; UI.psT = RT;
      const v = dv ? spawnVel(sx, sy, dv, m) : spawnVel(sx, sy, null, m), p = primaryOf(sx, sy, null, m);
      if (!dv && !UI.aorb) { UI.predSpawn = null; return; }
      let hor = 2500; if (p) { const r = Math.hypot(sx - p.x, sy - p.y), per = TAU * Math.sqrt(r * r * r / (SET.G * p.m)); hor = clamp(per * 1.02, 80, 7000); }
      UI.predSpawn = predict(sx, sy, v.vx, v.vy, 400, hor / 400, null, predMass(UI.type, m)); UI.predSpawn.v = v; UI.predSpawn.stab = TYPES[UI.type].stellar ? null : stabilityOf(sx, sy, m, null);
    }
  } else UI.predSpawn = null;
}
function drawUnder(c) {
  if (FL.on && UI.predShip && UI.pilot && W.map.get(UI.pilot)) {
    drawPath(c, UI.predShip.pts, 'rgba(108,196,255,.42)', [2, 6]);
    const h = UI.predShip.hit; if (h) { const [x, y] = w2s(h.x, h.y); c.strokeStyle = 'rgba(255,107,125,.95)'; c.lineWidth = 2.5; c.beginPath(); c.moveTo(x - 6, y - 6); c.lineTo(x + 6, y + 6); c.moveTo(x + 6, y - 6); c.lineTo(x - 6, y + 6); c.stroke(); }
  }
  const b = W.map.get(UI.sel);
  if (b && UI.predSel) drawPath(c, UI.predSel.pts, 'rgba(108,196,255,.55)', [3, 6]);
  if (UI.predSpawn) {
    drawPath(c, UI.predSpawn.pts, 'rgba(255,165,138,.75)', [5, 6]);
    const h = UI.predSpawn.hit; if (h) { const [x, y] = w2s(h.x, h.y); c.strokeStyle = 'rgba(255,107,125,.95)'; c.lineWidth = 3; c.beginPath(); c.moveTo(x - 7, y - 7); c.lineTo(x + 7, y + 7); c.moveTo(x + 7, y - 7); c.lineTo(x - 7, y + 7); c.stroke(); }
  }
}
const labelBoxes = [];
function drawOverlays(c) {
  const z = cam.z, t = RT * .001;
  if (b0()) {
    const b = b0(), [x, y] = w2s(b.x, b.y), r = Math.max(b.r * z, 6) + 7 + Math.sin(t * 4) * 1.5;
    c.strokeStyle = 'rgba(255,122,89,.95)'; c.lineWidth = 2.5; c.setLineDash([8, 6]); c.lineDashOffset = -t * 20; c.beginPath(); c.arc(x, y, r, 0, TAU); c.stroke(); c.setLineDash([]); c.lineDashOffset = 0;
    const o = orbitInfo(b); if (o && !TYPES[b.type].worm) { const [px, py] = w2s(o.p.x, o.p.y); c.strokeStyle = 'rgba(255,255,255,.18)'; c.lineWidth = 1; c.setLineDash([2, 5]); c.beginPath(); c.moveTo(x, y); c.lineTo(px, py); c.stroke(); c.setLineDash([]); }
    if (TYPES[b.type].worm) { const L = W.map.get(b.link); if (L) { const [lx, ly] = w2s(L.x, L.y); c.strokeStyle = 'rgba(90,230,210,.4)'; c.lineWidth = 2; c.setLineDash([4, 8]); c.beginPath(); c.moveTo(x, y); c.lineTo(lx, ly); c.stroke(); c.setLineDash([]); } }
  }
  const hv = UI.hover && W.map.get(UI.hover);
  if (hv && hv.id !== UI.sel && !UI.drag) { const [x, y] = w2s(hv.x, hv.y); c.strokeStyle = 'rgba(255,255,255,.55)'; c.lineWidth = 1.5; c.beginPath(); c.arc(x, y, Math.max(hv.r * z, 6) + 5, 0, TAU); c.stroke(); }
  if (SET.vectors) {
    c.strokeStyle = 'rgba(255,209,102,.8)'; c.fillStyle = 'rgba(255,209,102,.8)'; c.lineWidth = 1.5; let n = 0;
    for (const b of W.bodies) {
      if (b.dead || TYPES[b.type].mini || TYPES[b.type].bolt || b.fixed) continue; if (++n > 400) break;
      const [x, y] = w2s(b.x, b.y); if (x < 0 || y < 0 || x > VW || y > VH) continue;
      const vx = b.vx * 14, vy = b.vy * 14, l = Math.hypot(vx, vy); if (l < 3) continue;
      const ex = x + vx, ey = y + vy, a = Math.atan2(vy, vx); c.beginPath(); c.moveTo(x, y); c.lineTo(ex, ey); c.stroke();
      c.beginPath(); c.moveTo(ex, ey); c.lineTo(ex - Math.cos(a - .45) * 7, ey - Math.sin(a - .45) * 7); c.lineTo(ex - Math.cos(a + .45) * 7, ey - Math.sin(a + .45) * 7); c.fill();
    }
  }
  if (SET.labels || hv) {
    labelBoxes.length = 0; c.font = '500 12.5px Inter, sans-serif'; c.textAlign = 'center'; c.lineWidth = 3.5; c.strokeStyle = 'rgba(4,6,16,.85)'; c.lineJoin = 'round';
    const L = [];
    for (const b of W.bodies) {
      if (b.dead) continue; const T = TYPES[b.type]; if (T.mini || T.bolt || (FL.on && b.id === UI.pilot)) continue;
      const sr = b.r * z, imp = b.id === UI.sel || b.id === UI.hover;
      if (!imp && (!SET.labels || (sr < (PLANETS.has(b.type) || GIANTS.has(b.type) ? 2.5 : 5) && !(T.stellar && sr > 1.2) && !T.ship && !T.worm))) continue;
      const [x, y] = w2s(b.x, b.y); if (x < -50 || y < -50 || x > VW + 50 || y > VH + 50) continue;
      L.push([imp ? 1e9 : b.r, b, x, y, sr]);
    }
    L.sort((a, b) => b[0] - a[0]);
    for (const [, b, x, y, sr] of L.slice(0, 70)) {
      const ty = y + Math.max(sr, 5) * (b.rings ? 1.25 : 1) + 15, w = c.measureText(b.name).width + 8;
      const box = [x - w / 2, ty - 12, x + w / 2, ty + 4];
      if (labelBoxes.some(q => q[0] < box[2] && q[2] > box[0] && q[1] < box[3] && q[3] > box[1])) continue;
      labelBoxes.push(box);
      const T = TYPES[b.type]; c.fillStyle = T.stellar && !T.planetLook ? rgb(shade(hueRot(T.col.slice(), b.hue), 1.3)) : b.id === UI.sel ? '#ffb39b' : 'rgba(236,240,255,.88)';
      if (T.bh) c.fillStyle = '#ffc89a';
      c.strokeText(b.name, x, ty); c.fillText(b.name, x, ty);
    }
  }
  const d = UI.drag;
  if (UI.tool === 'spawn' && UI.mouse.in && !UI.pilot && (!d || d.k === 'spawn')) {
    const T = TYPES[UI.type], m = T.m * Math.pow(2, UI.mmul), wx = d ? d.wx : mw()[0], wy = d ? d.wy : mw()[1], [x, y] = w2s(wx, wy);
    const g = pvBody(UI.type); g.m = m; g.r = radiusOf(UI.type, m);
    c.globalAlpha = .55; c._a = .55; drawBody(c, g, x, y, g.r * z, lightAt(wx, wy)); c.globalAlpha = 1; c._a = 1;
    if (d) {
      const dx = d.cx - d.sx, dy = d.cy - d.sy, l = Math.hypot(dx, dy);
      if (l > 7) {
        c.strokeStyle = 'rgba(255,165,138,.95)'; c.fillStyle = 'rgba(255,165,138,.95)'; c.lineWidth = 3; c.lineCap = 'round'; c.beginPath(); c.moveTo(x, y); c.lineTo(x + dx, y + dy); c.stroke();
        const a = Math.atan2(dy, dx); c.beginPath(); c.moveTo(x + dx + Math.cos(a) * 4, y + dy + Math.sin(a) * 4); c.lineTo(x + dx - Math.cos(a - .5) * 12, y + dy - Math.sin(a - .5) * 12); c.lineTo(x + dx - Math.cos(a + .5) * 12, y + dy - Math.sin(a + .5) * 12); c.fill();
        c.font = '600 13px Inter, sans-serif'; c.textAlign = 'left'; c.lineWidth = 3.5; c.strokeStyle = 'rgba(4,6,16,.85)'; const s = 'speed ' + (l / z * .01).toFixed(2); c.strokeText(s, x + dx + 12, y + dy - 10); c.fillStyle = '#ffd0c2'; c.fillText(s, x + dx + 12, y + dy - 10);
      }
    }
    const st = UI.predSpawn && UI.predSpawn.stab;
    if (st && (UI.aorb || d) && !(d && dragVel(d))) {
      c.font = '500 12px Inter, sans-serif'; c.textAlign = 'center'; c.lineWidth = 3.5; c.strokeStyle = 'rgba(4,6,16,.85)'; c.lineJoin = 'round';
      const ty = y + Math.max(g.r * z, 6) + 20, txt = (st[0] === 2 ? 'Stable orbit' : st[1]);
      c.strokeText(txt, x, ty); c.fillStyle = st[0] === 2 ? '#8ef0a8' : st[0] === 1 ? '#ffd166' : '#ff8a99'; c.fillText(txt, x, ty);
    }
  }
  if (['spray', 'erase', 'attract', 'repel'].includes(UI.tool) && UI.mouse.in) {
    const R = UI.tool === 'attract' || UI.tool === 'repel' ? 220 * .5 : brushR();
    c.strokeStyle = UI.tool === 'erase' ? 'rgba(255,107,125,.7)' : UI.tool === 'repel' ? 'rgba(255,165,138,.6)' : 'rgba(108,196,255,.6)';
    c.lineWidth = 2; c.setLineDash([5, 6]); c.lineDashOffset = (UI.tool === 'repel' ? 1 : -1) * t * 30; c.beginPath(); c.arc(UI.mouse.x, UI.mouse.y, R, 0, TAU); c.stroke(); c.setLineDash([]); c.lineDashOffset = 0;
    if (FORCE.on) for (let i = 0; i < 3; i++) { const k = ((t * .8 + i / 3) % 1), rr = FORCE.s > 0 ? R * 2 * (1 - k) : R * 2 * k; c.strokeStyle = `rgba(${FORCE.s > 0 ? '108,196,255' : '255,165,138'},${(.5 * Math.sin(k * Math.PI)).toFixed(3)})`; c.beginPath(); c.arc(UI.mouse.x, UI.mouse.y, rr, 0, TAU); c.stroke(); }
  }
}
const b0 = () => { const b = UI.sel && W.map.get(UI.sel); return b && !b.dead ? b : null; };
function lightAt(x, y) { return lightFor({ x, y }); }
function drawMini() {
  const mc = $('#mcv'); if (!mc.offsetParent) return; const c = mc.getContext('2d'), S = mc.width;
  const B = W.bodies.filter(b => !b.dead && !TYPES[b.type].bolt);
  c.fillStyle = '#060918'; c.fillRect(0, 0, S, S);
  let x0 = -1000, x1 = 1000, y0 = -1000, y1 = 1000;
  if (B.length) { const xs = B.map(b => b.x).sort((a, b) => a - b), ys = B.map(b => b.y).sort((a, b) => a - b), q = Math.floor(B.length * .01), n = B.length - 1; x0 = xs[q]; x1 = xs[n - q]; y0 = ys[q]; y1 = ys[n - q]; }
  const [vx0, vy0] = s2w(0, 0), [vx1, vy1] = s2w(VW, VH);
  x0 = Math.min(x0, vx0); y0 = Math.min(y0, vy0); x1 = Math.max(x1, vx1); y1 = Math.max(y1, vy1);
  const w = Math.max(x1 - x0, y1 - y0) * 1.1 + 100, cx = (x0 + x1) / 2, cy = (y0 + y1) / 2; UI.mm = { x0: cx - w / 2, y0: cy - w / 2, w };
  const k = S / w, P = (x, y) => [(x - UI.mm.x0) * k, (y - UI.mm.y0) * k];
  for (const b of B) {
    const T = TYPES[b.type], [x, y] = P(b.x, b.y), r = Math.max(T.stellar ? 3 : T.mini ? .8 : 1.4, b.r * k);
    c.fillStyle = T.bh ? '#ffb070' : T.stellar && !T.planetLook ? rgb(hueRot(T.col, b.hue)) : T.mini ? 'rgba(200,215,255,.5)' : T.ship ? '#ff7a59' : rgb(shade(bodyColor(b), 1.2));
    c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill();
  }
  const [a, bq] = P(vx0, vy0), [c2, d2] = P(vx1, vy1); c.strokeStyle = 'rgba(255,165,138,.9)'; c.lineWidth = 2; c.strokeRect(a, bq, c2 - a, d2 - bq);
}

/* ================= main loop ================= */
let last = performance.now(), fps = 60;
let vign = null;
function makeVign() { const g = ctx.createRadialGradient(VW / 2, VH / 2, Math.min(VW, VH) * .35, VW / 2, VH / 2, Math.max(VW, VH) * .75); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,8,.55)'); vign = g; }
function simulate(total) {
  const N = W.bodies.length, H = Math.max(1, W.heavy.length), cost = H * N + N * 4 + 50;
  const maxN = Math.max(2, Math.floor(260000 / cost)), t0 = performance.now();
  let done = 0, n = 0;
  while (done < total - 1e-9) {
    const dt = Math.min(total - done, W.dtLim || .2, .25);
    physicsStep(dt); done += dt; n++;
    if (n >= maxN || (n % 16 === 0 && performance.now() - t0 > 22)) break;
  }
  UI.throttled = done < total * .97;
  return done;
}
function render() {
  const c = ctx; c.setTransform(DPR, 0, 0, DPR, 0, 0);
  drawBackground(c);
  if (SET.grid) drawGrid(c);
  if (SET.zones) drawZones(c);
  if (SET.trails) drawTrails(c);
  drawUnder(c);
  const list = W.bodies.slice().sort((a, b) => b.r - a.r), z = cam.z;
  for (const b of list) {
    if (b.dead) continue;
    const sx = (b.x - cam.x) * z + VW / 2 + cam.sx, sy = (b.y - cam.y) * z + VH / 2 + cam.sy, sr = b.r * z, e = extentOf(b, sr);
    if (sx + e < 0 || sy + e < 0 || sx - e > VW || sy - e > VH) continue;
    drawBody(c, b, sx, sy, sr);
  }
  drawParts(c); drawFx(c);
  if (vign) { c.fillStyle = vign; c.fillRect(0, 0, VW, VH); }
  drawOverlays(c); drawFlight(c);
}
// Notice when a planet that was bound to a star gets flung out, and explain why once.
function escapeWatch() {
  let n = 0;
  for (const b of W.heavy) {
    if (b.dead || b._s || !(PLANETS.has(b.type) || GIANTS.has(b.type)) || ++n > 120) continue;
    const o = orbitInfo(b); if (!o || !TYPES[o.p.type].stellar || TYPES[o.p.type].planetLook) { b.bound = 0; continue; }
    if (o.bound) { b.bound = (b.bound || 0) + 1; continue; }
    if (b.bound > 2 && o.r > o.p.r * 3) {
      b.bound = 0; log(`${b.name} escaped ${o.p.name}’s gravity`, 'big'); unlock('fling');
      if (!UI.flingHint && SET.pp) { UI.flingHint = true; laterToast('With “Planets pull on each other” on, planets packed close together sling each other out of orbit. Give them more room, or turn the setting off.', '', 1500); }
    } else b.bound = 0;
  }
}
function uiTick() {
  const st = W.lights.length, n = W.bodies.length;
  const s = `Objects <b>${n}</b> · Stars <b>${st}</b> · <b>${Math.round(fps)}</b> fps` + (UI.throttled ? ' · <b style="color:var(--warn)">sim capped</b>' : '') + (UI.paused ? ' · <b style="color:var(--acc2)">paused</b>' : '');
  const el = $('#stats'); if (el._s !== s) { el.innerHTML = s; el._s = s; }
  const ck = 'Year ' + (W.time / YEAR).toFixed(1); if ($('#clock').textContent !== ck) $('#clock').textContent = ck;
  if (UI.sel) fillInsp(false);
  if (UI.fN % 32 === 0) {
    for (const b of W.bodies) if (b.user && (b.type === 'terran' || b.type === 'ocean') && b.age > 200) { const T = tempAt(b.x, b.y, b); if (T >= 273 && T <= 323) { unlock('goldi'); break; } }
    if (n >= 500) unlock('crowd');
  }
  if (UI.fN % 48 === 24) escapeWatch();
}
function frame(now) {
  requestAnimationFrame(frame);
  const rdt = clamp((now - last) / 1000, .001, .05); last = now; RT = now; UI.fN++;
  fps = lerp(fps, 1 / rdt, .05); texBudget = SET.quality >= 2 ? 4 : 2;
  try {
    pilotTick(rdt); toolTick(rdt);
    let simDt = 0;
    if (!UI.paused || UI.step) { simDt = simulate(UI.step ? 1.5 : SPEEDS[UI.spd] * 60 * rdt); UI.step = false; }
    updateLights(); tickBodies(simDt, 3 / cam.z);
    for (const b of W.bodies) if (TYPES[b.type].bolt && b.age > 260) kill(b);
    compact(); defendTick();
    updateParts(UI.paused ? 0 : rdt * 60 * clamp(SPEEDS[UI.spd], .3, 1.5));
    camTick(rdt); flightCam();
    if (FL.on && UI.fN % 3 === 0) drawRadar();
    if (UI.mouse.in && !UI.drag && !FL.on && UI.fN % 3 === 0) { const h = bodyAt(UI.mouse.x, UI.mouse.y); UI.hover = h ? h.id : 0; if (UI.tool === 'select' || UI.tool === 'boom') cv.className = h ? 'ptr' : ''; }
    updatePredictions();
    render();
    if (UI.fN % 8 === 0) uiTick();
    if (UI.fN % 6 === 0) drawMini();
    if (UI.fN % 4 === 0) { const it = document.querySelector(`#items canvas[data-pv="${UI.type}"]`); if (it) { const pb = pvBody(UI.type); pb.rot += .06; pb.m = TYPES[UI.type].m; pb.r = radiusOf(UI.type, pb.m); drawPreview(it, pb); } }
    if (UI.sel && UI.fN % 5 === 0) { const b = W.map.get(UI.sel); if (b) drawPreview($('#ipv'), b, inspSr(b)); }
  } catch (err) { console.error(err); }
}
function snapshot() { return { world: serWorld(), cam: { x: cam.x, y: cam.y, z: cam.z }, ui: { tool: UI.tool, type: UI.type, cat: UI.cat, spd: UI.spd, paused: UI.paused, mmul: UI.mmul, aorb: UI.aorb, scen: UI.scenName } }; }
function start(data) {
  resize(); makeVign(); buildBG();
  Snd.on = SET.sound !== false; Snd.vol = SET.vol; Snd.music = SET.music;
  const d = data && data.world && data.world.bodies ? data : null;
  if (d) {
    loadWorld(d.world); Object.assign(cam, d.cam); cam.tx = cam.x; cam.ty = cam.y; cam.tz = cam.z;
    if (d.ui) { for (const k of ['tool', 'type', 'cat', 'spd', 'paused', 'mmul', 'aorb']) if (d.ui[k] !== undefined) UI[k] = d.ui[k]; UI.scenName = d.ui.scen; }
    if (!TYPES[UI.type]) UI.type = 'terran';
  } else loadScenario('solar', false);
  buildChrome();
  try { window.claude?.hot?.snapshot?.(snapshot); } catch (e) {}
  setInterval(() => { if (W.bodies.length && W.bodies.length < 1800) { const now = new Date(), data2 = serWorld(); store.set('auto', { n: data2.bodies.length, when: now.toLocaleDateString() + ' ' + now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }), data: data2 }); } }, 30000);
  addEventListener('resize', () => { resize(); makeVign(); });
  if (!d && !store.get('seen', 0)) welcomeModal();
  requestAnimationFrame(t => { last = t; frame(t); });
}
window.__orbitoy = { UI, frame: t => frame(t ?? performance.now()), loadScenario, fitAll };
const hot = window.claude && window.claude.hot;
if (hot && hot.ready) hot.ready(start); else start(hot && hot.data ? hot.data : {});
}
