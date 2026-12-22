// Run with: node --test workout/logic.test.js
import test from 'node:test';
import assert from 'node:assert/strict';
import { DAYS } from './plan.js';
import * as L from './logic.js';

const squat = DAYS[0].exercises[0], plank = DAYS[0].exercises.at(-1);
const sets = (w, ...r) => ({ sets: r.map(r => ({ w, r })) });
const at = (y, m, d) => new Date(y, m - 1, d, 18).getTime();
const session = (day, start, entries = []) => ({ day, start, end: start + 3.6e6, entries });

test('every day takes about an hour and ends with abs', () => {
  for (const d of DAYS) {
    const m = L.sessionMinutes(d);
    assert.ok(m >= 55 && m <= 65, `${d.name}: ${m} min`);
    assert.ok(d.exercises.at(-1).abs, d.name);
    const first = d.exercises.findIndex(e => e.abs);
    assert.ok(d.exercises.slice(first).every(e => e.abs), 'abs come last');
  }
});
test('exercise ids are unique, alternatives included', () => {
  const ids = DAYS.flatMap(d => d.exercises.flatMap(e => [e.id, ...e.alts.map(a => a.id)]));
  assert.equal(new Set(ids).size, ids.length);
});
test('week runs Monday to Sunday and restarts', () => {
  const s = [session(1, at(2027, 1, 11)), session(2, at(2027, 1, 12))];
  assert.equal(L.nextDay(s, at(2027, 1, 17)), 3);
  assert.equal(L.nextDay(s, at(2027, 1, 18)), 1);
  assert.equal(L.nextDay([1, 2, 3, 4].map(d => session(d, at(2027, 1, 10 + d))), at(2027, 1, 15)), null);
});
test('progression', () => {
  assert.equal(L.suggest(squat, null).kind, 'new');
  assert.deepEqual(L.suggest(squat, sets(135, 6, 6, 6, 6)), { kind: 'up', w: 145, reps: 4 });
  assert.deepEqual(L.suggest(squat, sets(135, 6, 6, 5, 5)), { kind: 'reps', w: 135, reps: 6 });
  assert.equal(L.suggest(squat, sets(135, 6, 6)).kind, 'reps', 'unfinished sets do not earn weight');
  assert.deepEqual(L.suggest(squat, sets(200, 3, 3, 2, 2)), { kind: 'down', w: 180, reps: 4 });
  assert.equal(L.suggest(plank, sets(null, 60, 60, 60)).kind, 'harder');
  const kg = L.suggest(squat, sets(L.fromUnit(60, 'kg'), 6, 6, 6, 6), 'kg');
  assert.equal(L.toUnit(kg.w, 'kg'), 65);
});
test('light weights never drop to zero or go up', () => {
  const lat = DAYS[2].exercises.find(e => e.id === 'lateral-raise');
  assert.equal(L.suggest(lat, sets(5, 8, 8, 8)).w, 5);
  assert.equal(L.suggest(lat, sets(10, 8, 8, 8)).w, 5);
});
test('kg survives storage in lb', () => {
  for (const n of [2.5, 20, 62.5, 100]) assert.equal(L.toUnit(L.fromUnit(n, 'kg'), 'kg'), n);
});
test('series uses weight if loaded, reps otherwise', () => {
  const s = [session(1, 2, [{ id: 'x', sets: [{ w: null, r: 9 }] }]), session(1, 1, [{ id: 'x', sets: [{ w: null, r: 7 }] }])];
  assert.deepEqual(L.series(s, 'x').points.map(p => p.v), [7, 9]);
});
test('backups round-trip, merge without duplicates, and reject junk', () => {
  const s = [session(1, at(2027, 1, 11), [{ id: 'plank', name: 'Plank', unit: 'sec', sets: [{ w: null, r: 40 }] }])];
  const back = L.parseBackup(JSON.stringify({ app: 'four-plates', sessions: s }));
  assert.deepEqual(back, s);
  assert.equal(L.mergeSessions(s, back).length, 1);
  for (const bad of ['nope', 'null', '{}', JSON.stringify({ app: 'four-plates', sessions: [{ start: 1 }] })])
    assert.throws(() => L.parseBackup(bad), /backup/);
});
