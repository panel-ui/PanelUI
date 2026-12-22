import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import { tv } from 'tailwind-variants';

const source = await readFile(
  new URL('../src/components/switch/index.tsx', import.meta.url),
  'utf8'
);

test('thumbClassName reaches the thumb', () => {
  assert.match(source, /thumbClassName\?: string;/);
  assert.match(source, /slots\.thumb\(\{ className: thumbClassName \}\)/);
});

test('a thumb colour replaces the white one, and the thumb is white without it', () => {
  const base = source.match(/thumb: '(rounded-full [^']+)'/)[1];
  const thumb = tv({ slots: { thumb: base } })().thumb;
  assert.match(thumb({ className: undefined }), /\bbg-white\b/);
  const recoloured = thumb({ className: 'bg-primary-foreground' });
  assert.match(recoloured, /\bbg-primary-foreground\b/);
  assert.doesNotMatch(recoloured, /\bbg-white\b/);
});
