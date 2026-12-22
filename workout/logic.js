// Pure rules, no DOM. Weights are always stored in lb and converted for display.
import { DAYS } from './plan.js';

const KG = 0.45359237;
const WARMUP_SEC = 360, SETUP_SEC = 60;

export const toUnit = (lb, unit) => lb == null ? null : Math.round((unit === 'kg' ? lb * KG : lb) * 10) / 10;
export const fromUnit = (n, unit) => n == null ? null : unit === 'kg' ? n / KG : n;

export const sessionMinutes = day => Math.round((WARMUP_SEC + day.exercises.reduce(
  (t, e) => t + SETUP_SEC + e.sets * (e.work + e.rest), 0)) / 60);

// Weeks run Monday to Sunday in local time.
export function weekStart(t) {
  const d = new Date(t);
  d.setHours(0, 0, 0, 0);
  d.setDate(d.getDate() - (d.getDay() + 6) % 7);
  return d.getTime();
}

export function daysDoneThisWeek(sessions, now) {
  const start = weekStart(now);
  return new Set(sessions.filter(s => weekStart(s.start) === start).map(s => s.day));
}

// First day of the split not done this week; null once all four are done.
export function nextDay(sessions, now) {
  const done = daysDoneThisWeek(sessions, now);
  return DAYS.find(d => !done.has(d.id))?.id ?? null;
}

// Most recent logged entry for an exercise, with its date.
export function lastEntry(sessions, id) {
  let best = null;
  for (const s of sessions) {
    const entry = s.entries.find(e => e.id === id);
    if (entry && (!best || s.start > best.start)) best = { start: s.start, sets: entry.sets };
  }
  return best;
}

export const topWeight = sets => Math.max(...sets.map(s => s.w ?? 0));

// Double progression: earn every set at the top of the range, then add weight.
export function suggest(ex, last, unit = 'lb') {
  if (!last) return { kind: 'new', w: null, reps: ex.lo };
  const w = topWeight(last.sets);
  const work = last.sets.filter(s => (s.w ?? 0) === w);
  const reps = Math.min(...work.map(s => s.r));
  const full = last.sets.length >= ex.sets && work.length === last.sets.length;
  const step = unit === 'kg' ? fromUnit(ex.inc / 2, 'kg') : ex.inc;
  if (full && reps >= ex.hi) {
    if (step && w) return { kind: 'up', w: w + step, reps: ex.lo };
    return { kind: 'harder', w: w || null, reps: ex.hi };
  }
  if (w && work.every(s => s.r < ex.lo)) {
    // Too heavy: drop about 10%, rounded to a loadable step.
    const plate = unit === 'kg' ? fromUnit(2.5, 'kg') : 5;
    const lower = Math.min(Math.round(w * 0.9 / plate) * plate, w - plate);
    if (lower > 0) return { kind: 'down', w: lower, reps: ex.lo };
  }
  return { kind: 'reps', w: w || null, reps: Math.max(ex.lo, Math.min(ex.hi, reps + 1)) };
}

// One point per session: heaviest weight, or best reps/seconds if never loaded.
export function series(sessions, id) {
  const rows = sessions.filter(s => s.entries.some(e => e.id === id))
    .sort((a, b) => a.start - b.start)
    .map(s => ({ t: s.start, sets: s.entries.find(e => e.id === id).sets }));
  const loaded = rows.some(r => topWeight(r.sets) > 0);
  return { loaded, points: rows.map(r => ({ ...r, v: loaded ? topWeight(r.sets) : Math.max(...r.sets.map(s => s.r)) })) };
}

const num = (n, max) => typeof n === 'number' && Number.isFinite(n) && n >= 0 && n <= max;

// Returns clean sessions from a backup file, or throws with a readable reason.
export function parseBackup(text) {
  let data;
  try { data = JSON.parse(text); } catch { throw new Error('That file isn’t a workout backup.'); }
  if (data?.app !== 'four-plates' || !Array.isArray(data.sessions)) throw new Error('That file isn’t a workout backup.');
  return data.sessions.map(s => {
    const ok = s && num(s.start, 8e15) && s.start > 0 && num(s.end, 8e15) && DAYS.some(d => d.id === s.day) &&
      Array.isArray(s.entries) && s.entries.length && s.entries.every(e => e && typeof e.id === 'string' && typeof e.name === 'string' &&
        Array.isArray(e.sets) && e.sets.length && e.sets.every(x => x && num(x.r, 10000) && (x.w === null || num(x.w, 5000))));
    if (!ok) throw new Error('This backup is damaged, so nothing was restored.');
    return { start: s.start, end: s.end, day: s.day, entries: s.entries.map(e => ({
      id: e.id, name: e.name, unit: e.unit === 'sec' ? 'sec' : 'reps', sets: e.sets.map(x => ({ w: x.w, r: x.r })) })) };
  });
}

// Sessions are identified by start time, so restoring twice adds nothing.
export function mergeSessions(a, b) {
  const seen = new Map([...b, ...a].map(s => [s.start, s]));
  return [...seen.values()].sort((x, y) => x.start - y.start);
}
