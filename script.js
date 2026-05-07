function setFlip(el, value) {
  const card = el.querySelector('.card');
  const topSpan = card.querySelector('.top span');
  const bottomSpan = card.querySelector('.bottom span');
  const current = topSpan.textContent;
  const next = String(value);

  if (current === next) return;

  card.querySelectorAll('.top-flip, .bottom-flip').forEach(f => f.remove());

  const topFlip = document.createElement('div');
  topFlip.className = 'top-flip';
  topFlip.innerHTML = `<span>${current}</span>`;

  const bottomFlip = document.createElement('div');
  bottomFlip.className = 'bottom-flip';
  bottomFlip.innerHTML = `<span>${next}</span>`;

  card.appendChild(topFlip);
  card.appendChild(bottomFlip);

  bottomSpan.textContent = current;
  topSpan.textContent = next;

  setTimeout(() => {
    bottomSpan.textContent = next;
    topFlip.remove();
    bottomFlip.remove();
  }, 1000);
}

function pad(n) {
  return String(n).padStart(2, '0');
}

const TIMEZONES = [
  { id: 'Europe/Lisbon', label: 'Portugalia (Lizbona)' },
  { id: 'Europe/Warsaw', label: 'Polska (Warszawa)' },
  { id: 'Europe/London', label: 'Wielka Brytania (Londyn)' },
  { id: 'Europe/Paris', label: 'Francja (Paryż)' },
  { id: 'Europe/Berlin', label: 'Niemcy (Berlin)' },
  { id: 'Europe/Madrid', label: 'Hiszpania (Madryt)' },
  { id: 'Europe/Rome', label: 'Włochy (Rzym)' },
  { id: 'Europe/Athens', label: 'Grecja (Ateny)' },
  { id: 'Europe/Moscow', label: 'Rosja (Moskwa)' },
  { id: 'America/New_York', label: 'USA – Nowy Jork' },
  { id: 'America/Chicago', label: 'USA – Chicago' },
  { id: 'America/Denver', label: 'USA – Denver' },
  { id: 'America/Los_Angeles', label: 'USA – Los Angeles' },
  { id: 'America/Sao_Paulo', label: 'Brazylia (São Paulo)' },
  { id: 'America/Mexico_City', label: 'Meksyk' },
  { id: 'Africa/Cairo', label: 'Egipt (Kair)' },
  { id: 'Africa/Johannesburg', label: 'RPA (Johannesburg)' },
  { id: 'Asia/Dubai', label: 'ZEA (Dubaj)' },
  { id: 'Asia/Kolkata', label: 'Indie (Delhi)' },
  { id: 'Asia/Shanghai', label: 'Chiny (Szanghaj)' },
  { id: 'Asia/Tokyo', label: 'Japonia (Tokio)' },
  { id: 'Asia/Singapore', label: 'Singapur' },
  { id: 'Australia/Sydney', label: 'Australia (Sydney)' },
  { id: 'Pacific/Auckland', label: 'Nowa Zelandia (Auckland)' }
];

const TZ_KEY = 'clock-tz';
let currentTZ = localStorage.getItem(TZ_KEY) || 'Europe/Lisbon';

const tzSelect = document.getElementById('tz-select');
TIMEZONES.forEach(tz => {
  const opt = document.createElement('option');
  opt.value = tz.id;
  opt.textContent = tz.label;
  if (tz.id === currentTZ) opt.selected = true;
  tzSelect.appendChild(opt);
});

tzSelect.addEventListener('change', () => {
  currentTZ = tzSelect.value;
  localStorage.setItem(TZ_KEY, currentTZ);
  updateClock();
});

function getTZParts(tz) {
  const fmt = new Intl.DateTimeFormat('en-GB', {
    timeZone: tz,
    hour12: false,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    weekday: 'long',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit'
  });
  const parts = {};
  fmt.formatToParts(new Date()).forEach(p => { parts[p.type] = p.value; });
  if (parts.hour === '24') parts.hour = '00';
  return parts;
}

function updateClock() {
  const p = getTZParts(currentTZ);
  const h = p.hour;
  const m = p.minute;
  const s = p.second;

  setFlip(document.getElementById('h1'), h[0]);
  setFlip(document.getElementById('h2'), h[1]);
  setFlip(document.getElementById('m1'), m[0]);
  setFlip(document.getElementById('m2'), m[1]);
  setFlip(document.getElementById('s1'), s[0]);
  setFlip(document.getElementById('s2'), s[1]);

  const dayNames = { Monday:'Poniedziałek', Tuesday:'Wtorek', Wednesday:'Środa', Thursday:'Czwartek', Friday:'Piątek', Saturday:'Sobota', Sunday:'Niedziela' };
  const months = ['Stycznia','Lutego','Marca','Kwietnia','Maja','Czerwca','Lipca','Sierpnia','Września','Października','Listopada','Grudnia'];
  const dayName = dayNames[p.weekday] || p.weekday;
  const monthName = months[parseInt(p.month, 10) - 1];
  document.getElementById('date-line').textContent =
    `${dayName} • ${parseInt(p.day,10)} ${monthName} ${p.year}`;
}

updateClock();
setInterval(updateClock, 1000);

