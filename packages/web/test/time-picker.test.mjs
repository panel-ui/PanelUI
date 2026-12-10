import assert from 'node:assert/strict';
import test from 'node:test';
import { readFile } from 'node:fs/promises';
import ts from 'typescript';
const source = await readFile(new URL('../src/components/time-picker/clock.ts', import.meta.url), 'utf8');
const javascript = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.ESNext } }).outputText;
const {
  displayTime,
  fromMinutes,
  minutesUntil,
  parseTime,
  partOfDay,
  relativeTime,
  stepTime,
  to12Hour,
  to24Hour,
  toMinutes,
  wrap,
} = await import(`data:text/javascript,${encodeURIComponent(javascript)}`);

test('strict 24-hour values and wrap-around', () => {
  assert.equal(toMinutes('09:40'), 580);
  assert.equal(toMinutes('24:00'), null);
  assert.equal(toMinutes('9:40'), null);
  assert.equal(fromMinutes(-1), '23:59');
  assert.equal(fromMinutes(1440), '00:00');
  assert.equal(wrap(-1, 12), 11);
});

test('hour and minute drums move one row', () => {
  assert.equal(stepTime('23:40', 'hour', 1), '00:40');
  assert.equal(stepTime('09:55', 'minute', 1, 5), '09:00');
  assert.equal(stepTime('09:00', 'minute', -1, 5), '09:55');
  assert.equal(stepTime('09:40', 'minute', 1, 10), '09:50');
});

test('12-hour conversion and typed times', () => {
  assert.deepEqual(to12Hour(0), { hour: 12, period: 'AM' });
  assert.deepEqual(to12Hour(18), { hour: 6, period: 'PM' });
  assert.equal(to24Hour(12, 'AM'), 0);
  assert.equal(to24Hour(12, 'PM'), 12);
  assert.equal(parseTime('9:40'), '09:40');
  assert.equal(parseTime('18:30'), '18:30');
  assert.equal(parseTime('9.40pm'), '21:40');
  assert.equal(parseTime('25:30'), null);
  assert.equal(displayTime('09:40', 12), '9:40 AM');
  assert.equal(displayTime('18:30', 24), '18:30');
});

test('part of day and relative time use the supplied clock', () => {
  assert.equal(partOfDay(9), 'morning');
  assert.equal(partOfDay(14), 'afternoon');
  assert.equal(partOfDay(19), 'evening');
  assert.equal(partOfDay(22), 'night');
  const now = new Date(2026, 11, 17, 17, 20);
  assert.equal(minutesUntil('09:40', now), 980);
  assert.equal(relativeTime('09:40', now), 'in 16 h 20 min');
});
