import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';

const ROOT = new URL('../../../', import.meta.url);

/** Splits the file into one chunk per `X.displayName = ...` component. */
function componentChunks(source) {
  const chunks = [];
  let start = 0;
  for (const match of source.matchAll(/^[A-Za-z]+\.displayName = .*$/gm)) {
    chunks.push(source.slice(start, match.index));
    start = match.index + match[0].length;
  }
  return chunks;
}

// An early `if (...) { return ...` at the top level of a component body
// (four spaces in, inside a forwardRef callback).
const EARLY_RETURN = /^ {4}if \([^\n]*\) \{\n(?: {6}[^\n]*\n)*? {6}return\b/m;

test('Timeline components call no hook after an early return', async () => {
  const source = await readFile(
    new URL('packages/panelui/src/components/timeline/index.tsx', ROOT),
    'utf8'
  );
  const offenders = [];
  for (const chunk of componentChunks(source.replaceAll('\r\n', '\n'))) {
    const early = chunk.match(EARLY_RETURN);
    if (!early) continue;
    const after = chunk.slice(early.index + early[0].length);
    const hook = after.match(/\buse[A-Z]\w*\(/);
    if (hook) offenders.push(hook[0]);
  }
  assert.deepEqual(offenders, []);
});

test('Timeline.Indicator reads CSS variables only on its vertical node', async () => {
  const source = (
    await readFile(
      new URL('packages/panelui/src/components/timeline/index.tsx', ROOT),
      'utf8'
    )
  ).replaceAll('\r\n', '\n');
  const indicator = source.match(
    /const TimelineIndicator = forwardRef[\s\S]*?\nTimelineIndicator\.displayName/
  )?.[0];
  assert.ok(indicator, 'Timeline.Indicator must stay in timeline/index.tsx');
  assert.doesNotMatch(indicator, /useCSSVariable\(/);
  assert.match(source, /const VerticalTimelineIndicator = forwardRef/);
});
