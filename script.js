const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const store = {
  get: (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } },
  set: (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} },
};
const ids = ['home', 'about', 'projects', 'experience', 'contact'];

const canvas = $('#bg-canvas');
const ctx = canvas.getContext('2d');
let width, height;
const particles = [];

function resizeCanvas() {
  width = canvas.width = window.innerWidth;
  height = canvas.height = window.innerHeight;
}
window.addEventListener('resize', resizeCanvas);
resizeCanvas();

class PixelParticle {
  constructor() { this.reset(); }
  reset() {
    this.x = Math.random() * width;
    this.y = Math.random() * height;
    this.size = Math.random() > 0.8 ? 4 : 2;
    this.speedY = -(Math.random() * 0.5 + 0.1);
    this.opacity = Math.random();
    this.color = Math.random() > 0.5 ? '#66fcf1' : '#45a29e';
  }
  update() {
    this.y += this.speedY;
    if (this.y < 0) { this.y = height; this.x = Math.random() * width; }
  }
  draw() {
    ctx.fillStyle = this.color;
    ctx.globalAlpha = this.opacity;
    ctx.fillRect(this.x, this.y, this.size, this.size);
  }
}
for (let i = 0; i < 60; i++) particles.push(new PixelParticle());

let last = -100;
function animate(t = 0) {
  if (!reduce) requestAnimationFrame(animate);
  if (t - last < 33) return;
  last = t;
  ctx.clearRect(0, 0, width, height);
  if (!document.body.classList.contains('simple')) {
    particles.forEach((p) => { if (!reduce) p.update(); p.draw(); });
  }
}
animate();

let audioCtx;
let soundOn = store.get('sound', false);

function beep(f1 = 440, f2 = 880, dur = 0.08) {
  if (!soundOn) return;
  try {
    audioCtx = audioCtx || new (window.AudioContext || window.webkitAudioContext)();
    if (audioCtx.state === 'suspended') audioCtx.resume();
    const t = audioCtx.currentTime;
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = 'square';
    osc.frequency.setValueAtTime(f1, t);
    osc.frequency.exponentialRampToValueAtTime(f2, t + dur);
    gain.gain.setValueAtTime(0.05, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + dur);
    osc.connect(gain);
    gain.connect(audioCtx.destination);
    osc.start(t);
    osc.stop(t + dur);
  } catch {}
}
const coin = () => { beep(988, 988, 0.07); setTimeout(() => beep(1319, 1319, 0.25), 80); };

const controls = document.createElement('div');
controls.className = 'controls';
controls.innerHTML = '<button class="ctl" id="btn-sound"></button><button class="ctl" id="btn-simple"></button><button class="ctl" id="btn-ach"></button>';
document.body.append(controls);

const toasts = document.createElement('div');
toasts.id = 'toasts';
document.body.append(toasts);

function toast(title, text = '') {
  const t = document.createElement('div');
  t.className = 'toast';
  t.innerHTML = `${title}<small>${text}</small>`;
  toasts.append(t);
  setTimeout(() => t.remove(), 3500);
}

const ACH = {
  start: ['PLAYER 1 JOINED', 'You opened the portfolio'],
  quests: ['QUEST LOG OPENED', 'You checked the projects'],
  demo: ['DEMO LAUNCHER', 'You opened a live demo'],
  explorer: ['EXPLORER', 'You visited every section'],
  secret: ['SECRET CODE', 'Konami code found!'],
  burn: ['YOU BURNED THE BOATS', 'Follow your own path.'],
  moon: ['MOON POKER', 'You poked the moon three times.'],
};
let got = store.get('ach', []);
const updateAch = () => {
  $('#btn-ach').textContent = `🏆 ${got.length}/${Object.keys(ACH).length}`;
  const l = $('#lvl'); if (l) l.textContent = 1 + got.length;
};
function unlock(id) {
  if (got.includes(id)) return;
  got.push(id);
  store.set('ach', got);
  coin();
  toast('🏆 ' + ACH[id][0], ACH[id][1]);
  updateAch();
}

