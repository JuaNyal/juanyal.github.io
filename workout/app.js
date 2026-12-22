import { DAYS } from './plan.js';
import * as L from './logic.js';

const KEY = 'four-plates-v1';
const $ = s => document.querySelector(s);
const app = $('#app');

// ---------- Storage ----------
function load() {
  const empty = { sessions: [], active: null, unit: 'lb' };
  try { return { ...empty, ...JSON.parse(localStorage.getItem(KEY) || '{}') }; }
  catch { return empty; }
}
const store = load();
function save() {
  try { localStorage.setItem(KEY, JSON.stringify(store)); return true; }
  catch { toast('Couldn’t save on this device. Storage may be full or blocked by private browsing.'); return false; }
}

// ---------- Helpers ----------
function h(tag, props = {}, ...kids) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) {
    if (v == null || v === false) continue;
    if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
    else el.setAttribute(k, v === true ? '' : v);
  }
  el.append(...kids.flat().filter(k => k != null && k !== false));
  return el;
}
function svg(tag, attrs = {}, ...kids) {
  const el = document.createElementNS('http://www.w3.org/2000/svg', tag);
  for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, v);
  el.append(...kids);
  return el;
}
const dayById = id => DAYS.find(d => d.id === id);
const clock = sec => `${Math.floor(sec / 60)}:${String(Math.floor(sec % 60)).padStart(2, '0')}`;
const date = (t, o = { weekday: 'short', month: 'short', day: 'numeric' }) => new Date(t).toLocaleDateString(undefined, o);
const weight = lb => `${L.toUnit(lb, store.unit)} ${store.unit}`;
const range = e => `${e.sets} × ${e.lo}–${e.hi}${e.unit === 'sec' ? ' sec' : ''}${e.per ? ` / ${e.per}` : ''}`;
function setsText(sets, unit) {
  const u = unit === 'sec' ? ' sec' : '';
  const same = sets.every(s => s.w === sets[0].w);
  if (same) return `${sets[0].w ? weight(sets[0].w) + ' × ' : ''}${sets.map(s => s.r).join(', ')}${u || (sets[0].w ? '' : ' reps')}`;
  return sets.map(s => s.w ? `${weight(s.w)} × ${s.r}${u}` : `${s.r}${u || ' reps'}`).join(', ');
}
let toastTimer;
function toast(msg) {
  $('#toast').textContent = msg;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { $('#toast').textContent = ''; }, 5000);
}
// Resolves to the chosen option's value, or null when dismissed.
function ask(title, body, options) {
  const d = $('#dialog');
  return new Promise(done => {
    let answer = null;
    d.setAttribute('aria-label', title);
    d.replaceChildren(h('h2', {}, title), body ? h('p', { class: 'muted' }, body) : '',
      h('div', { class: 'opts' }, options.map(o => h('button', { class: `btn ${o.cls || ''}`, onclick: () => { answer = o.value; d.close(); } }, o.label))));
    d.addEventListener('close', () => done(answer), { once: true });
    d.showModal();
  });
}

// ---------- Navigation ----------
let view = { tab: 'train', day: null };
function go(next) { view = next; render(); scrollTo(0, 0); app.focus({ preventScroll: true }); }
function render() {
  const tabs = [['train', store.active ? 'Workout' : 'Train'], ['progress', 'Progress'], ['history', 'History']];
  $('#tabs').replaceChildren(...tabs.map(([id, label]) =>
    h('button', { 'aria-current': view.tab === id && 'page', onclick: () => go({ tab: id, day: null }) }, label)));
  const screen = view.tab === 'progress' ? progress() : view.tab === 'history' ? history()
    : store.active ? workout() : view.day ? preview(dayById(view.day)) : home();
  app.replaceChildren(...screen.filter(Boolean));
  tick();
}

