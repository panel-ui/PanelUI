import assert from 'node:assert/strict';
import test from 'node:test';
import {
  MORPH,
  ORB_STATES,
  STRIDE,
  Swarm,
  arcBetween,
  bodyAt,
  pointsFor,
} from '../src/components/thinking-orbs/orbs.ts';

test('every body stays inside its box, with ink and size that can be drawn', () => {
  for (const state of ORB_STATES) {
    for (const count of [54, 160, 560]) {
      for (const time of [0, 0.4, 1.3, 7.7, 61.2]) {
        const out = bodyAt(new Float32Array(count * STRIDE), state, count, time, 1);
        for (let index = 0; index < count; index += 1) {
          const [x, y, z, ink, size] = out.subarray(index * STRIDE, index * STRIDE + STRIDE);
          assert.ok(Math.hypot(x, y, z) <= 1.25, `${state} ${count} ${time}: ${x} ${y} ${z}`);
          assert.ok(ink >= 0 && ink <= 1.0001, `${state} ink ${ink}`);
          assert.ok(size > 0 && size < 2.5, `${state} size ${size}`);
        }
      }
    }
  }
});

test('a swarm starts a move from where its points are, and ends on the new body', () => {
  const swarm = new Swarm(100, 'thinking', 0);
  swarm.step(2);
  const before = Float32Array.from(swarm.points);
  swarm.set('solving', 2);
  swarm.step(2);
  for (let i = 0; i < before.length; i += 1) assert.ok(Math.abs(before[i] - swarm.points[i]) < 1e-5);
  swarm.step(2 + MORPH);
  const body = bodyAt(new Float32Array(100 * STRIDE), 'solving', 100, MORPH, 0.5);
  for (let i = 0; i < body.length; i += 1) assert.ok(Math.abs(body[i] - swarm.points[i]) < 1e-4);
});

test('a change part way through a move does not jump', () => {
  const swarm = new Swarm(80, 'idle', 0);
  swarm.set('writing', 1);
  swarm.step(1.4);
  const middle = Float32Array.from(swarm.points);
  swarm.set('done', 1.4);
  swarm.step(1.4);
  for (let i = 0; i < middle.length; i += 1) assert.ok(Math.abs(middle[i] - swarm.points[i]) < 1e-5);
});

test('an instant change is there on the next step', () => {
  const swarm = new Swarm(60, 'idle', 0);
  swarm.set('waiting', 5, true);
  swarm.step(5);
  const body = bodyAt(new Float32Array(60 * STRIDE), 'waiting', 60, 0, 0.5);
  assert.deepEqual([...swarm.points], [...body]);
});

test('a bigger orb has more points, within bounds', () => {
  assert.equal(pointsFor(1), 54);
  assert.ok(pointsFor(48) > pointsFor(24));
  assert.equal(pointsFor(4000), 560);
});

test('an arc leaves and arrives at its ends and rises between them', () => {
  assert.deepEqual(arcBetween(0, 0, 10, 0, 4, 0), { x: 0, y: 0 });
  assert.ok(Math.abs(arcBetween(0, 0, 10, 0, 4, 1).y) < 1e-9);
  assert.equal(arcBetween(0, 0, 10, 0, 4, 0.5).y, -4);
});
