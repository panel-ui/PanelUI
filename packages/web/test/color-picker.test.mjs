import assert from 'node:assert/strict';
import test from 'node:test';
import {
  SHADES,
  discAt,
  discPoint,
  formatBare,
  formatColor,
  hsvToRgb,
  inkOn,
  nameOf,
  parseBare,
  parseColor,
  rgbToHsv,
  shadeOf,
  toHex,
} from '../src/components/color-picker/color.ts';

const blue = { r: 59, g: 130, b: 246, a: 1 };

test('every way of writing a colour reads back as the same colour', () => {
  for (const text of [
    '#3b82f6',
    '3B82F6',
    'rgb(59 130 246)',
    'rgb(59, 130, 246)',
    'hsl(217 91% 60%)',
    'oklch(0.623 0.188 260)',
  ]) {
    const color = parseColor(text);
    assert.ok(color, text);
    for (const channel of ['r', 'g', 'b'])
      assert.ok(Math.abs(color[channel] - blue[channel]) < 2.5, `${text} ${channel}`);
  }
  assert.deepEqual(parseColor('#38f'), { r: 51, g: 136, b: 255, a: 1 });
  assert.equal(parseColor('rgb(0 0 0 / 50%)').a, 0.5);
  assert.equal(parseColor('#00000080').a, 0.502);
  for (const bad of ['', 'blue', '#12', 'rgb(1 2)', 'hsl(a b c)']) assert.equal(parseColor(bad), null, bad);
});

test('each format writes what it reads', () => {
  for (const format of ['hex', 'rgb', 'hsl', 'oklch']) {
    // Written for a person to read, so it is rounded: each channel comes back within two.
    const back = parseColor(formatColor(blue, format));
    for (const channel of ['r', 'g', 'b']) assert.ok(Math.abs(back[channel] - blue[channel]) <= 2, format);
  }
  assert.equal(formatColor(blue, 'hex'), '#3B82F6');
  assert.equal(formatColor({ ...blue, a: 0.5 }, 'rgb'), 'rgb(59 130 246 / 50%)');
  assert.equal(formatBare(blue, 'hex'), '3B82F6');
  assert.equal(formatBare(blue, 'rgb'), '59 130 246');
});

test('a field keeps its alpha unless what is typed has one', () => {
  assert.equal(parseBare('3B82F6', 'hex', 0.4).a, 0.4);
  assert.equal(parseBare('59 130 246', 'rgb', 0.4).a, 0.4);
  assert.equal(parseBare('59 130 246 / 10%', 'rgb', 0.4).a, 0.1);
  assert.equal(toHex(parseBare('217 91% 60%', 'hsl', 1)), '#3c83f6');
});

test('hsv and rgb are each other', () => {
  for (const color of [
    blue,
    { r: 255, g: 0, b: 0, a: 1 },
    { r: 12, g: 200, b: 99, a: 0.3 },
    { r: 0, g: 0, b: 0, a: 1 },
  ]) {
    assert.equal(toHex(hsvToRgb(rgbToHsv(color))), toHex(color));
  }
});

test('the disc puts each hue where a conic gradient draws it', () => {
  // Red at the top, and a quarter turn clockwise is 90 degrees.
  assert.deepEqual(discAt(0, -10, 10), { h: 0, s: 1 });
  assert.equal(Math.round(discAt(10, 0, 10).h), 90);
  assert.equal(Math.round(discAt(-5, 0, 10).h), 270);
  const point = discPoint(217, 0.76, 116);
  const back = discAt(point.x, point.y, 116);
  assert.equal(Math.round(back.h), 217);
  assert.equal(Math.round(back.s * 100), 76);
  // Turned, the same place is another hue.
  assert.equal(Math.round(discAt(0, -10, 10, 90).h), 270);
});

test('shades run from dark to light through the colour', () => {
  assert.equal(SHADES.indexOf(0), 3);
  const steps = SHADES.map((shade) => rgbToHsv(shadeOf(blue, shade)));
  for (let index = 1; index < steps.length; index += 1) {
    const darker = steps[index - 1];
    const lighter = steps[index];
    assert.ok(darker.v < lighter.v || darker.s > lighter.s);
  }
  assert.equal(toHex(shadeOf(blue, 0)), '#3b82f6');
});

test('names say what a colour is', () => {
  assert.equal(nameOf(blue), 'Azure');
  assert.equal(nameOf({ r: 239, g: 68, b: 68, a: 1 }), 'Red');
  assert.equal(nameOf({ r: 0, g: 0, b: 0, a: 1 }), 'Black');
  assert.equal(nameOf({ r: 255, g: 255, b: 255, a: 1 }), 'White');
  assert.equal(nameOf({ r: 11, g: 26, b: 51, a: 1 }), 'Dark azure');
  assert.equal(inkOn(blue), '#fff');
  assert.equal(inkOn({ r: 250, g: 230, b: 80, a: 1 }), '#000');
});