// ---------- Home ----------
function barbell(done) {
  // One plate per finished day, mirrored on both ends of the bar.
  const size = { 1: 96, 2: 84, 3: 70, 4: 56 };
  const g = [svg('rect', { class: 'steel', x: 4, y: 56, width: 352, height: 8, rx: 2 })];
  for (const x of [104, 248]) g.push(svg('rect', { class: 'steel', x, y: 46, width: 8, height: 28, rx: 2 }));
  DAYS.forEach((d, i) => {
    const H = size[d.id], a = { y: 60 - H / 2, width: 17, height: H, rx: 4, class: done.has(d.id) ? `p${d.id}` : 'slot' };
    g.push(svg('rect', { ...a, x: 84 - i * 21 }), svg('rect', { ...a, x: 259 + i * 21 }));
  });
  return h('div', { class: 'bar' }, svg('svg', { viewBox: '0 0 360 120', role: 'img', 'aria-label': `${done.size} of 4 workouts done this week` }, ...g));
}
function home() {
  const now = Date.now(), done = L.daysDoneThisWeek(store.sessions, now), id = L.nextDay(store.sessions, now);
  const n = done.size, day = id && dayById(id);
  return [
    h('h1', {}, n === 4 ? 'Bar’s loaded.' : n ? `${n} of 4 this week` : 'Load the bar'),
    h('p', { class: 'muted' }, n === 4 ? 'All four workouts done. Rest up, a new week starts Monday.' : 'Each workout you finish this week adds a plate.'),
    barbell(done),
    day && h('section', { class: 'next', 'data-day': id },
      h('p', {}, `Up next: day ${id}`), h('h2', {}, day.name),
      h('p', {}, `${day.exercises.length} exercises, about ${L.sessionMinutes(day)} min with abs`),
      h('button', { class: 'btn wide flip', onclick: () => go({ tab: 'train', day: id }) }, 'See workout')),
    h('section', { class: 'section' }, h('h2', {}, 'Your split'),
      h('ul', { class: 'days' }, DAYS.map(d => h('li', { 'data-day': d.id },
        h('button', { class: 'day', onclick: () => go({ tab: 'train', day: d.id }) },
          h('span', { class: 'disc', 'aria-hidden': 'true' }, String(d.id)),
          h('span', {}, h('strong', {}, d.name), h('span', { class: 'muted small' }, d.focus)),
          h('span', { class: 'muted small' }, done.has(d.id) ? 'Done ✓' : `${L.sessionMinutes(d)} min`)))))),
    h('section', { class: 'section stack' }, h('h2', {}, 'How it works'),
      h('p', {}, 'Heavy, low-rep lifts come first to build strength. Lighter work follows, kept short to limit bulk.'),
      h('p', {}, 'Stop most sets with 1–2 good reps left. When every set reaches the top of its range, the app raises your weight next time.'),
      h('p', {}, 'Monday, Tuesday, Thursday, Friday works well: your arms get a day off before you press and row.'),
      h('p', {}, 'Getting leaner depends mostly on food: enough protein and a small calorie deficit if you want to lose fat.')),
  ];
}
function preview(day) {
  return [
    h('button', { class: 'back', onclick: () => go({ tab: 'train', day: null }) }, '‹ This week'),
    h('div', { class: 'dayhead', 'data-day': day.id }, h('h1', {}, day.name), h('p', { class: 'muted' }, `About ${L.sessionMinutes(day)} min`)),
    h('div', { class: 'actions', 'data-day': day.id }, h('button', { class: 'btn main wide', onclick: () => start(day) }, 'Start workout')),
    h('div', { class: 'panel' }, h('h3', {}, 'Warm-up'), h('p', {}, day.warmup)),
    ...[['Lifts', false], ['Abs finisher', true]].map(([t, a]) => h('section', { class: 'section' }, h('h2', {}, t),
      h('ul', { class: 'plan' }, day.exercises.filter(e => !!e.abs === a).map(e => h('li', {}, h('span', {}, e.name), h('span', {}, range(e))))))),
  ];
}

// ---------- Live workout ----------
const hintFor = (ex, id) => L.suggest(ex, L.lastEntry(store.sessions, id), store.unit);
function makeItem(ex, id = ex.id) {
  const s = hintFor(ex, id);
  return { id, sets: Array.from({ length: ex.sets }, () => ({ w: s.w, r: null, done: false })) };
}
function start(day) {
  store.active = { day: day.id, start: Date.now(), rest: null, items: day.exercises.map(e => makeItem(e)) };
  save(); keepAwake(); unlockSound();
  go({ tab: 'train', day: null });
}
const nameOf = (ex, id) => id === ex.id ? ex.name : ex.alts.find(a => a.id === id)?.name ?? ex.name;
const allSets = () => store.active.items.flatMap(i => i.sets);