let simple = store.get('simple', false);
function applyControls() {
  document.body.classList.toggle('simple', simple);
  $('#btn-simple').textContent = 'RECRUITER MODE: ' + (simple ? 'ON' : 'OFF');
  $('#btn-simple').classList.toggle('on', simple);
  $('#btn-sound').textContent = 'SOUND: ' + (soundOn ? 'ON' : 'OFF');
  $('#btn-sound').classList.toggle('on', soundOn);
  updateAch();
}
$('#btn-sound').addEventListener('click', () => { soundOn = !soundOn; store.set('sound', soundOn); applyControls(); beep(); });
$('#btn-simple').addEventListener('click', () => { simple = !simple; store.set('simple', simple); applyControls(); });
$('#btn-ach').addEventListener('click', () => toast('🏆 ACHIEVEMENTS', got.map((id) => ACH[id][0]).join(', ') || 'None yet'));
applyControls();
const title = $('#title-screen');
let started = false;
$('#ts-ach').textContent = got.length ? `🏆 ${got.length}/${Object.keys(ACH).length} ACHIEVEMENTS SAVED` : '';
$('#btn-start').focus();
function startGame(skip) {
  title.classList.add('out');
  setTimeout(() => title.classList.add('hidden'), 400);
  document.body.classList.remove('locked');
  if (started) { beep(); return; }
  started = true;
  coin();
  typeHero();
  if (skip) { simple = true; store.set('simple', true); applyControls(); }
  setTimeout(() => unlock('start'), 500);
}
function pauseGame() {
  if (!started || document.body.classList.contains('locked')) return;
  title.classList.remove('hidden', 'out');
  document.body.classList.add('locked');
  $('#btn-start').textContent = '▶ CONTINUE';
  $('#btn-start').focus();
  beep(880, 440);
}
$('#btn-start').addEventListener('click', () => startGame());
$('#btn-skip').addEventListener('click', () => startGame(true));

document.addEventListener('click', (e) => {
  if (e.target.closest('.pixel-btn, .nav-btn')) beep();
  const a = e.target.closest('a.pixel-btn');
  if (a && /DEMO/i.test(a.textContent)) unlock('demo');
});

