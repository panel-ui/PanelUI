/**
 * `minBarLength` is for a step too small to be seen. A step of 0 has no bar at
 * all, and neither has a total that comes to 0: a stub there reads as a change.
 */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import ts from 'typescript';

const read = (path) => readFileSync(new URL(path, import.meta.url), 'utf8');

/** One declaration as written, run on its own: the file it lives in imports React Native. */
function declaration(source, name) {
  const file = ts.createSourceFile('source.tsx', source, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
  let found;
  (function visit(node) {
    if (ts.isFunctionDeclaration(node) && node.name?.text === name) found = node;
    if (ts.isVariableStatement(node) && node.declarationList.declarations[0].name.getText() === name) found = node;
    if (!found) ts.forEachChild(node, visit);
  })(file);
  assert.ok(found, `${name} is present`);
  const text = found.getText().replace(/^export /, '');
  return ts.transpileModule(text, { compilerOptions: { target: ts.ScriptTarget.ES2022 } }).outputText;
}

const chart = read('../src/components/waterfall-chart/index.tsx');
const steps = new Function(
  'finiteChartNumber',
  `${declaration(chart, 'waterfallSteps')}; return waterfallSteps;`
)((value) => (Number.isFinite(value) ? value : undefined));

const drawing = new Function(
  'chart',
  `
  const { steps, plot, horizontal, barGap, barWidth, minBarLength, loading, fadedOpacity,
    domainMin, domainMax, reveal, activeIndex } = chart;
  const total = steps.length;
  const radius = 4;
  ${declaration(read('../src/utils/chart.ts'), 'barPath')}
  ${declaration(chart, 'bandsOf')}
  ${declaration(chart, 'build')}
  return build;
  `
);

const minBarLength = 2;

/** The bars of a kind a finished chart 320 by 160 draws, each with its size. */
function bars(data, kind, props = {}) {
  const build = drawing({
    steps: steps(data),
    plot: { left: 0, top: 0, width: 320, height: 160 },
    horizontal: false,
    barGap: 0.34,
    barWidth: undefined,
    minBarLength,
    loading: false,
    fadedOpacity: 0.3,
    domainMin: { value: 0 },
    domainMax: { value: 100 },
    reveal: { value: 1 },
    activeIndex: { value: -1 },
    ...props,
  });
  // Every corner of a bar is a point of its path, those the curves bend at too.
  return build(kind, false)()
    .d.split('M')
    .slice(1)
    .map((bar) => {
      const points = [...bar.matchAll(/([^LQZ,\s]+),([^LQZ,\s]+)/g)];
      const span = (axis) => {
        const at = points.map((point) => Number(point[axis]));
        return Math.max(...at) - Math.min(...at);
      };
      return { width: span(1), height: span(2) };
    });
}

const evenRun = [
  { label: 'North', value: 40 },
  { label: 'South', value: 0 },
  { label: 'East', value: -15 },
  { label: 'West', value: -25 },
  { label: 'Total', value: 0, total: true },
];

for (const horizontal of [false, true]) {
  const way = horizontal ? 'sideways' : 'upright';

  test(`${way}, a step of 0 and a total of 0 have no bar`, () => {
    assert.equal(bars(evenRun, 'rise', { horizontal }).length, 1);
    assert.equal(bars(evenRun, 'fall', { horizontal }).length, 2);
    assert.equal(bars(evenRun, 'total', { horizontal }).length, 0);
  });

  test(`${way}, a step too small to be seen keeps its shortest bar`, () => {
    const data = [
      { label: 'Open', value: 90, total: true },
      { label: 'Up', value: 0.001 },
      { label: 'Down', value: -0.001 },
    ];
    assert.equal(bars(data, 'total', { horizontal }).length, 1);
    for (const kind of ['rise', 'fall']) {
      const drawn = bars(data, kind, { horizontal });
      assert.equal(drawn.length, 1);
      const length = horizontal ? drawn[0].width : drawn[0].height;
      assert.ok(Math.abs(length - minBarLength) < 1e-9, `the ${kind} is ${length} long`);
    }
  });
}
