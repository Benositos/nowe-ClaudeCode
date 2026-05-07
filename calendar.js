const STORAGE_KEY = 'calendar-tasks';
const MONTHS = ['Styczeń','Luty','Marzec','Kwiecień','Maj','Czerwiec','Lipiec','Sierpień','Wrzesień','Październik','Listopad','Grudzień'];
const MONTHS_SHORT = ['Sty','Lut','Mar','Kwi','Maj','Cze','Lip','Sie','Wrz','Paź','Lis','Gru'];

const today = new Date();
const todayY = today.getFullYear();
const todayM = today.getMonth();
const todayD = today.getDate();

let viewYear = todayY;
let viewMonth = todayM;

/* ── Algorytm Wielkanocny (Meeus/Jones/Butcher) ──────── */
function easter(year) {
  const a = year % 19;
  const b = Math.floor(year / 100);
  const c = year % 100;
  const d = Math.floor(b / 4);
  const e = b % 4;
  const f = Math.floor((b + 8) / 25);
  const g = Math.floor((b - f + 1) / 3);
  const h = (19 * a + b - d - g + 15) % 30;
  const i = Math.floor(c / 4);
  const k = c % 4;
  const l = (32 + 2 * e + 2 * i - h - k) % 7;
  const m = Math.floor((a + 11 * h + 22 * l) / 451);
  const month = Math.floor((h + l - 7 * m + 114) / 31) - 1; // 0-based
  const day   = ((h + l - 7 * m + 114) % 31) + 1;
  return new Date(year, month, day);
}

function addDays(date, n) {
  const d = new Date(date);
  d.setDate(d.getDate() + n);
  return d;
}

function getPolishHolidays(year) {
  const e = easter(year);
  const holidays = {};

  const add = (date, name) => {
    const key = `${date.getFullYear()}-${String(date.getMonth()+1).padStart(2,'0')}-${String(date.getDate()).padStart(2,'0')}`;
    holidays[key] = name;
  };

  add(new Date(year, 0,  1), 'Nowy Rok');
  add(new Date(year, 0,  6), 'Trzech Króli');
  add(e,                      'Wielkanoc');
  add(addDays(e, 1),          'Lany Poniedziałek');
  add(new Date(year, 4,  1), 'Święto Pracy');
  add(new Date(year, 4,  3), 'Święto Konstytucji');
  add(addDays(e, 49),         'Zesłanie Ducha Św.');
  add(addDays(e, 60),         'Boże Ciało');
  add(new Date(year, 7, 15), 'Wniebowzięcie NMP');
  add(new Date(year,10,  1), 'Wszystkich Świętych');
  add(new Date(year,10, 11), 'Święto Niepodległości');
  add(new Date(year,11, 25), 'Boże Narodzenie');
  add(new Date(year,11, 26), '2. dzień Bożego Nar.');

  return holidays;
}

/* ── Storage ─────────────────────────────────────────── */
function loadTasks() {
  try { return JSON.parse(localStorage.getItem(STORAGE_KEY)) || {}; }
  catch { return {}; }
}

function saveTasks(tasks) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks));
}

