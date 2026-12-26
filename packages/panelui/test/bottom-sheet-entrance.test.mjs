/**
 * One value owns the sheet's travel, and the backdrop is derived from it.
 *
 * Reported as a sheet that never appeared on a later open while the scrim went
 * fully opaque — a greyed screen with nothing on it, and no way back. The
 * backdrop's opacity is interpolated from `translateY`, so a fully opaque scrim
 * proves the sheet is at its rest position; what held it off screen was the
 * entrance, which had been handed to a `SlideInDown` layout animation instead.
 * That is a second mechanism with its own state, and it does not replay
 * reliably when the view remounts inside the portal — two sheets sharing a
 * screen is enough — so the view stayed parked at that animation's initial
 * offset while `translateY` read zero and the two disagreed for good.
 *
 * The entrance is `translateY` moving to zero. Nothing here can be restored by
 * looking at the sheet on its own: it takes a second sheet on the same screen
 * to see it fail.
 */
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';

const sheet = await readFile(
  new URL('../src/components/bottom-sheet/index.tsx', import.meta.url),
  'utf8'
);
const scrim = await readFile(
  new URL('../src/primitives/scrim.tsx', import.meta.url),
  'utf8'
);

test('the sheet starts off screen rather than at rest', () => {
  assert.match(sheet, /useSharedValue\(reducedMotion \? 0 : screenHeight\)/);
});

test('no entering layout animation owns the travel', () => {
  // Reduced motion keeps a fade, which moves nothing and cannot disagree with
  // `translateY`. Anything else on this prop is a second owner of the position.
  assert.match(sheet, /entering=\{reducedMotion \? FadeIn\.duration\(150\) : undefined\}/);
  // The name survives in a comment explaining why it went; the import and any
  // use of it are what must not come back.
  assert.doesNotMatch(sheet, /^\s*SlideInDown,$/m);
  assert.doesNotMatch(sheet, /SlideInDown\./);
});

test('the backdrop and the sheet read the same value', () => {
  assert.match(sheet, /transform: \[\{ translateY: translateY\.value \}\]/);
  assert.match(sheet, /useDerivedValue\(\(\) =>\s*interpolate\(\s*translateY\.value/);
  assert.match(sheet, /<Scrim[^>]*progress=\{backdropProgress\}/);
});

test('the scrim does not play its own fade under the sheet', () => {
  // Passing progress makes Scrim follow the sheet's translateY instead of its
  // own entering/exiting FadeIn/FadeOut. Without it, FadeOut replays from full
  // opacity on unmount and flashes the dimmed backdrop after the sheet is gone.
  assert.doesNotMatch(sheet, /backdropStyle/);
  const progressScrim = scrim.slice(scrim.indexOf('function ProgressScrim('));
  assert.doesNotMatch(progressScrim, /\bexiting=/);
  // On the web the filter keeps its saturation at zero intensity, so the blur
  // fades itself. It never fades through a parent: opacity on a view around a
  // blur cuts it off from the page behind, and would dim the layer over it twice.
  const blurBranch = progressScrim.slice(
    progressScrim.indexOf("if (mode === 'blur' && AnimatedBlurView)"),
    progressScrim.indexOf('return (\n    <Animated.View')
  );
  assert.match(blurBranch, /return \(\s*<View style=\{\[StyleSheet\.absoluteFill, style\]\}/);
  assert.match(blurBranch, /<AnimatedBlurView[^>]*Platform\.OS === 'web' \? fade : null/);
});