const sea = $('#sea'), sc = sea.getContext('2d');
const W = 200, H = 64, HOR = 44, DIST = 240, ISX = 140, BX = 96;
const SKY = ['#0b0720', '#120a2e', '#1a0f3d', '#25144f', '#331a5e', '#45206b', '#5a2874', '#733078', '#8d3a78', '#a64574', '#bf5570'];
const LUA = '#f4e7c5', LUA_S = '#d8c79f', ROSA = '#ff9ecb', LAV = '#c9b6ff', BRASA = '#f2a65a';
const F_VERM = '#e0452f', F_LAR = '#f08a2e', F_AMA = '#ffd75a';
const CASCO = '#6b4430', CASCO_E = '#4a2e22', MASTRO = '#3a261c', VELA = '#d9c7a3', VELA_Q = '#2b1a1a';
const GL = {
  A: '.###.|#...#|#...#|#####|#...#|#...#|#...#', B: '####.|#...#|#...#|####.|#...#|#...#|####.',
  C: '.###.|#...#|#....|#....|#....|#...#|.###.', D: '####.|#...#|#...#|#...#|#...#|#...#|####.',
  E: '#####|#....|#....|####.|#....|#....|#####', G: '.###.|#...#|#....|#.###|#...#|#...#|.###.',
  H: '#...#|#...#|#...#|#####|#...#|#...#|#...#', I: '#####|..#..|..#..|..#..|..#..|..#..|#####',
  N: '#...#|##..#|#.#.#|#..##|#...#|#...#|#...#', O: '.###.|#...#|#...#|#...#|#...#|#...#|.###.',
  P: '####.|#...#|#...#|####.|#....|#....|#....', Q: '.###.|#...#|#...#|#...#|#.#.#|#..#.|.##.#',
  R: '####.|#...#|#...#|####.|#.#..|#..#.|#...#', S: '.####|#....|#....|.###.|....#|....#|####.',
  T: '#####|..#..|..#..|..#..|..#..|..#..|..#..', U: '#...#|#...#|#...#|#...#|#...#|#...#|.###.',
  V: '#...#|#...#|#...#|#...#|#...#|.#.#.|..#..', X: '#...#|#...#|.#.#.|..#..|.#.#.|#...#|#...#',
  '.': '..|..|..|..|..|##|##', ' ': '...|...|...|...|...|...|...',
};
const TITLES = ['VICTOR', 'ABOUT', 'QUESTS', 'EXPERIENCE', 'CONTACT'];
function mulberry(a) { return () => { a |= 0; a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const rng = mulberry(8), ri = (a, b) => a + Math.floor(rng() * (b - a + 1));
const stars = [];
while (stars.length < 46) { const x = ri(1, W - 2), y = ri(1, 36); if (!(x >= 4 && x <= 135 && y >= 3 && y <= 40) && (Math.abs(x - 182) > 13 || Math.abs(y - 14) > 13)) stars.push([x, y]); }
const rip = Array.from({ length: 34 }, () => { const y = HOR + 2 + ri(0, 17), x = ri(0, W - 14); return [x, y, ri(4, 13)]; });
const emb = Array.from({ length: 16 }, (_, i) => [ri(0, 20) - 8, 24 + ri(0, 8), rng() * 4, [3.2, 2.6, 3.8, 2.9, 4.2][i % 5]]);
let tick = 0, cam = 0, camT = 0, moving = 0, burning = false, burnT = 0, here = 'home', arrive = null;
const px = (c, x, y, w = 1, h = 1, a = 1) => { sc.globalAlpha = a; sc.fillStyle = c; sc.fillRect(Math.round(x), Math.round(y), w, h); };
const sw = (k) => 1.5 - 1.5 * Math.cos(2 * Math.PI * (tick / 30 / [4, 5, 3.5][k % 3] + k * 0.17));
const tw = (s, k) => [...s].reduce((a, ch) => a + (GL[ch].indexOf('|') + 1) * k, 0) - k;
function txt(s, x, y, k, c) {
  let cx = x;
  for (const ch of s) {
    const g = GL[ch].split('|');
    g.forEach((row, r) => { for (let i = 0; i < row.length; i++) if (row[i] === '#') px(c, cx + i * k, y + r * k, k, k); });
    cx += (g[0].length + 1) * k;
  }
}
function disc(cx, cy, r, c, a) { for (let y = cy - r; y <= cy + r; y++) { const dx = Math.floor(Math.sqrt(Math.max(r * r - (y - cy) ** 2, 0))); px(c, cx - dx, y, 2 * dx + 1, 1, a); } }

function island(i, cx) {
  const S = '#2a1650', R = '#5a3590', T = '#2a5c58', bl = (tick >> 4) & 1;
  [44, 40, 34, 26, 18].forEach((w, r) => {
    const y = 43 - r;
    px(S, cx - w / 2, y, w); px(R, cx - w / 2, y, r === 4 ? w : 1); if (r < 4) px(R, cx + w / 2 - 1, y);
  });
  [[36, .5], [28, .35], [20, .2]].forEach(([w, a], k) => px('#1d0f38', cx - w / 2 + sw(k), HOR + 1 + k, w, 1, a));
  const palm = (x, h) => { const t = 38 - h, q = cx + x; px(MASTRO, q, t, 1, h + 1); px(T, q - 3, t - 1, 7); px(T, q - 2, t - 2, 5); px(T, q - 5, t, 2); px(T, q + 4, t, 2); px(T, q - 4, t + 1); px(T, q + 4, t + 1); };
  if (i === 0) { px(MASTRO, cx - 8, 32, 1, 7); px(F_AMA, cx - 11, 28, 7, 6, .12); px(F_AMA, cx - 9, 30, 3, 2, .7 + .3 * bl); palm(6, 10); }
  if (i === 1) { px(CASCO_E, cx - 8, 34, 9, 5); px(CASCO, cx - 9, 33, 11); px(CASCO, cx - 7, 32, 7); px(CASCO, cx - 5, 31, 3); px(F_AMA, cx - 6, 35, 2, 2, .7 + .3 * bl); px(VELA_Q, cx - 2, 35, 2, 3); palm(7, 9); }
  if (i === 2) { px(BRASA, cx - 8, 32, 12, 8, .1 + .1 * bl); px(CASCO, cx - 6, 35, 8, 4); px('#8a5a3c', cx - 6, 34, 8); px(MASTRO, cx - 3, 34, 2, 5); px(F_AMA, cx - 3, 36, 2); palm(8, 10); }
  if (i === 3) { px(VELA, cx - 2, 24, 4, 15); px(F_VERM, cx - 2, 28, 4, 2); px(F_VERM, cx - 2, 33, 4, 2); px(CASCO, cx - 3, 20, 6); px(F_AMA, cx - 2, 21, 4, 3, .6 + .4 * bl); px(F_AMA, bl ? cx - 16 : cx + 2, 22, 14, 1, .3); palm(7, 8); }
  if (i === 4) {
    const f = Math.floor(tick / 14) & 1;
    px(F_LAR, cx - 8, 31, 11, 8, .12); px(CASCO_E, cx - 5, 37, 6); px(CASCO, cx - 4, 38, 4);
    px(F_VERM, cx - 3, f ? 33 : 34, 3, 4); px(F_LAR, cx - 2, f ? 34 : 35, 1, 3); px(F_AMA, cx - 2, 36);
    px(MASTRO, cx + 4, 32, 1, 7); px(CASCO, cx + 2, 31, 6, 3); palm(-8, 9);
  }
}
function boat(b, oy, fire, f) {
  const y = (v) => v + oy;
  px(MASTRO, b, y(26), 1, 15);
  for (let r = 31; r < 38; r++) px(VELA, b - (r - 30) - 1, y(r), r - 30);
  for (let r = 29; r < 38; r++) px(VELA, b + 2, y(r), 9);
  if (fire) [[2, 29, 4], [8, 29, 3], [9, 30, 2], [2, 30, 2], [6, 31, 2], [10, 33, 1], [2, 35, 1]].forEach(([d, r, w]) => px(VELA_Q, b + d, y(r), w));
  px('#8a5a3c', b - 12, y(40), 25); px(CASCO, b - 11, y(41), 23); px(CASCO, b - 9, y(42), 19); px(CASCO_E, b - 7, y(43), 15);
  px(CASCO, b - 14, y(38), 3, 2); px(CASCO, b + 12, y(38), 3, 2);
  [-4, 3, 8].forEach((d) => px(F_AMA, b + d, y(41), 1, 1, .8));
  if (!fire) return;
  const a = f === 0;
  [[3, a ? 24 : 25, 2, 5, F_VERM], [6, a ? 22 : 23, 2, 7, F_VERM], [9, a ? 25 : 24, 2, 4, F_VERM],
   [3, a ? 26 : 27, 1, 3, F_LAR], [6, a ? 24 : 25, 1, 5, F_LAR], [9, a ? 27 : 26, 1, 2, F_LAR], [6, a ? 27 : 26, 1, 2, F_AMA],
   [-6, a ? 28 : 29, 2, 4, F_VERM], [-3, a ? 27 : 26, 2, 5, F_VERM], [-6, a ? 30 : 31, 1, 2, F_LAR], [-3, a ? 29 : 28, 1, 3, F_LAR], [-3, 31, 1, 1, F_AMA],
   [-9, a ? 38 : 37, 2, 2, F_VERM], [-2, 38, 3, 2, F_LAR], [5, a ? 37 : 38, 2, 3, F_VERM], [9, a ? 38 : 39, 2, 1, F_LAR], [-1, 39, 1, 1, F_AMA], [6, 39, 1, 1, F_AMA],
  ].forEach(([d, r, w, h, c]) => px(c, b + d, r + oy, w, h));
}
function draw() {
  SKY.forEach((c, i) => { px(c, 0, i * 4, W, 4); if (i) for (let x = 1; x < W; x += 2) px(c, x, i * 4 - 1); });
  stars.forEach(([x, y], i) => {
    const sx = (((x - cam * 0.12) % W) + W) % W, al = 0.575 + 0.425 * Math.cos(2 * Math.PI * (tick / 30 / [3, 4, 2.4, 5][i % 4] + i * 0.13)), c = i % 3 ? '#fff' : LAV;
    if (i % 9 === 0) { px(c, sx, y - 1, 1, 3, al); px(c, sx - 1, y, 3, 1, al); } else px(c, sx, y, 1, 1, al);
  });
  disc(182, 14, 12, LUA, .07); disc(182, 14, 10, LUA, .1); disc(182, 14, 8, LUA, 1);
  [[-3, -3, 2], [2, -1, 3], [-2, 3, 2], [3, 4, 2], [-5, 0, 1]].forEach(([d, e, w]) => { px(LUA_S, 182 + d, 14 + e, w); px(LUA_S, 182 + d, 15 + e, Math.max(w - 1, 1)); });
  for (let x = 0; x < W; x++) { const xx = x + cam * 0.35, h = Math.max(1, Math.min(2 + Math.trunc(1.6 * Math.sin(xx / 9) + 1.2 * Math.sin(xx / 4.3 + 1)), 5)); px('#1d0f38', x, HOR - h, 1, h); }
  TITLES.forEach((nm, i) => {
    const x = Math.round(8 + i * DIST - cam), k = i ? 2 : 3, y = i ? 8 : 5;
    if (x > W || x < -135) return;
    txt(nm, x + 1, y + 1, k, '#3a1d5e'); txt(nm, x, y, k, ROSA);
    px(F_AMA, x + tw(nm, k) + 4, y + 6 * k, 3 * k, k, tick % 30 < 15 ? 1 : 0);
    if (!i) txt('DATA ENGINEER', x, 30, 1, LAV);
  });
  ['#3a1d5e', '#2e1752', '#251245', '#1c0e38', '#150b2e', '#0f0824'].forEach((c, i) => px(c, 0, HOR + i * 4, W, 4));
  rip.forEach(([x, y, w], i) => { const f = 0.5 + (y - HOR) / 36, P = W + 14, sx = ((((x - cam * f) % P) + P) % P) - 14 + sw(i); px('#5a3590', sx, y, w, 1, .55); });
  [[10, 2], [7, 5], [11, 8], [5, 11], [8, 14], [4, 17]].forEach(([w, d], k) => px(LUA, 182 - (w >> 1) + sw(k), HOR + d, w, 1, .45));
  for (let i = 0; i < 5; i++) { const cx = Math.round(ISX + i * DIST - cam); if (cx > -30 && cx < W + 30) island(i, cx); }
  const b = BX, oy = moving ? (tick >> 2) & 1 : 0, f = Math.floor(tick / 14) & 1;
  px(CASCO_E, b - 11, HOR + 1, 23, 1, .55); px(CASCO_E, b - 8, HOR + 2, 17, 1, .4); px(CASCO_E, b - 5, HOR + 3, 11, 1, .25);
  if (burning) {
    [[16, .05], [12, .07], [8, .09]].forEach(([rr]) => { for (let y = 30 - (rr >> 1); y <= 30 + (rr >> 1); y++) { const dx = Math.floor(rr * Math.sqrt(Math.max(1 - ((y - 30) / (rr / 2)) ** 2, 0))); px(F_LAR, b + 2 - dx, y + oy, 2 * dx + 1, 1, .8 + .2 * (.5 - .5 * Math.cos(tick / 8.6))); } });
    [[9, 2], [5, 4], [11, 6], [6, 8], [9, 10], [4, 12]].forEach(([w, d], k) => px(F_LAR, b + 2 - (w >> 1) + sw(k), HOR + d, w, 1, .55));
  }
  if (moving < 0) { sc.save(); sc.translate(2 * b + 1, 0); sc.scale(-1, 1); boat(b, oy, false, 0); sc.restore(); } else boat(b, oy, burning, f);
  if (burning) {
    emb.forEach(([dx, y0, dl, du], i) => { const p = ((tick / 30 + dl) / du) % 1; px([F_AMA, F_LAR, F_VERM][i % 3], b + dx + 3 * p, y0 - 15 * p, 1, 1, 1 - p); });
    const s = 'BURN THE BOATS.', n = reduce ? s.length : Math.min(s.length, Math.floor((tick - burnT) / 3) + 1);
    txt(s.slice(0, n), 8, 55, 1, BRASA);
  }
  for (let y = 0; y < H; y += 2) px('#000', 0, y, W, 1, .1);
  sc.globalAlpha = 1;
}
function sail(id, done) {
  camT = ids.indexOf(id) * DIST; here = id; burning = false;
  arrive = () => { if (id === 'contact') { burning = true; burnT = tick; unlock('burn'); } done(); };
}
let lt = 0;
function loop(t) {
  requestAnimationFrame(loop);
  if (t - lt < 33) return;
  lt = t;
  if (!reduce) tick++;
  const d = camT - cam;
  if (Math.abs(d) < 0.01) { cam = camT; moving = 0; if (arrive) { const a = arrive; arrive = null; a(); } }
  else { cam += Math.sign(d) * (reduce ? Math.abs(d) : Math.min(Math.abs(d), Math.min(Math.max(5, Math.abs(d) / 48), 0.6 + Math.abs(d) * 0.05))); moving = Math.sign(d); }
  draw();
}
requestAnimationFrame(loop);
let moonHits = 0;
sea.addEventListener('click', (e) => {
  const r = sea.getBoundingClientRect(), x = ((e.clientX - r.left) / r.width) * W, y = ((e.clientY - r.top) / r.height) * H;
  if (Math.hypot(x - 182, y - 14) < 13) {
    if (++moonHits === 3) unlock('moon');
    beep(660, 990);
    return;
  }
  showTab(ids[(ids.indexOf(here) + 1) % ids.length]);
});

const visited = new Set();
function showTab(id) {
  if (!ids.includes(id)) return;
  $$('.tab-panel').forEach((p) => p.classList.remove('show'));
  sail(id, () => $('#' + id).classList.add('show'));
  $$('.nav-btn').forEach((a) => a.classList.toggle('active', a.getAttribute('href') === '#' + id));
  visited.add(id);
  if (id === 'projects') unlock('quests');
  if (ids.every((x) => visited.has(x))) unlock('explorer');
  scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' });
}
document.addEventListener('click', (e) => {
  const a = e.target.closest('a[href^="#"]');
  if (a) { e.preventDefault(); showTab(a.getAttribute('href').slice(1)); }
});
$$('.tab-panel').forEach((p, i, all) => {
  const n = all[i + 1];
  if (n) p.insertAdjacentHTML('beforeend', `<div class="next"><a href="#${n.id}" class="pixel-btn sm primary">SAIL TO NEXT ISLAND ▶</a></div>`);
});
$('#contact').insertAdjacentHTML('beforeend', '<div class="next"><a href="#home" class="pixel-btn sm">↺ NEW VOYAGE</a></div>');
showTab('home');

const sub = $('.hero .subtitle');
const typeHero = () => {
  if (!sub || reduce) return;
  const txt = sub.textContent.trim();
  sub.style.minHeight = sub.offsetHeight + 'px';
  sub.textContent = '';
  sub.classList.add('cursor');
  let i = 0;
  const timer = setInterval(() => {
    sub.textContent = txt.slice(0, ++i);
    if (i >= txt.length) clearInterval(timer);
  }, 32);
};

$$('.skill-card[data-xp]').forEach((card) => {
  const xp = +card.dataset.xp;
  card.insertAdjacentHTML('beforeend',
    `<div class="xp"><span>LV.${Math.max(1, Math.round(xp / 20))}</span><div class="xp-track"><div class="xp-fill" data-w="${xp}"></div></div></div>`);
});
const grid = $('.skills-grid');
const fillXp = () => $$('.xp-fill').forEach((f) => { f.style.width = f.dataset.w + '%'; });
if (grid) {
  if (reduce) fillXp();
  else new IntersectionObserver((en, o) => { if (en[0].isIntersecting) { fillXp(); o.disconnect(); } }, { threshold: 0.3 }).observe(grid);
}

$$('.project-card').forEach((card) => {
  const done = (card.dataset.status || 'complete').toLowerCase() === 'complete';
  const el = document.createElement('span');
  el.className = 'stamp' + (done ? '' : ' wip');
  el.textContent = done ? '★ COMPLETE' : '▶ IN PROGRESS';
  const tag = $('.project-tag', card);
  if (tag) {
    const top = document.createElement('div');
    top.className = 'card-top';
    tag.replaceWith(top);
    top.append(tag, el);
  } else card.prepend(el);
});

const hpBox = $('.hp-bar-container');
const hpFill = $('.hp-fill');
let hp = 85;
if (hpBox && hpFill) {
  hpBox.title = 'Click for coffee';
  hpBox.addEventListener('click', () => {
    hp = Math.min(100, hp + 15);
    hpFill.style.width = hp + '%';
    toast('☕ +15 HP', hp === 100 ? 'Fully caffeinated!' : 'Coffee break!');
    beep(660, 990);
  });
}

addEventListener('keydown', (e) => {
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  if (document.body.classList.contains('locked')) { if (e.key === 'Enter' && !e.target.closest('button')) startGame(); return; }
  if (e.key === 'Escape') { pauseGame(); return; }
  const i = '12345'.indexOf(e.key);
  if (i > -1 && e.key.length === 1) {
    showTab(ids[i]);
    beep();
  }
});

const konami = ['ArrowUp', 'ArrowUp', 'ArrowDown', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'ArrowLeft', 'ArrowRight', 'b', 'a'];
let pos = 0;
addEventListener('keydown', (e) => {
  const k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
  pos = k === konami[pos] ? pos + 1 : (k === konami[0] ? 1 : 0);
  if (pos === konami.length) {
    pos = 0;
    document.body.classList.toggle('cheat');
    toast('CHEAT ACTIVATED', '+30 lives');
    unlock('secret');
  }
});

$('.footer')?.insertAdjacentHTML('beforeend', '<p style="margin-top:8px">HINT: PRESS 1-5 TO SWITCH TABS • ESC = PAUSE • TRY ↑ ↑ ↓ ↓ ← → ← → B A • POKE THE MOON</p>');
const MAIL = 'vitinjordao@gmail.com';
$('#btn-copy').addEventListener('click', async () => {
  try { await navigator.clipboard.writeText(MAIL); } catch {
    const t = document.createElement('textarea');
    t.value = MAIL;
    document.body.append(t);
    t.select();
    document.execCommand('copy');
    t.remove();
  }
  toast('📋 EMAIL COPIED', MAIL);
});
