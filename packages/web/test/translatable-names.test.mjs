import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

const source = (name) => readFileSync(new URL(`../src/components/${name}/index.tsx`, import.meta.url), 'utf8');

/*
 * A name written into the markup is read out in English in the middle of a page
 * in another language, and nobody using the component can change it.
 */
test('Combobox takes a prop for every word it adds', () => {
  const combobox = source('combobox');
  const fixed = [...combobox.matchAll(/aria-(?:label|description)=("[^"]*"|\{[^}]*['`][^}]*\})/g)].map(([name]) => name);
  assert.deepEqual(fixed, []);

  for (const wired of [
    'aria-label={clearLabel}',
    'aria-label={values.length ? selectedLabel : undefined}',
    'aria-label={removeLabel(labelOf(entry))}',
    'aria-description={removeHint}',
    'selectedHint(values.length)',
    'addMessage(query.trim())',
  ]) {
    assert.ok(combobox.includes(wired), wired);
  }
  assert.equal(combobox.split('aria-label={open ? collapseLabel : expandLabel}').length - 1, 2);
});

test('Combobox keeps its English words as the defaults', () => {
  const combobox = source('combobox');
  for (const kept of [
    "clearLabel = 'Clear'",
    "expandLabel = 'Show options'",
    "collapseLabel = 'Hide options'",
    "selectedLabel = 'Selected options'",
    'removeLabel = (label) => `Remove ${label}`',
    "removeHint = 'Press Backspace or Delete to remove'",
    'addMessage = (query) => `Press Enter to add “${query}”`',
  ]) {
    assert.ok(combobox.includes(kept), kept);
  }
});
