import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';

const read = (path) => readFile(new URL(path, import.meta.url), 'utf8');

/** `nearestSpoke` as written, run on its own: the file it lives in imports React Native. */
async function nearestSpoke() {
  const source = await read('../src/utils/chart.ts');
  const start = source.indexOf('export function nearestSpoke(');
  const text = source.slice(start, source.indexOf('\n}\n', start) + 2);
  assert.match(text, /'worklet';/);
  const body = text.slice(text.indexOf('{') + 1, text.lastIndexOf('}'));
  return new Function('dx', 'dy', 'count', body);
}

test('the spokes run clockwise from twelve, and the nearest by angle is read', async () => {
  const at = await nearestSpoke();
  assert.equal(at(0, -10, 4), 0);
  assert.equal(at(10, 0, 4), 1);
  assert.equal(at(0, 10, 4), 2);
  assert.equal(at(-10, 0, 4), 3);
  // Either side of a spoke, and across twelve o'clock from the last one.
  assert.equal(at(1, -10, 5), 0);
  assert.equal(at(-1, -10, 5), 0);
  assert.equal(at(-9, -4, 5), 4);
  // However far out, so a label reads its axis.
  assert.equal(at(5000, 1, 4), 1);
});

test('fewer than three spokes is not a chart to read', async () => {
  const at = await nearestSpoke();
  assert.equal(at(0, -10, 2), -1);
  assert.equal(at(0, -10, 0), -1);
});

test('RadarChart reports a change of axis once, and lets go of a row that has gone', async () => {
  const source = await read('../src/components/radar-chart/index.tsx');
  assert.match(source, /const activeIndex = !loading && data\.length >= 3 && reading < data\.length \? reading : -1;/);
  assert.match(source, /if \(reported\.current === activeIndex\) return;/);
  assert.match(source, /onActiveIndexChange\?\.\(activeIndex, data\[activeIndex\] \?\? null\)/);
  assert.match(source, /Tooltip: RadarChartTooltip,/);
  assert.match(source, /\(RadarChartTooltip as \{ layer\?: Layer \}\)\.layer = 'overlay';/);
});