function workout() {
  const day = dayById(store.active.day);
  const firstAbs = day.exercises.findIndex(e => e.abs);
  const cards = day.exercises.map((e, i) => card(e, i));
  return [
    h('header', { class: 'live', 'data-day': day.id },
      h('div', { class: 'row between' }, h('h1', {}, day.name), h('span', { class: 'clock num', id: 'elapsed', role: 'timer', 'aria-label': 'Workout time' })),
      h('div', { class: 'track' }, h('i', { id: 'bar' }))),
    h('div', { class: 'stack', 'data-day': day.id },
      h('div', { class: 'panel' }, h('h3', {}, 'Warm-up'), h('p', {}, day.warmup)),
      ...cards.slice(0, firstAbs), h('h2', { class: 'abshead' }, 'Abs finisher'), ...cards.slice(firstAbs)),
    h('div', { class: 'actions stack', 'data-day': day.id },
      h('button', { class: 'btn main wide', onclick: finish }, 'Finish workout'),
      h('button', { class: 'link', onclick: discard }, 'Discard this workout')),
  ];
}
function hintText(ex, id) {
  const last = L.lastEntry(store.sessions, id), s = hintFor(ex, id);
  const goal = {
    new: ex.inc ? 'First time: pick a weight you could lift for 2 more reps than the target.' : 'First time: find a level you can hold with good form.',
    up: s.w && `Every set hit the top. Go up to ${weight(s.w)}.`,
    harder: ex.inc ? 'Top of the range on every set. Add a little weight today.' : 'Top of the range on every set. Slow it down or try a harder version.',
    down: s.w && `Last time was too heavy. Drop to ${weight(s.w)} and rebuild.`,
    reps: `Aim for ${s.reps}${ex.unit === 'sec' ? ' seconds' : ' reps'} or more on every set.`,
  }[s.kind];
  return h('div', { class: 'hint' }, last && h('div', { class: 'muted' }, `Last (${date(last.start, { month: 'short', day: 'numeric' })}): ${setsText(last.sets, ex.unit)}`), h('div', {}, goal));
}
function card(ex, i) {
  const item = store.active.items[i], name = nameOf(ex, item.id), s = hintFor(ex, item.id);
  const el = h('section', { class: `ex${item.sets.every(x => x.done) ? ' done' : ''}`, id: `ex-${i}` });
  const refresh = () => { const next = card(ex, i); el.replaceWith(next); return next; };
  const unitWord = ex.unit === 'sec' ? 'Seconds' : 'Reps';
  const rows = item.sets.map((set, n) => {
    const w = h('input', { type: 'text', inputmode: 'decimal', autocomplete: 'off', 'aria-label': `${name}, set ${n + 1}, weight in ${store.unit}`, placeholder: ex.inc ? store.unit : 'none' });
    const r = h('input', { type: 'text', inputmode: 'numeric', autocomplete: 'off', 'aria-label': `${name}, set ${n + 1}, ${unitWord.toLowerCase()}`, placeholder: s.reps });
    w.value = set.w == null ? '' : L.toUnit(set.w, store.unit);
    r.value = set.r ?? '';
    const read = (input, max) => {
      const v = input.value.trim().replace(',', '.');
      return v !== '' && Number.isFinite(+v) && +v >= 0 && +v <= max ? +v : null;
    };
    w.addEventListener('input', () => {
      set.w = L.fromUnit(read(w, 2000), store.unit);
      // Carry the weight down to sets that haven't been done yet.
      item.sets.slice(n + 1).forEach((later, k) => {
        if (later.done) return;
        later.w = set.w;
        el.querySelectorAll('.set')[n + 1 + k].querySelector('input').value = w.value;
      });
      save();
    });
    r.addEventListener('input', () => { const v = read(r, 9999); set.r = v == null ? null : Math.round(v); save(); });
    for (const f of [w, r]) f.addEventListener('focus', () => f.select());
    // Leaving a field shows what was actually stored, so typos don't linger.
    w.addEventListener('change', () => { w.value = set.w == null ? '' : L.toUnit(set.w, store.unit); });
    r.addEventListener('change', () => { r.value = set.r ?? ''; });
    const mark = h('button', { class: 'tick', 'aria-pressed': String(set.done), 'aria-label': `${name}, set ${n + 1} done`, onclick: () => {
      set.done = !set.done;
      if (set.done) {
        set.r ||= s.reps;
        unlockSound(); keepAwake();
        const more = allSets().some(x => !x.done);
        store.active.rest = more ? { end: Date.now() + ex.rest * 1000, name } : null;
      }
      save();
      refresh().querySelectorAll('.tick')[n].focus({ preventScroll: true });
      tick();
    } }, '✓');
    return h('div', { class: `set${set.done ? ' done' : ''}` }, h('span', {}, String(n + 1)), w, r, mark);
  });
  el.append(h('h3', {}, name), h('p', { class: 'target num' }, `${range(ex)}, rest ${clock(ex.rest)}`));
  if (item.id === ex.id) el.append(h('p', { class: 'muted small' }, ex.cue));
  el.append(hintText(ex, item.id),
    h('div', { class: 'sets num' }, h('div', { class: 'sethead', 'aria-hidden': 'true' }, h('span', {}, 'Set'), h('span', {}, ex.inc ? `Weight (${store.unit})` : `Added (${store.unit})`), h('span', {}, ex.per ? `${unitWord} / ${ex.per}` : unitWord), h('span', {}, 'Done')), rows));
  if (!item.sets.some(x => x.done)) el.append(h('button', { class: 'link', onclick: async () => {
    const id = await ask('Swap exercise', 'Same sets and reps. Each version keeps its own history.',
      [{ id: ex.id, name: ex.name }, ...ex.alts].map(a => ({ label: a.name, value: a.id, cls: a.id === item.id ? 'main' : '' })));
    if (!id || id === item.id) return;
    store.active.items[i] = makeItem(ex, id);
    save(); refresh();
  } }, 'Swap exercise'));
  return el;
}
async function finish() {
  const a = store.active, day = dayById(a.day), left = allSets().filter(s => !s.done).length;
  if (left === allSets().length) return toast('Tick off at least one set first.');
  if (left && !await ask('Finish now?', `${left} ${left === 1 ? 'set isn’t' : 'sets aren’t'} ticked and won’t be saved.`,
    [{ label: 'Finish workout', value: true, cls: 'main' }, { label: 'Keep going', value: false }])) return;
  const session = { start: a.start, end: Date.now(), day: a.day, entries: a.items.map((it, i) => ({
    id: it.id, name: nameOf(day.exercises[i], it.id), unit: day.exercises[i].unit,
    sets: it.sets.filter(s => s.done).map(s => ({ w: s.w || null, r: s.r })) })).filter(e => e.sets.length) };
  store.sessions = L.mergeSessions(store.sessions, [session]);
  store.active = null;
  // If the write fails, keep the workout open so nothing is lost.
  if (!save()) { store.sessions = store.sessions.filter(s => s.start !== a.start); store.active = a; return; }
  navigator.storage?.persist?.();
  letSleep(); go({ tab: 'train', day: null });
  toast(`${day.name} saved. ${session.entries.reduce((n, e) => n + e.sets.length, 0)} sets in ${Math.max(1, Math.round((session.end - session.start) / 60000))} min.`);
}
async function discard() {
  if (!await ask('Discard this workout?', 'The sets you’ve ticked will be lost.',
    [{ label: 'Discard workout', value: true, cls: 'danger' }, { label: 'Keep it', value: false }])) return;
  store.active = null; save(); letSleep(); go({ tab: 'train', day: null });
}

