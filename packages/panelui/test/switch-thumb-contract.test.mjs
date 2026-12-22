import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';

const source = await readFile(
  new URL('../src/components/switch/index.tsx', import.meta.url),
  'utf8'
);

function assertThumbContract(content) {
  assert.match(content, /thumb: 'rounded-full bg-white shadow-sm'/);
  assert.match(content, /slots\.thumb\(\{ className: thumbClassName \}\)/);
}

test('Switch keeps its white thumb and lets thumbClassName restyle it', () => {
  assertThumbContract(source);
});

test('the copied Switch source retains the thumb contract', async () => {
  const item = JSON.parse(
    await readFile(new URL('../../../apps/docs/public/r/switch.json', import.meta.url), 'utf8')
  );
  const copied = item.files.find((file) => file.path === 'ui/switch.tsx').content;
  assertThumbContract(copied);
});
