import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

const source = (name) => readFileSync(new URL(`../src/components/${name}-chart/index.tsx`, import.meta.url), 'utf8');

for (const name of ['line', 'area', 'bar']) {
  test(`${name}-chart only reads empty rows when asked to`, () => {
    const chart = source(name);
    assert.match(chart, /readGaps\?: boolean;/);
    assert.match(chart, /readGaps = false,/);
    // The marks that make an empty row readable are drawn with the option, and never without it.
    assert.match(chart, /tooltip\.readGaps \? \[gaps\] : \[\]/);
    assert.equal(chart.match(/\[gaps\]/g).length, 1);
    // Turning it on has to redraw the chart, so it is part of the slot and of its dependencies.
    assert.match(chart, /setSlot\('tooltip', \{[^}]*readGaps/);
    assert.match(chart, /\}, \[[^\]]*readGaps[^\]]*latest, setSlot\]\);/);
  });

  test(`${name}-chart draws nothing where a row is empty`, () => {
    const at = source(name).indexOf(`'${name}-chart-gaps'`);
    assert.ok(at > 0);
    const mark = source(name).slice(at, at + 200);
    assert.match(mark, /r: 0,/);
    assert.match(mark, /fill: 'transparent'/);
  });
}

test('a readout built from the points leaves the empty one out', () => {
  assert.match(source('area'), /points\.filter\(\(\{ datum: row \}\) => row\.series\)/);
  assert.match(source('bar'), /orderReadout\(points\.filter\(\(\{ datum: row \}\) => row\.series\), sort, keys\)/);
});
