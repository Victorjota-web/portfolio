const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const store = {
  get: (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } },
  set: (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} },
};
const ids = ['about', 'projects', 'experience', 'contact'];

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
};
let got = store.get('ach', []);
const updateAch = () => { $('#btn-ach').textContent = `🏆 ${got.length}/${Object.keys(ACH).length}`; };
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
setTimeout(() => unlock('start'), 900);

document.addEventListener('click', (e) => {
  if (e.target.closest('.pixel-btn, .nav-btn')) beep();
  const a = e.target.closest('a.pixel-btn');
  if (a && /DEMO/i.test(a.textContent)) unlock('demo');
});

const seen = new Set();
const secObs = new IntersectionObserver((entries) => entries.forEach((e) => {
  if (!e.isIntersecting) return;
  seen.add(e.target.id);
  $$('.nav-btn').forEach((a) => a.classList.toggle('active', a.getAttribute('href') === '#' + e.target.id));
  if (e.target.id === 'projects') unlock('quests');
  if (ids.every((x) => seen.has(x))) unlock('explorer');
}), { threshold: 0.35 });
ids.forEach((id) => { const el = document.getElementById(id); if (el) secObs.observe(el); });

const sub = $('.hero .subtitle');
if (sub && !reduce) {
  const txt = sub.textContent.trim();
  sub.style.minHeight = sub.offsetHeight + 'px';
  sub.textContent = '';
  sub.classList.add('cursor');
  let i = 0;
  const timer = setInterval(() => {
    sub.textContent = txt.slice(0, ++i);
    if (i >= txt.length) clearInterval(timer);
  }, 32);
}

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
  const i = '1234'.indexOf(e.key);
  if (i > -1 && e.key.length === 1) {
    document.getElementById(ids[i])?.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth' });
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

$('.footer')?.insertAdjacentHTML('beforeend', '<p style="margin-top:8px">HINT: PRESS 1-4 TO JUMP • TRY ↑ ↑ ↓ ↓ ← → ← → B A</p>');