import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';

const read = (path) =>
  readFile(new URL(`../src/${path}`, import.meta.url), 'utf8').then((s) =>
    s.replaceAll('\r\n', '\n')
  );

test('Dialog caps its height and scrolls its body with the footer pinned', async () => {
  const source = await read('components/dialog/index.tsx');
  assert.match(source, /scrollable = true/);
  assert.match(source, /height - insets\.top - insets\.bottom - SCREEN_INSET \* 2/);
  assert.match(source, /child\.type === DialogFooter\) footers\.push\(child\)/);
  assert.match(source, /style=\{\[\{ maxHeight \}, props\.style\]\}/);
  assert.match(source, /base: 'flex-row flex-wrap items-center justify-end gap-2'/);
});

for (const [name, label] of [
  ['dialog', 'closeLabel'],
  ['bottom-sheet', 'closeLabel'],
  ['drawer', '"Close drawer"'],
  ['popover', '"Close"'],
]) {
  test(`${name}: a backdrop that does not dismiss is hidden from screen readers`, async () => {
    const source = await read(`components/${name}/index.tsx`);
    assert.match(source, /accessible=\{dismissible\}/);
    assert.match(source, /accessibilityElementsHidden=\{!dismissible\}/);
    assert.match(
      source,
      /importantForAccessibility=\{dismissible \? 'auto' : 'no-hide-descendants'\}/
    );
    assert.ok(source.includes(`accessibilityLabel={dismissible ? ${label} : undefined}`));
  });
}

test('BottomSheet.Content names its backdrop "Close sheet" unless closeLabel is given', async () => {
  const source = await read('components/bottom-sheet/index.tsx');
  assert.match(source, /\n  closeLabel = 'Close sheet',\n/);
  assert.match(source, /\n  closeLabel\?: string;\n/);
});

test('Popover.Trigger reports whether the popover is open', async () => {
  const source = await read('components/popover/index.tsx');
  assert.match(
    source,
    /accessibilityState: \{ \.\.\.children\.props\.accessibilityState, expanded: open \}/
  );
});

for (const name of ['dialog', 'bottom-sheet']) {
  test(`${name} carries the reading direction across its portal`, async () => {
    const source = await read(`components/${name}/index.tsx`);
    assert.match(source, /const dir = useDirection\(\);/);
    assert.match(source, /<DirectionLayer dir=\{dir\}>/);
  });
}

test('DirectionLayer restores both the context and the style', async () => {
  const source = await read('primitives/portal.tsx');
  assert.match(source, /<DirectionContext\.Provider value=\{dir\}>/);
  assert.match(source, /\{ direction: dir \}/);
  assert.match(source, /pointerEvents="box-none"/);
});