// ---------- Timers, sound, screen ----------
let audio, lock;
function unlockSound() {
  // Browsers only allow sound that was set up during a tap.
  try { audio ??= new AudioContext(); audio.resume(); } catch { /* sound is optional */ }
}
function beep() {
  navigator.vibrate?.([200, 100, 200]);
  if (audio?.state !== 'running') return;
  [0, .22].forEach(t => {
    const o = audio.createOscillator(), g = audio.createGain();
    o.frequency.value = 880; g.gain.value = .25;
    o.connect(g).connect(audio.destination);
    o.start(audio.currentTime + t); o.stop(audio.currentTime + t + .14);
  });
}
async function keepAwake() {
  try { if (!lock || lock.released) lock = await navigator.wakeLock.request('screen'); } catch { /* unsupported or low battery */ }
}
function letSleep() { lock?.release?.().catch(() => {}); lock = null; }

const restBox = $('#rest');
const restTime = h('b', { class: 'num', role: 'timer' }), restName = h('small');
restBox.append(h('div', { class: 'in' }, h('div', { class: 'time' }, restTime, restName),
  h('button', { class: 'btn', onclick: () => { store.active.rest.end += 15000; save(); tick(); } }, '+15 sec'),
  h('button', { class: 'btn', onclick: () => { store.active.rest = null; save(); tick(); } }, 'Skip')));
