# Color Picker

A colour disc as a ball, with the value, the swatches, the shades and the colour's name on circles round it.

```tsx
import { ColorPicker } from "@/components/panelui/color-picker"
```

From npm the path is `panelui-web/color-picker`. Install with `npx shadcn@latest add @panelui/color-picker`.

## When to use it

Use it to choose a colour for a label, a theme, a chart series or a drawing. The disc is the ball: press or drag on it for the hue and saturation, and choose the brightness from the six shades on its lower left. The value is in the pill bent round its top, where it can be typed in any of the four formats, and the colour's name is under it.

The swatches are on the orbit to the right. The plus keeps the current colour among them, newest first, up to eight.

It needs a square of about 340 pixels. Where there is less height, use `ColorPicker.Fan`; in a form, `ColorPicker.Panel`.

## Usage

```tsx
<ColorPicker value={color} onValueChange={setColor}>
  <ColorPicker.Field>
    <ColorPicker.Trigger />
  </ColorPicker.Field>
  <ColorPicker.Content>
    <ColorPicker.Sphere />
  </ColorPicker.Content>
</ColorPicker>
```

## Parts

```tsx
<ColorPicker>
  <ColorPicker.Field>
    <ColorPicker.Trigger />
  </ColorPicker.Field>
  <ColorPicker.Content>
    <ColorPicker.Sphere />
  </ColorPicker.Content>
</ColorPicker>

<ColorPicker>
  <ColorPicker.Swatches>
    <ColorPicker.More />
  </ColorPicker.Swatches>
  <ColorPicker.Content>
    <ColorPicker.Panel />
  </ColorPicker.Content>
</ColorPicker>
```

- `ColorPicker.Field` — A line showing the colour, with a chip of it at the start and the trigger at its end. The value can be typed in it.
- `ColorPicker.Trigger` — The button that opens the picker: a chevron, or what it is given.
- `ColorPicker.More` — A `Trigger` with a plus in it, for the end of `Swatches`.
- `ColorPicker.Content` — The layer the picker is in, which draws nothing of its own. `side` and `align` place it.
- `ColorPicker.Sphere` — The colour disc as a ball, with the value, the swatches, the shades and the name on circles round it. It can be put straight on a page, without a trigger.
- `ColorPicker.Fan` — Half the disc rising out of a value bar. It is a little over half as tall as it is wide.
- `ColorPicker.Panel` — A square for saturation and brightness, hue and alpha tracks, the value and alpha fields and the swatches.
- `ColorPicker.Swatches` — A row of the usual few, each growing as the pointer nears it, with the name of the one pointed at above it.

## Props

Every part also takes the props of the element it renders, and a `className`.

#### `ColorPickerProps`

| Prop | Type | Default | What it does |
| --- | --- | --- | --- |
| `value` | `string` | — | The colour, when the caller holds it. Any format `parseColor` reads. |
| `defaultValue` | `string` | `'#3b82f6'` | The colour to begin with, when the caller does not hold it. Default `#3b82f6`. |
| `onValueChange` | `(value: string) => void` | — | Called with the colour as `#rrggbb`, or `#rrggbbaa` when it is not opaque, as it changes. |
| `format` | `ColorFormat` | — | How the value is written in the fields, when the caller holds it. |
| `defaultFormat` | `ColorFormat` | `'hex'` | How the value is written to begin with. Default `hex`. |
| `onFormatChange` | `(format: ColorFormat) => void` | — | Called with the format when another is chosen. |
| `swatches` | `readonly string[]` | — | The swatches, when the caller holds them. The sphere's orbit has room for eight. |
| `defaultSwatches` | `readonly string[]` | `['#ef4444', '#f59e0b', '#10b981', '#0d9488', '#3b82f6', '#8b5cf6', '#ec4899', '#262626']` | The swatches to begin with. Default eight across the wheel and a near-black. |
| `onSwatchesChange` | `(swatches: string[]) => void` | — | Called with the swatches when the plus keeps a colour among them, newest first. |
| `alpha` | `boolean` | `true` | Whether the colour can be see-through: an alpha track and field. Default `true`. |
| `getName` | `(hex: string) => string` | — | Names a colour, for the curve under the sphere and the swatches. Default English names by hue. |

#### `ColorPickerTriggerProps`

| Prop | Type | Default | What it does |
| --- | --- | --- | --- |
| `className` | `string` | — | — |

#### `ColorPickerContentProps`

| Prop | Type | Default | What it does |
| --- | --- | --- | --- |
| `side` | `Popover.Positioner.Props['side']` | `'bottom'` | Which side of the trigger it opens on. Default `bottom`. |
| `align` | `Popover.Positioner.Props['align']` | `'center'` | How it lines up with the trigger along that side. Default `center`. |
| `sideOffset` | `number` | `10` | The gap between the trigger and the picker, in pixels. Default `10`. |
| `container` | `Popover.Portal.Props['container']` | — | Where in the document it is put. Default `document.body`. |
| `className` | `string` | — | — |

#### `ColorPickerSphereProps`

| Prop | Type | Default | What it does |
| --- | --- | --- | --- |
| `size` | `number` | `232` | How wide the disc is, in pixels, without what is round it. Default `232`. |
| `showSwatches` | `boolean` | `true` | Whether the swatches are round its trailing side. Default `true`. |
| `showShades` | `boolean` | `true` | Whether the six shades are round its lower corner. Default `true`. |

#### `ColorPickerFanProps`

| Prop | Type | Default | What it does |
| --- | --- | --- | --- |
| `size` | `number` | `232` | How wide it is, in pixels. It is a little over half as tall. Default `300`. |

#### `ColorPickerPanelProps`

| Prop | Type | Default | What it does |
| --- | --- | --- | --- |
| `showSwatches` | `boolean` | `true` | Whether the swatches are under the fields. Default `true`. |

#### `ColorPickerSwatchesProps`

| Prop | Type | Default | What it does |
| --- | --- | --- | --- |
| `colors` | `readonly string[]` | — | The colours in the row. Default the picker's swatches, less the last. |

## In a Server Component

`ColorPicker` is a client component. A Server Component cannot read `ColorPicker.Field` off the import, so import each part by name: `ColorPickerField`, `ColorPickerTrigger`, `ColorPickerMore`, `ColorPickerContent`, `ColorPickerSphere`, `ColorPickerFan`, `ColorPickerPanel`, `ColorPickerSwatches`.

## Notes

#### Keyboard

On the disc, the left and right arrows turn the hue and the up and down arrows move the saturation; hold Shift for larger steps. The shades are a radio group. In the panel, the arrows move the square and each track. Escape in a field drops what was typed.

#### Accessibility

The disc, the square and the tracks are sliders, and the disc announces the colour's name with its hue and saturation. The swatches are a toolbar of toggle buttons, each named by its colour and hex value.

#### Names

The names are English, chosen by hue, with Dark, Light and Pale for the shades. Pass `getName` to name colours another way, or in another language.

#### Reading what is typed

Every field reads `#3b82f6`, `#38f`, `rgb(59 130 246)`, `hsl(217 91% 60%)` and `oklch(0.62 0.19 260)`, with or without the function, in whichever format it shows.

## Example

```tsx
'use client';

import { ColorPicker } from '@/components/panelui/color-picker';

export default function ColorPickerOverview() {
  return (
    <ColorPicker defaultValue="#3b82f6">
      <ColorPicker.Sphere />
    </ColorPicker>
  );
}
```
