import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import { avatarSourceIdentity } from '../src/components/avatar/avatar-source.ts';

test('equivalent inline image sources retain one failure identity', () => {
  assert.equal(
    avatarSourceIdentity({ uri: 'https://example.test/avatar', headers: { b: '2', a: '1' } }),
    avatarSourceIdentity({ headers: { a: '1', b: '2' }, uri: 'https://example.test/avatar' })
  );
  assert.equal(avatarSourceIdentity(42), '42');
});

test('request-affecting source changes clear the old failure identity', () => {
  const first = avatarSourceIdentity({ uri: 'https://example.test/one' });
  assert.notEqual(first, avatarSourceIdentity({ uri: 'https://example.test/two' }));
  assert.notEqual(
    first,
    avatarSourceIdentity({ uri: 'https://example.test/one', headers: { authorization: 'new' } })
  );
  assert.equal(avatarSourceIdentity(undefined), undefined);
});

test('Avatar owns fallback state while composing the consumer error handler', async () => {
  const source = await readFile(
    new URL('../src/components/avatar/index.tsx', import.meta.url),
    'utf8'
  );
  assert.match(source, /setFailedSource\(sourceIdentity\);[\s\S]{0,100}imageProps\?\.onError\?\.\(event\)/);
  assert.match(source, /\{\.\.\.imageProps\}[\s\S]{0,100}onError=/);
  assert.match(source, /failedSource !== sourceIdentity/);
});

test('renderImage draws the picture only for a live source and owns the same fallback', async () => {
  const source = await readFile(
    new URL('../src/components/avatar/index.tsx', import.meta.url),
    'utf8'
  );
  // The fallback branch comes first, so a missing or failed source never reaches renderImage.
  assert.match(source, /!showImage \? \([\s\S]{0,120}fallbackSlot[\s\S]{0,300}\) : renderImage \?/);
  // Its onError records the failure for this exact source, as the built-in image does.
  assert.match(source, /renderImage\(\{[\s\S]{0,200}onError: \(\) => setFailedSource\(sourceIdentity\)/);
  // The style fills and rounds the picture without className.
  assert.match(source, /AVATAR_IMAGE_STYLE: ImageStyle = \{[\s\S]{0,200}position: 'absolute'[\s\S]{0,200}borderRadius: 9999/);
});

test('the fallback stays inside the circle at large text sizes', async () => {
  const source = await readFile(
    new URL('../src/components/avatar/index.tsx', import.meta.url),
    'utf8'
  );
  assert.match(source, /AVATAR_FALLBACK_MAX_FONT_SCALE = 1\.353;/);
  // One fallback element serves both the initials and Avatar.Group's +N.
  assert.equal(source.match(/className=\{fallbackSlot\(\)\}/g)?.length, 1);
  assert.match(
    source,
    /className=\{fallbackSlot\(\)\}\s+style=\{AVATAR_FALLBACK_STYLE\}\s+numberOfLines=\{1\}\s+adjustsFontSizeToFit\s+minimumFontScale=\{0\.5\}\s+maxFontSizeMultiplier=\{AVATAR_FALLBACK_MAX_FONT_SCALE\}/
  );
  // Android fits the text to its view's width, padding included, so the inset is a margin.
  assert.match(source, /fallback: 'max-w-full mx-1 text-center /);
  // Android neither caps nor shrinks a set line height, so the size class's is dropped.
  assert.match(source, /AVATAR_FALLBACK_STYLE: TextStyle = \{\s+lineHeight: undefined,/);
});

test('the +N count centres in the part of its circle that is not covered', async () => {
  const source = await readFile(
    new URL('../src/components/avatar/index.tsx', import.meta.url),
    'utf8'
  );
  assert.match(
    source,
    /accessibilityLabel=\{`\$\{overflow\} more`\}[\s\S]{0,600}style=\{\{ paddingStart: Math\.max\(slide - AVATAR_FALLBACK_INSET, 0\) \}\}/
  );
  // The inset subtracted there is the margin the fallback has: `mx-1` is 4 points.
  assert.match(source, /AVATAR_FALLBACK_INSET = 4;/);
  assert.match(source, /fallback: 'max-w-full mx-1 /);
});
