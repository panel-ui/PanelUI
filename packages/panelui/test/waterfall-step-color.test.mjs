/**
 * A step's own `color` overrides its role's, as its type and the docs say. The
 * bars are drawn as one path a role, so such a step has to leave its role's
 * path and be drawn by one of its own colour.
 *
 * The chart is mounted from its source, with stand-ins for what it draws with,
 * and the bars are read from the paths it ends up with.
 */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import React from 'react';
import * as jsxRuntime from 'react/jsx-runtime';
import TestRenderer, { act } from 'react-test-renderer';
import ts from 'typescript';

globalThis.IS_REACT_ACT_ENVIRONMENT = true;

/** A module whose every export is an element of that name, apart from its `own`. */
const elements = (own = {}) => new Proxy(own, { get: (_, name) => own[name] ?? name });

/** A gesture that keeps its callbacks by name, for the test to call. */
function pan() {
  const gesture = { on: {} };
  for (const name of ['minDistance', 'activateAfterLongPress', 'onStart', 'onUpdate', 'onFinalize']) {
    gesture[name] = (value) => ((gesture.on[name] = value), gesture);
  }
  return gesture;
}

const modules = {
  react: React,
  'react/jsx-runtime': jsxRuntime,
  'react-native': elements({ StyleSheet: { absoluteFill: {} } }),
  'react-native-svg': elements(),
  'react-native-gesture-handler': elements({ Gesture: { Pan: pan } }),
  'react-native-reanimated': {
    __esModule: true,
    default: { createAnimatedComponent: (component) => component, View: 'Animated.View' },
    runOnJS: (callback) => callback,
    useAnimatedProps: (updater) => updater,
    useAnimatedStyle: (updater) => updater,
    useReducedMotion: () => true,
    useSharedValue: (value) => React.useRef({ value }).current,
  },
  uniwind: { useCSSVariable: (name) => name },
  '../../hooks/use-skeleton-handoff': elements(),
  '../../primitives/chart-accessibility': elements(),
  '../../primitives/text': elements(),
  '../../utils/cn': { cn: () => '' },
};

/** Runs a source file with the modules above. */
function load(path) {
  const { outputText } = ts.transpileModule(readFileSync(new URL(`../src/${path}`, import.meta.url), 'utf8'), {
    fileName: path,
    compilerOptions: { jsx: ts.JsxEmit.ReactJSX, module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
  });
  const exports = {};
  new Function('require', 'exports', outputText)((name) => {
    assert.ok(name in modules, `${path} needs ${name}`);
    return modules[name];
  }, exports);
  return exports;
}

modules['../../primitives/finite-chart'] = load('primitives/finite-chart.ts');
modules['../../utils/chart'] = load('utils/chart.ts');
const { WaterfallChart } = load('components/waterfall-chart/index.tsx');

const SIZE = { width: 320, height: 160 };

async function mount(data) {
  const chart = (rows) =>
    React.createElement(
      WaterfallChart,
      { data: rows },
      React.createElement(WaterfallChart.Bars),
      React.createElement(WaterfallChart.Tooltip)
    );
  let renderer;
  await act(async () => {
    renderer = TestRenderer.create(chart(data));
  });
  const plot = renderer.root.find((node) => node.type === 'View' && node.props.style?.aspectRatio);
  await act(async () => plot.props.onLayout({ nativeEvent: { layout: SIZE } }));

  const paths = () => renderer.root.findAll((node) => node.type === 'Path');
  const gesture = () => renderer.root.findByType('GestureDetector').props.gesture.on;
  return {
    paths,
    /** Every bar on the chart as "label colour", and "dimmed" when it is, in the order of the steps. */
    bars(rows = data) {
      const bars = paths().flatMap(({ props }) => {
        const { d, opacity } = props.animatedProps();
        return [...d.matchAll(/M([\d.]+)/g)].map(([, x]) => {
          // The plot lies 10 in from either side of the chart.
          const index = Math.floor(((x - 10) / (SIZE.width - 20)) * rows.length);
          return { index, text: `${rows[index].label} ${props.fill}${opacity < 1 ? ' dimmed' : ''}` };
        });
      });
      return bars.sort((a, b) => a.index - b.index).map((bar) => bar.text);
    },
    async hold(index) {
      const x = 10 + ((index + 0.5) / data.length) * (SIZE.width - 20);
      await act(async () => gesture().onStart({ x, y: 80 }));
    },
    async release() {
      await act(async () => gesture().onFinalize());
    },
    async update(rows) {
      await act(async () => renderer.update(chart(rows)));
    },
  };
}

const PURPLE = '#7c3aed';
const BLUE = '#0ea5e9';
const PINK = '#db2777';
const run = [
  { label: 'Open', value: 100, total: true },
  { label: 'Marked', value: 40, color: PURPLE },
  { label: 'Sales', value: 10 },
  { label: 'Refunds', value: -20, color: PURPLE },
  { label: 'Costs', value: -30 },
  { label: 'Close', value: 0, total: true, color: BLUE },
];

test('a step is drawn once, in its own colour or else in that of its role', async () => {
  const chart = await mount(run);
  assert.deepEqual(chart.bars(), [
    'Open --color-chart-1',
    `Marked ${PURPLE}`,
    'Sales --color-success',
    `Refunds ${PURPLE}`,
    'Costs --color-destructive',
    `Close ${BLUE}`,
  ]);
});

test('the step being held stays at full ink and the others dim, whatever colour they have', async () => {
  const chart = await mount(run);
  const resting = chart.bars();
  for (const held of run.keys()) {
    await chart.hold(held);
    assert.deepEqual(
      chart.bars(),
      resting.map((bar, index) => (index === held ? bar : `${bar} dimmed`))
    );
  }
  await chart.release();
  assert.deepEqual(chart.bars(), resting);
});

test('the colours follow the data', async () => {
  const chart = await mount(run);
  const rows = run.map(({ color, ...row }) => (row.label === 'Sales' ? { ...row, color: PINK } : row));
  await chart.update(rows);
  assert.deepEqual(chart.bars(rows), [
    'Open --color-chart-1',
    'Marked --color-success',
    `Sales ${PINK}`,
    'Refunds --color-destructive',
    'Costs --color-destructive',
    'Close --color-chart-1',
  ]);
});

test('each colour asked for adds a pair of paths to the six of the roles', async () => {
  assert.equal((await mount(run.map(({ color, ...row }) => row))).paths().length, 6);
  assert.equal((await mount(run)).paths().length, 10);
});
