/**
 * Reading a point sets state in the chart, so the chart renders at every new
 * point under the finger. A few hundred circles, and the list with an entry for
 * each that screen readers use, must not render with it: the tooltip then names
 * a point the finger has left. Nor may the gesture be built again under it.
 *
 * The circles and the gesture hang on `plot`: each circle's animated props and
 * the gesture's list of places take it, and a new object starts them again.
 */
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';

const source = await readFile(
  new URL('../src/components/scatter-chart/index.tsx', import.meta.url),
  'utf8'
);

/** The dependency list closing the hook call that starts at `opener`. */
function dependencies(opener) {
  const start = source.indexOf(opener);
  assert.notEqual(start, -1, `${opener} is present`);
  const list = source.slice(start).match(/\n\s*(?:\},? )?\[([^\]]*)\]\s*\);/);
  assert.ok(list, `${opener} has dependencies`);
  return list[1].split(',').map((name) => name.trim()).filter(Boolean);
}

test('ScatterChart keeps one plot object while its numbers stay the same', () => {
  assert.deepEqual(dependencies('const plot = useMemo<Plot>('), [
    'pad.left',
    'pad.top',
    'width',
    'height',
  ]);
  assert.ok(dependencies('const context = useMemo<ScatterChartContextValue>(').includes('plot'));
});

test('a circle renders for its own props, not for the point being read', () => {
  const dot = source.slice(source.indexOf('const Dot = memo(function Dot({'));
  const body = dot.slice(0, dot.indexOf('\n});\n'));
  assert.match(body, /activeId\.value === id/);
  assert.doesNotMatch(body, /activePoint|useChart\(/);
});

test('the gesture is not built again for the point being read', () => {
  const hit = dependencies('const hit = useMemo(() => {');
  const pan = dependencies('const pan = useMemo(() => {');
  assert.ok(hit.includes('plot'));
  for (const list of [hit, pan]) assert.ok(!list.includes('activePoint'));
});

test('the list for screen readers is not rendered again for the point being read', () => {
  const list = dependencies('const spokenData = useMemo(');
  assert.ok(list.includes('data'));
  for (const name of ['plot', 'activePoint']) assert.ok(!list.includes(name));
  assert.match(source, /<View \{\.\.\.props\}[^>]*>\s*\{header\}\s*\{spokenData\}/);
});