const tabs = document.querySelectorAll('.tab');
const views = document.querySelectorAll('.view');
tabs.forEach(tab => {
  tab.addEventListener('click', () => {
    tabs.forEach(t => t.classList.remove('active'));
    views.forEach(v => v.classList.remove('active'));
    tab.classList.add('active');
    document.getElementById(tab.dataset.tab).classList.add('active');
  });
});

let timerInterval = null;
let timerRemaining = 0;
let timerRunning = false;

function renderTimer(totalSec) {
  const h = pad(Math.floor(totalSec / 3600));
  const m = pad(Math.floor((totalSec % 3600) / 60));
  const s = pad(totalSec % 60);
  setFlip(document.getElementById('th1'), h[0]);
  setFlip(document.getElementById('th2'), h[1]);
  setFlip(document.getElementById('tm1'), m[0]);
  setFlip(document.getElementById('tm2'), m[1]);
  setFlip(document.getElementById('ts1'), s[0]);
  setFlip(document.getElementById('ts2'), s[1]);
}

function timerTick() {
  if (timerRemaining <= 0) {
    clearInterval(timerInterval);
    timerInterval = null;
    timerRunning = false;
    renderTimer(0);
    playAlarm();
    return;
  }
  timerRemaining--;
  renderTimer(timerRemaining);
}

function playAlarm() {
  try {
    const ctx = new (window.AudioContext || window.webkitAudioContext)();
    const beep = (start, duration) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.type = 'square';
      osc.frequency.value = 880;
      gain.gain.setValueAtTime(0.0001, ctx.currentTime + start);
      gain.gain.exponentialRampToValueAtTime(0.3, ctx.currentTime + start + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + start + duration);
      osc.start(ctx.currentTime + start);
      osc.stop(ctx.currentTime + start + duration);
    };
    for (let i = 0; i < 6; i++) beep(i * 0.3, 0.2);
  } catch (e) {}
}

document.getElementById('timer-start').addEventListener('click', () => {
  if (timerRunning) return;
  if (timerRemaining <= 0) {
    const h = parseInt(document.getElementById('ti-h').value) || 0;
    const m = parseInt(document.getElementById('ti-m').value) || 0;
    const s = parseInt(document.getElementById('ti-s').value) || 0;
    timerRemaining = h * 3600 + m * 60 + s;
  }
  if (timerRemaining <= 0) return;
  timerRunning = true;
  renderTimer(timerRemaining);
  timerInterval = setInterval(timerTick, 1000);
});

document.getElementById('timer-pause').addEventListener('click', () => {
  if (timerInterval) {
    clearInterval(timerInterval);
    timerInterval = null;
    timerRunning = false;
  }
});

document.getElementById('timer-reset').addEventListener('click', () => {
  if (timerInterval) clearInterval(timerInterval);
  timerInterval = null;
  timerRunning = false;
  timerRemaining = 0;
  renderTimer(0);
});

renderTimer(0);

let swInterval = null;
let swStart = 0;
let swElapsed = 0;
let swRunning = false;
let lapCount = 0;

function renderStopwatch(ms) {
  const totalSec = Math.floor(ms / 1000);
  const m = pad(Math.floor(totalSec / 60) % 100);
  const s = pad(totalSec % 60);
  const cs = pad(Math.floor((ms % 1000) / 10));
  setFlip(document.getElementById('sm1'), m[0]);
  setFlip(document.getElementById('sm2'), m[1]);
  setFlip(document.getElementById('ss1'), s[0]);
  setFlip(document.getElementById('ss2'), s[1]);
  setFlip(document.getElementById('sms1'), cs[0]);
  setFlip(document.getElementById('sms2'), cs[1]);
}

function swTick() {
  const now = Date.now();
  const ms = swElapsed + (now - swStart);
  renderStopwatch(ms);
}

document.getElementById('sw-start').addEventListener('click', (e) => {
  if (!swRunning) {
    swRunning = true;
    swStart = Date.now();
    swInterval = setInterval(swTick, 50);
    e.target.textContent = 'Stop';
  } else {
    swRunning = false;
    swElapsed += Date.now() - swStart;
    clearInterval(swInterval);
    swInterval = null;
    e.target.textContent = 'Start';
  }
});

document.getElementById('sw-lap').addEventListener('click', () => {
  if (!swRunning && swElapsed === 0) return;
  const ms = swRunning ? swElapsed + (Date.now() - swStart) : swElapsed;
  const totalSec = Math.floor(ms / 1000);
  const mm = pad(Math.floor(totalSec / 60));
  const ss = pad(totalSec % 60);
  const cs = pad(Math.floor((ms % 1000) / 10));
  lapCount++;
  const li = document.createElement('li');
  li.innerHTML = `<span>Okrążenie ${lapCount}</span><span>${mm}:${ss}.${cs}</span>`;
  const laps = document.getElementById('laps');
  laps.insertBefore(li, laps.firstChild);
});

document.getElementById('sw-reset').addEventListener('click', () => {
  if (swInterval) clearInterval(swInterval);
  swInterval = null;
  swRunning = false;
  swStart = 0;
  swElapsed = 0;
  lapCount = 0;
  document.getElementById('laps').innerHTML = '';
  document.getElementById('sw-start').textContent = 'Start';
  renderStopwatch(0);
});

renderStopwatch(0);
