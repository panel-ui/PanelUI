/**
 * A value label stands on the grid line it names at every text size.
 *
 * The labels used to be spread over a strip one line of default text taller
 * than the plot. A larger text size made each label taller than that, and once
 * they were taller than the strip together they ran out of it downwards: at
 * 200% on Android "100" stood beside the line of 0.
 */
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import { axisLabelAt } from '../src/primitives/chart-accessibility.ts';

test('a label is centred on its line by its own height', () => {
  assert.deepEqual(axisLabelAt(0.25), {
    position: 'absolute',
    top: '25%',
    transform: [{ translateY: '-50%' }],
  });
});

const AXES = [
  ['area-chart', 'AreaChartYAxis'],
  ['bar-chart', 'BarChartYAxis'],
  ['bubble-chart', 'BubbleChartYAxis'],
  ['bump-chart', 'BumpChartYAxis'],
  ['candlestick-chart', 'CandlestickChartYAxis'],
  ['line-chart', 'LineChartYAxis'],
  ['live-line-chart', 'LiveLineChartYAxis'],
  ['mirror-area-chart', 'MirrorAreaChartYAxis'],
  ['plot', 'PlotYAxis'],
  ['scatter-chart', 'ScatterChartYAxis'],
  ['waterfall-chart', 'WaterfallChartYAxis'],
];

for (const [slug, axis] of AXES) {
  test(`${axis} takes no line height for granted`, async () => {
    const source = await readFile(
      new URL(`../src/components/${slug}/index.tsx`, import.meta.url),
      'utf8'
    );
    const body = source.split(`function ${axis}(`)[1].split(`${axis}.displayName`)[0];
    assert.match(body, /axisLabelAt\(|translateY: '-50%'/);
    assert.doesNotMatch(body, /justify-between|space-between|top: plot\.top - AXIS_LABEL_HEIGHT/);
  });
}

/*
 * The same held for the other text these two draw: the turned name of a bubble
 * chart's axis was cut in half, and a waterfall's values lay on their bars.
 */
for (const slug of ['bubble-chart', 'waterfall-chart']) {
  test(`${slug} gives no label a fixed height`, async () => {
    const source = await readFile(
      new URL(`../src/components/${slug}/index.tsx`, import.meta.url),
      'utf8'
    );
    assert.doesNotMatch(source, /(?:AXIS|BUBBLE)_LABEL_HEIGHT/);
  });
}

/*
 * These two axes are as wide as the chart rather than as their gutter, so a
 * label left to the reading direction crosses to the far side in right to left.
 */
for (const [slug, axis] of [
  ['bar-chart', 'BarChartYAxis'],
  ['waterfall-chart', 'WaterfallChartYAxis'],
]) {
  test(`${axis} keeps its labels in the gutter right to left`, async () => {
    const source = await readFile(
      new URL(`../src/components/${slug}/index.tsx`, import.meta.url),
      'utf8'
    );
    const body = source.split(`function ${axis}(`)[1].split(`${axis}.displayName`)[0];
    assert.match(body, /\[axisLabelAt\([^)]*\), \{ left: 0 \}\]/);
  });
}
