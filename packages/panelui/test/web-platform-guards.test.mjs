import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';

const component = (name) =>
  readFile(new URL(`../src/components/${name}/index.tsx`, import.meta.url), 'utf8');

/*
 * react-native-web leaves out native-only members of react-native's exports:
 * AccessibilityInfo has no sendAccessibilityEvent, and TextInput.State has no
 * currentlyFocusedInput. Calling either without a guard throws a TypeError
 * on web the moment the code runs, so both callers check the member first.
 *
 * findNodeHandle is there but always throws, so its callers stay off the web.
 * They run in an effect, where a throw takes the whole tree down with it.
 */
test('Select only sends a focus accessibility event where the platform supports it', async () => {
  const source = await component('select');

  assert.match(
    source,
    /if \(node && typeof AccessibilityInfo\.sendAccessibilityEvent === 'function'\) \{\s*AccessibilityInfo\.sendAccessibilityEvent\(node, 'focus'\);\s*\}/
  );
});

test('SearchBar only reads the focused input where the platform supports it', async () => {
  const source = await component('search-bar');

  assert.match(
    source,
    /typeof TextInput\.State\.currentlyFocusedInput === 'function'\s*\?\s*TextInput\.State\.currentlyFocusedInput\(\)\s*:\s*null/
  );
});

test('nothing asks for a node handle on the web', async () => {
  for (const name of ['questionnaire', 'ai-input']) {
    const source = await component(name);
    const calls = [...source.matchAll(/findNodeHandle\(/g)];

    assert.equal(calls.length, 1, name);
    assert.match(
      source,
      /if \(!navigated\.current \|\| Platform\.OS === 'web'\) return;\s*const node = paneRef\.current;\s*if \(!node\) return;\s*const tag = findNodeHandle\(node\);/,
      name
    );
  }
});