function tick() {
  const a = store.active;
  if (a?.rest && Date.now() >= a.rest.end) {
    // Skip the alert if the phone was asleep long past the end of the rest.
    if (Date.now() - a.rest.end < 5000) { beep(); toast('Rest over. Next set.'); }
    a.rest = null; save();
  }
  restBox.hidden = !a?.rest;
  document.body.classList.toggle('resting', !!a?.rest);
  if (a?.rest) { restTime.textContent = clock(Math.ceil((a.rest.end - Date.now()) / 1000)); restName.textContent = `Rest after ${a.rest.name}`; }
  const e = $('#elapsed');
  if (e && a) {
    e.textContent = clock((Date.now() - a.start) / 1000);
    const s = allSets();
    $('#bar').style.width = `${100 * s.filter(x => x.done).length / s.length}%`;
  }
}
setInterval(tick, 500);
document.addEventListener('visibilitychange', () => { if (!document.hidden) { tick(); if (store.active) keepAwake(); } });

// ---------- Progress ----------
let picked = null;
function progress() {
  const seen = new Map();
  for (const s of store.sessions) for (const e of s.entries) seen.set(e.id, e);
  if (!seen.size) return [h('h1', {}, 'Progress'), h('p', { class: 'muted section' }, 'Finish a workout and each lift gets its own chart here.')];
  if (!seen.has(picked)) picked = seen.keys().next().value;
  const { loaded, points } = L.series(store.sessions, picked), sec = seen.get(picked).unit === 'sec';
  const fmt = v => loaded ? weight(v) : `${v} ${sec ? 'sec' : 'reps'}`;
  const best = Math.max(...points.map(p => p.v)), diff = points.at(-1).v - points[0].v;
  return [
    h('h1', {}, 'Progress'),
    h('div', { class: 'section stack' },
      h('select', { 'aria-label': 'Exercise', onchange: e => { picked = e.target.value; render(); $('select').focus(); } },
        [...seen.values()].map(e => h('option', { value: e.id, selected: e.id === picked }, e.name))),
      h('div', { class: 'panel' },
        h('p', { class: 'muted small' }, loaded ? 'Heaviest set' : sec ? 'Longest set' : 'Most reps in a set'),
        h('p', { class: 'big num' }, fmt(best)),
        h('p', { class: 'muted small' }, points.length < 2 ? 'Log it again to see a trend.' : diff ? `${diff > 0 ? 'Up' : 'Down'} ${fmt(Math.abs(diff))} since ${date(points[0].t, { month: 'short', day: 'numeric' })}` : 'Same as your first session'),
        points.length > 1 && chart(points, fmt),
        h('table', {}, h('thead', {}, h('tr', {}, h('th', {}, 'Date'), h('th', {}, 'Sets'))),
          h('tbody', { class: 'num' }, [...points].reverse().map(p => h('tr', {}, h('td', {}, date(p.t, { month: 'short', day: 'numeric' })), h('td', {}, setsText(p.sets, sec ? 'sec' : 'reps')))))))),
  ];
}
function chart(points, fmt) {
  const W = 340, H = 170, l = 8, r = 12, t = 26, b = 24;
  const vs = points.map(p => p.v);
  let lo = Math.min(...vs), hi = Math.max(...vs);
  if (lo === hi) { lo = lo * .9; hi = hi * 1.1 || 1; }
  const t0 = points[0].t, t1 = points.at(-1).t;
  const X = p => l + 6 + (W - l - r - 6) * (p.t - t0) / (t1 - t0 || 1), Y = v => t + (H - t - b - 8) * (1 - (v - lo) / (hi - lo));
  const short = x => date(x, { month: 'short', day: 'numeric' });
  const label = svg('text', { x: l, y: 14 });
  const dots = points.map(p => svg('circle', { cx: X(p), cy: Y(p.v), r: points.length > 25 ? 3 : 5 }));
  const show = i => {
    label.textContent = `${short(points[i].t)}: ${fmt(points[i].v)}`;
    dots.forEach((d, k) => d.setAttribute('r', k === i ? 7 : points.length > 25 ? 3 : 5));
  };
  const end = svg('text', { x: W - r, y: H - 5, 'text-anchor': 'end' }), begin = svg('text', { x: l, y: H - 5 });
  begin.textContent = short(t0); end.textContent = short(t1);
  const el = svg('svg', { class: 'chart', viewBox: `0 0 ${W} ${H}`, role: 'img', 'aria-label': `From ${fmt(vs[0])} to ${fmt(vs.at(-1))} over ${points.length} sessions. Values are in the table below.` },
    svg('line', { class: 'grid', x1: l, x2: W - r, y1: H - b, y2: H - b }),
    svg('path', { class: 'line', d: 'M' + points.map(p => `${X(p)},${Y(p.v)}`).join('L') }), ...dots, label, begin, end);
  const near = e => {
    const box = el.getBoundingClientRect(), x = (e.clientX - box.left) * W / box.width;
    show(points.reduce((m, p, i) => Math.abs(X(p) - x) < Math.abs(X(points[m]) - x) ? i : m, 0));
  };
  el.addEventListener('pointermove', near); el.addEventListener('pointerdown', near);
  show(points.length - 1);
  return el;
}

