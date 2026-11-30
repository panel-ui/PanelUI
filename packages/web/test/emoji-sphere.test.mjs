import assert from 'node:assert/strict';
import test from 'node:test';
import {
  ROWS,
  ROW_ORDER,
  arcPath,
  cellOf,
  columnsFor,
  follow,
  indexAt,
  nearestColumn,
  parseLine,
  placeOf,
  search,
  withTone,
  wrap,
} from '../src/components/emoji-picker/sphere.ts';
import { EMOJI_DATA } from '../src/components/emoji-picker/emojis.ts';

test('a list starts at the equator and every place in it has one cell', () => {
  assert.equal(ROW_ORDER[0], (ROWS - 1) / 2);
  assert.deepEqual([...ROW_ORDER].sort((a, b) => a - b), [...Array(ROWS).keys()]);
  for (let index = 0; index < 200; index += 1) {
    const { column, row } = cellOf(index);
    assert.equal(indexAt(column, row, 200), index);
  }
  assert.equal(indexAt(0, cellOf(5).row, 5), -1);
});

test('turning past the end comes round to the start', () => {
  const columns = columnsFor(100);
  assert.equal(wrap(columns, columns), 0);
  assert.equal(wrap(-1, columns), columns - 1);
  assert.equal(indexAt(columns, 4, 100), 0);
  assert.equal(nearestColumn(1, columns, columns * 3 + 2), columns * 3 + 1);
});

test('the cell turned to faces the reader, and a tip moves it up', () => {
  assert.deepEqual(placeOf(3, 4, 3, 0), { x: 0, y: 0, z: 1 });
  assert.ok(placeOf(3, 4, 3, 0.2).y < 0);
  const p = placeOf(5, 7, 3, 0.3);
  assert.ok(Math.abs(Math.hypot(p.x, p.y, p.z) - 1) < 1e-9);
});

test('the spring arrives without going past', () => {
  let state = { value: 0, velocity: 0 };
  let most = 0;
  for (let i = 0; i < 120; i += 1) {
    state = follow(state.value, state.velocity, 10, 120, 1 / 60);
    most = Math.max(most, state.value);
  }
  assert.ok(Math.abs(state.value - 10) < 0.01);
  assert.ok(most < 10.05);
});

test('skin tones go after the first person', () => {
  assert.equal(withTone(parseLine('*👋|waving hand'), 5), '👋🏿');
  assert.equal(withTone(parseLine('*🖐️|hand'), 1), '🖐🏻');
  assert.equal(withTone(parseLine('*🧑‍🍼|person feeding baby'), 3), '🧑🏽‍🍼');
  assert.equal(withTone(parseLine('😀|grinning face'), 3), '😀');
});

test('searching matches word starts, names before keywords', () => {
  const entries = ['🍪|cookie|chocolate', '👩‍🍳|cook|chef', '🐓|rooster|cooked'].map(parseLine);
  assert.deepEqual(search(entries, 'cook'), [0, 1, 2]);
  assert.deepEqual(search(entries, 'chef'), [1]);
  assert.deepEqual(search(entries, ''), []);
});

test('every line of the data has an emoji and a name, once each', () => {
  const seen = new Set();
  for (const [, , , lines] of EMOJI_DATA) {
    for (const line of lines.split('\n')) {
      const entry = parseLine(line);
      assert.ok(entry.emoji && entry.name, line);
      assert.ok(!seen.has(entry.emoji), entry.emoji);
      seen.add(entry.emoji);
    }
  }
  assert.ok(seen.size > 1500);
});

test('an arc starts and ends on its circle', () => {
  assert.equal(arcPath(100, 50, 0, 90), 'M150 100A50 50 0 0 1 100 150');
  assert.equal(arcPath(100, 50, 90, 0, true), 'M100 150A50 50 0 0 0 150 100');
});
