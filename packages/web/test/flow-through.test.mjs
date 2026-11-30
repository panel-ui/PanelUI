import assert from 'node:assert/strict';
import test from 'node:test';
import { throughPath } from '../src/components/flow/flow-paths.ts';

const numbers = (d) => d.match(/-?\d+(\.\d+)?/g).map(Number);

test('a route enters the pill at its near end and leaves at its far one', () => {
  const d = throughPath({ x: 0, y: 0 }, 'right', { x: 200, y: 40 }, 80, { x: 400, y: 60 }, 'left');
  const values = numbers(d);
  assert.deepEqual(values.slice(0, 2), [0, 0]);
  // The first curve ends at 160,40 and the second run starts at 240,40.
  assert.deepEqual(values.slice(6, 8), [160, 40]);
  assert.deepEqual(values.slice(8, 10), [240, 40]);
  assert.deepEqual(values.slice(-2), [400, 60]);
});

test('it settles on the target\'s line before running in', () => {
  const values = numbers(throughPath({ x: 0, y: 0 }, 'right', { x: 200, y: 40 }, 80, { x: 400, y: 60 }, 'left'));
  assert.deepEqual(values.slice(-4), [284, 60, 400, 60]);
});

test('it goes the other way for a target behind the source', () => {
  const values = numbers(throughPath({ x: 400, y: 0 }, 'left', { x: 200, y: 0 }, 80, { x: 0, y: 0 }, 'right'));
  assert.deepEqual(values.slice(6, 8), [240, 0]);
  assert.deepEqual(values.slice(8, 10), [160, 0]);
});

test('with little room after the pill, the curve takes what there is', () => {
  const values = numbers(throughPath({ x: 0, y: 0 }, 'right', { x: 200, y: 40 }, 80, { x: 260, y: 60 }, 'left'));
  assert.deepEqual(values.slice(-4), [260, 60, 260, 60]);
});