function dayKey(y, m, d) {
  return `${y}-${String(m + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
}

function getTasks(key) {
  return loadTasks()[key] || [];
}

function setDayTasks(key, list) {
  const all = loadTasks();
  if (list.length === 0) delete all[key];
  else all[key] = list;
  saveTasks(all);
}

/* ── Zakładki miesięcy ───────────────────────────────── */
const monthTabs = document.getElementById('month-tabs');
MONTHS.forEach((name, idx) => {
  const btn = document.createElement('button');
  btn.className = 'month-tab';
  btn.textContent = MONTHS_SHORT[idx];
  btn.dataset.month = idx;
  btn.addEventListener('click', () => { viewMonth = idx; showGrid(); });
  monthTabs.appendChild(btn);
});

document.getElementById('year-prev').addEventListener('click', () => { viewYear--; showGrid(); });
document.getElementById('year-next').addEventListener('click', () => { viewYear++; showGrid(); });
document.getElementById('back-btn').addEventListener('click', showGrid);

/* ── Renderowanie siatki ─────────────────────────────── */
function renderMonthTabs() {
  document.querySelectorAll('.month-tab').forEach(t =>
    t.classList.toggle('active', parseInt(t.dataset.month, 10) === viewMonth)
  );
  document.getElementById('cal-year').textContent = viewYear;
  document.getElementById('cal-month-title').textContent = `${MONTHS[viewMonth]} ${viewYear}`;
}

function renderGrid() {
  const grid = document.getElementById('cal-grid');
  grid.innerHTML = '';

  const holidays = getPolishHolidays(viewYear);

  const firstDay = new Date(viewYear, viewMonth, 1);
  let startWeekday = firstDay.getDay();
  startWeekday = startWeekday === 0 ? 6 : startWeekday - 1;

  const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();

  for (let i = 0; i < startWeekday; i++) {
    const empty = document.createElement('div');
    empty.className = 'day-cell empty';
    grid.appendChild(empty);
  }

  for (let d = 1; d <= daysInMonth; d++) {
    const cell = document.createElement('div');
    cell.className = 'day-cell';

    const key = dayKey(viewYear, viewMonth, d);
    const tasks = getTasks(key);
    const weekday = new Date(viewYear, viewMonth, d).getDay();
    const holidayName = holidays[key];

    if (weekday === 0 || weekday === 6) cell.classList.add('weekend');
    if (holidayName) cell.classList.add('holiday');
    if (viewYear === todayY && viewMonth === todayM && d === todayD) cell.classList.add('today');

    if (holidayName) {
      const label = document.createElement('span');
      label.className = 'holiday-label';
      label.textContent = holidayName;
      cell.appendChild(label);
    }

    if (tasks.length > 0) {
      cell.classList.add('has-tasks');
      if (tasks.every(t => t.done)) cell.classList.add('all-done');
      const count = document.createElement('span');
      count.className = 'task-count';
      const open = tasks.filter(t => !t.done).length;
      count.textContent = open > 0 ? `${open}/${tasks.length}` : `✓${tasks.length}`;
      cell.appendChild(count);
    }

    const num = document.createElement('span');
    num.textContent = d;
    cell.appendChild(num);

    cell.addEventListener('click', () => openDay(viewYear, viewMonth, d));
    grid.appendChild(cell);
  }
}

function showGrid() {
  document.getElementById('grid-view').classList.add('active');
  document.getElementById('day-view').classList.remove('active');
  renderMonthTabs();
  renderGrid();
}

/* ── Widok dnia ──────────────────────────────────────── */
let activeDayKey = null;

function openDay(y, m, d) {
  viewYear = y;
  viewMonth = m;
  activeDayKey = dayKey(y, m, d);

  document.getElementById('grid-view').classList.remove('active');
  document.getElementById('day-view').classList.add('active');

  const date = new Date(y, m, d);
  const dayNames = ['Niedziela','Poniedziałek','Wtorek','Środa','Czwartek','Piątek','Sobota'];
  const holidays = getPolishHolidays(y);
  const holidayName = holidays[activeDayKey];
  const title = `${dayNames[date.getDay()]} • ${d} ${MONTHS[m]} ${y}`;
  document.getElementById('day-title').textContent = holidayName ? `${title} — ${holidayName}` : title;

  renderTaskList();
  document.getElementById('task-input').focus();
}

function renderTaskList() {
  const list = document.getElementById('task-list');
  list.innerHTML = '';
  const tasks = getTasks(activeDayKey);

  tasks.forEach((task, idx) => {
    const li = document.createElement('li');
    li.className = 'task-item' + (task.done ? ' done' : '');

    const checkbox = document.createElement('input');
    checkbox.type = 'checkbox';
    checkbox.className = 'task-checkbox';
    checkbox.checked = task.done;
    checkbox.addEventListener('change', () => {
      const current = getTasks(activeDayKey);
      current[idx].done = checkbox.checked;
      setDayTasks(activeDayKey, current);
      renderTaskList();
    });

    const text = document.createElement('span');
    text.className = 'task-text';
    text.textContent = task.text;

    const del = document.createElement('button');
    del.className = 'task-delete';
    del.innerHTML = '×';
    del.title = 'Usuń';
    del.addEventListener('click', () => {
      const current = getTasks(activeDayKey);
      current.splice(idx, 1);
      setDayTasks(activeDayKey, current);
      renderTaskList();
    });

    li.appendChild(checkbox);
    li.appendChild(text);
    li.appendChild(del);
    list.appendChild(li);
  });
}

document.getElementById('task-form').addEventListener('submit', (e) => {
  e.preventDefault();
  const input = document.getElementById('task-input');
  const value = input.value.trim();
  if (!value) return;
  const current = getTasks(activeDayKey);
  current.push({ text: value, done: false });
  setDayTasks(activeDayKey, current);
  input.value = '';
  renderTaskList();
});

/* ── Logika startu ───────────────────────────────────── */
function decideInitialView() {
  const todayKey = dayKey(todayY, todayM, todayD);
  const todayTasks = getTasks(todayKey);
  const isFirstOfMonth = todayD === 1;
  const hasOpenTasks = todayTasks.length > 0 && todayTasks.some(t => !t.done);

  if (!isFirstOfMonth && hasOpenTasks) {
    openDay(todayY, todayM, todayD);
  } else {
    showGrid();
  }
}

decideInitialView();
