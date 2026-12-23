import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import { clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';
import { tv } from 'tailwind-variants';

const source = await readFile(
  new URL('../src/components/switch/index.tsx', import.meta.url),
  'utf8'
);

function assertThumbContract(content) {
  assert.match(content, /thumb: 'rounded-full bg-white shadow-sm'/);
  assert.match(
    content,
    /slots\.thumb\(\{\s+className: cn\(value && 'bg-primary-foreground', thumbClassName\),\s+\}\)/
  );
}

/** The thumb's background classes, merged the way the component merges them. */
function thumbColours(value, thumbClassName) {
  const { thumb } = tv({ slots: { thumb: 'rounded-full bg-white shadow-sm' } })();
  const className = twMerge(clsx(value && 'bg-primary-foreground', thumbClassName));
  return thumb({ className })
    .split(' ')
    .filter((name) => name.startsWith('bg-'));
}

test('Switch colours its thumb for the track underneath and takes thumbClassName', () => {
  assertThumbContract(source);
});

test('the thumb is white when off and primary-foreground when on', () => {
  assert.deepEqual(thumbColours(false), ['bg-white']);
  assert.deepEqual(thumbColours(true), ['bg-primary-foreground']);
});

test('a thumb colour replaces the default in either state', () => {
  assert.deepEqual(thumbColours(false, 'bg-muted-foreground'), ['bg-muted-foreground']);
  assert.deepEqual(thumbColours(true, 'bg-white'), ['bg-white']);
});

/** WCAG contrast between two `#rrggbb` colours. */
function contrast(a, b) {
  const luminance = (hex) => {
    const [r, g, blue] = [1, 3, 5].map((at) => {
      const channel = parseInt(hex.slice(at, at + 2), 16) / 255;
      return channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
    });
    return 0.2126 * r + 0.7152 * g + 0.0722 * blue;
  };
  const [light, dark] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (light + 0.05) / (dark + 0.05);
}

test('the thumb stands out from the active track in every theme', async () => {
  const theme = await readFile(new URL('../theme.css', import.meta.url), 'utf8');
  const pairs = [
    ...theme.matchAll(
      /--color-primary: (#[0-9a-f]{6});\s+--color-primary-foreground: (#[0-9a-f]{6});/g
    ),
  ];
  assert.equal(pairs.length, 6);
  for (const [, primary, foreground] of pairs) {
    // 3:1 is the least a part of a control needs against what it sits on.
    assert.ok(contrast(primary, foreground) >= 3, `${foreground} on ${primary}`);
  }
});

test('the copied Switch source retains the thumb contract', async () => {
  const item = JSON.parse(
    await readFile(new URL('../../../apps/docs/public/r/switch.json', import.meta.url), 'utf8')
  );
  const copied = item.files.find((file) => file.path === 'ui/switch.tsx').content;
  assertThumbContract(copied);
});