// ---------- History and settings ----------
function history() {
  const list = [...store.sessions].reverse();
  return [
    h('h1', {}, 'History'),
    h('section', { class: 'section' }, list.length ? list.map(s => h('details', { 'data-day': s.day },
      h('summary', {}, h('span', { class: 'disc', 'aria-hidden': 'true' }, String(s.day)),
        h('span', {}, h('strong', {}, dayById(s.day).name), h('br'), h('span', { class: 'muted small' }, `${date(s.start)}, ${Math.max(1, Math.round((s.end - s.start) / 60000))} min`))),
      h('div', { class: 'log' }, h('ul', { class: 'num' }, s.entries.map(e => h('li', {}, h('strong', {}, e.name), h('br'), setsText(e.sets, e.unit)))),
        h('button', { class: 'link', onclick: () => remove(s) }, 'Delete workout'))))
      : h('p', { class: 'muted' }, 'Finished workouts show up here.')),
    h('section', { class: 'section stack' }, h('h2', {}, 'Settings'),
      h('div', { class: 'row between' }, h('span', {}, 'Weight unit'), h('div', { class: 'seg' }, ['lb', 'kg'].map(u =>
        h('button', { 'aria-pressed': String(store.unit === u), onclick: () => { store.unit = u; save(); render(); } }, u)))),
      h('p', { class: 'muted small' }, 'Your log is stored only on this device. Save a backup now and then so you can restore it if you change phones or clear your browser.'),
      h('div', { class: 'row' }, h('button', { class: 'btn', onclick: backup }, 'Save backup'),
        h('button', { class: 'btn', onclick: () => $('#file').click() }, 'Restore backup'),
        h('input', { type: 'file', id: 'file', accept: '.json,application/json', hidden: true, onchange: restore }))),
  ];
}
async function remove(s) {
  if (!await ask('Delete this workout?', `${dayById(s.day).name}, ${date(s.start)}. This can’t be undone.`,
    [{ label: 'Delete workout', value: true, cls: 'danger' }, { label: 'Keep it', value: false }])) return;
  store.sessions = store.sessions.filter(x => x !== s);
  save(); render();
}
async function backup() {
  if (!store.sessions.length) return toast('Nothing to back up yet.');
  const file = new File([JSON.stringify({ app: 'four-plates', saved: new Date().toISOString(), sessions: store.sessions })],
    `workouts-${new Date().toLocaleDateString('en-CA')}.json`, { type: 'application/json' });
  if (matchMedia('(pointer: coarse)').matches && navigator.canShare?.({ files: [file] })) {
    try { await navigator.share({ files: [file] }); return; } catch (e) { if (e.name === 'AbortError') return; }
  }
  const url = URL.createObjectURL(file), a = h('a', { href: url, download: file.name });
  document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10000);
}
async function restore(e) {
  const file = e.target.files[0];
  e.target.value = '';
  if (!file) return;
  try {
    const before = store.sessions.length;
    store.sessions = L.mergeSessions(store.sessions, L.parseBackup(await file.text()));
    if (!save()) return;
    render();
    const n = store.sessions.length - before;
    toast(n ? `Restored ${n} workout${n === 1 ? '' : 's'}.` : 'Everything in that backup is already here.');
  } catch (err) { toast(err.message); }
}

render();
if (store.active) keepAwake();
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
