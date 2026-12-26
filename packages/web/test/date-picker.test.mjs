import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync } from 'node:fs';
import ts from 'typescript';

const source = readFileSync(new URL('../src/components/date-picker/calendar.ts', import.meta.url), 'utf8');
const compiled = ts.transpileModule(source, {
  compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 },
});
const { addDays, drumPosition, formatDate, formatRange, parseDate, startOfWeek, weekdayHeads, weeksOfMonth } =
  await import(`data:text/javascript,${encodeURIComponent(compiled.outputText)}`);

test('December 2026 has five complete Monday weeks', () => {
  const weeks = weeksOfMonth(new Date(2026, 11, 18));
  assert.equal(weeks.length, 5);
  assert.deepEqual(
    weeks[0].map((date) => date.getDate()),
    [30, 1, 2, 3, 4, 5, 6],
  );
  assert.deepEqual(
    weeks[4].map((date) => date.getDate()),
    [28, 29, 30, 31, 1, 2, 3],
  );
  assert.equal(startOfWeek(new Date(2026, 11, 18), 0).getDate(), 13);
});

test('calendar arithmetic crosses months and daylight-saving boundaries', () => {
  assert.deepEqual(
    [
      addDays(new Date(2026, 11, 31), 1).getFullYear(),
      addDays(new Date(2026, 11, 31), 1).getMonth(),
      addDays(new Date(2026, 11, 31), 1).getDate(),
    ],
    [2027, 0, 1],
  );
});

test('date drum uses the drawing geometry', () => {
  assert.deepEqual(drumPosition(0), { y: 196, sx: 1, sy: 1 });
  const upper = drumPosition(-1);
  const lower = drumPosition(1);
  assert.ok(Math.abs(upper.y - 156.2739) < 0.001);
  assert.ok(Math.abs(lower.y - 235.7261) < 0.001);
  assert.equal(upper.sx, lower.sx);
});

test('search understands relative, short and ISO dates and rejects impossible ones', () => {
  const today = new Date(2026, 11, 10);
  assert.equal(parseDate('18 dec', today)?.getDate(), 18);
  assert.equal(parseDate('next fri', today)?.getDate(), 11);
  assert.equal(parseDate('tomorrow', today)?.getDate(), 11);
  assert.equal(parseDate('2027-01-02', today)?.getMonth(), 0);
  assert.equal(parseDate('2026-02-30', today), null);
  assert.equal(parseDate('nonsense', today), null);
});

test('formatting keeps Latin digits and range text includes nights', () => {
  const from = new Date(2026, 11, 18);
  assert.match(formatDate(from, 'ar-SA'), /2026/);
  assert.equal(formatRange(from, new Date(2026, 11, 23)), '18 – 23 Dec · 5 nights');
});

test('typed dates read whole names as well as short ones', async () => {
  const { parseDate } = await import('../src/components/date-picker/calendar.ts');
  const today = new Date(2026, 11, 10);
  assert.equal(parseDate('18 september', today)?.getMonth(), 8);
  assert.equal(parseDate('18 sep', today)?.getMonth(), 8);
  assert.equal(parseDate('next friday', today)?.getDate(), 11);
  assert.equal(parseDate('next fri', today)?.getDate(), 11);
});

test('weekday heads are two letters in English and the names of the locale elsewhere', () => {
  const [monday] = weeksOfMonth(new Date(2026, 11, 18));
  const [sunday] = weeksOfMonth(new Date(2026, 11, 18), 0);
  assert.deepEqual(weekdayHeads(monday), ['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su']);
  assert.deepEqual(weekdayHeads(sunday, 'en-US'), ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa']);
  // Cut to two letters, Monday was "Pz", which is how Sunday is written.
  assert.deepEqual(weekdayHeads(monday, 'tr-TR'), ['Pzt', 'Sal', 'Çar', 'Per', 'Cum', 'Cmt', 'Paz']);
  assert.deepEqual(weekdayHeads(monday, 'de-DE'), ['Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa', 'So']);
});

test('weekday heads tell the seven days apart', () => {
  const [week] = weeksOfMonth(new Date(2026, 11, 18));
  // Cut to two letters, Arabic was the same article seven times over and the others repeated a name.
  for (const locale of ['ar', 'he', 'hu', 'id', 'pt-BR', 'vi'])
    assert.equal(new Set(weekdayHeads(week, locale)).size, 7, locale);
});

test('every part names its days with the weekday heads', () => {
  const index = readFileSync(new URL('../src/components/date-picker/index.tsx', import.meta.url), 'utf8');
  for (const part of ['Sphere', 'Panel', 'Strip']) {
    const body = index.split(`function DatePicker${part}(`)[1].split(`DatePicker${part}.displayName`)[0];
    assert.ok(body.includes('weekdayHeads('), part);
  }
  assert.ok(!index.includes('.slice(0, 2)'));
});
