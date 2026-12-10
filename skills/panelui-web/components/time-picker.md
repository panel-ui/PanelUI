# Time Picker

Hours and minutes on two drums that turn on a ball, with the parts of the day round it.

```tsx
import { TimePicker } from "@/components/panelui/time-picker"
```

From npm the path is `panelui-web/time-picker`. Install with `npx shadcn@latest add @panelui/time-picker`.

## When to use it

Use it to choose a time for a reminder, a meeting or an alarm. Hours and minutes are two drums on a ball: wheel, drag or use the arrow keys on either one, and the chosen time is large in the band across the middle. The minutes move by `step`, five by default.

The time can be typed in the pill bent round the top: "9:40", "18:30" or "9.40pm". Morning, afternoon, evening and night are on the orbit to the right, each jumping to a usual hour, and AM and PM are on the lower left. Under the ball it says which day the time falls on and how far away it is.

It needs a square of about 380 pixels. For booking slots, use `TimePicker.Fan`; in a form, `TimePicker.Wheel`.

## Usage

```tsx
<TimePicker value={time} onValueChange={setTime}>
  <TimePicker.Field>
    <TimePicker.Trigger />
  </TimePicker.Field>
  <TimePicker.Content>
    <TimePicker.Sphere />
  </TimePicker.Content>
</TimePicker>
```

## Parts

```tsx
<TimePicker>
  <TimePicker.Field>
    <TimePicker.Trigger />
  </TimePicker.Field>
  <TimePicker.Content>
    <TimePicker.Sphere />
  </TimePicker.Content>
</TimePicker>
```

- `TimePicker.Field` — A line showing the time, with a clock at its start and the trigger at its end. The time can be typed in it.
- `TimePicker.Trigger` — The button that opens the picker: a chevron, or what it is given.
- `TimePicker.Content` — The layer the picker is in, which draws nothing of its own. `side` and `align` place it.
- `TimePicker.Sphere` — The hour and minute drums on a ball, with the typed time, the parts of the day, AM and PM and how far away the time is on circles round it.
- `TimePicker.Fan` — Slots at `step` on half a wheel rising out of a field, with the step in the middle. Slots `isDisabled` turns away are struck through.
- `TimePicker.Wheel` — Hour, minute and AM/PM columns that snap, in a card.

## Props

Every part also takes the props of the element it renders, and a `className`.

#### `TimePickerProps`

| Prop | Type | Default | What it does |
| --- | --- | --- | --- |
| `value` | `string \| null` | — | Chosen time in 24-hour HH:MM form. `null` means none. |
| `defaultValue` | `string \| null` | — | Initial time when the picker is uncontrolled. |
| `onValueChange` | `(value: string) => void` | — | Called with each accepted HH:MM value. |
| `step` | `number` | `5` | Minutes between minute drum rows and fan slots. Default `5`. |
| `hourCycle` | `12 \| 24` | `12` | The hour display, either 12 or 24. Default `12`. |
| `min` | `string` | — | Earliest selectable HH:MM time. |
| `max` | `string` | — | Latest selectable HH:MM time. |
| `isDisabled` | `(time: string) => boolean` | — | Returns true for a time that cannot be chosen. |
| `now` | `Date` | — | Clock used for the relative name. Default the current time. |
| `open` | `boolean` | — | Whether the content is open when controlled. |
| `defaultOpen` | `boolean` | `false` | Whether the content begins open when uncontrolled. |
| `onOpenChange` | `Popover.Root.Props['onOpenChange']` | — | Called when the content opens or closes. |

#### `TimePickerTriggerProps`

| Prop | Type | Default | What it does |
| --- | --- | --- | --- |
| `className` | `string` | — | Additional classes for the button. |

#### `TimePickerContentProps`

| Prop | Type | Default | What it does |
| --- | --- | --- | --- |
| `side` | `Popover.Positioner.Props['side']` | `'top'` | Which side of the trigger opens. Default `top`. |
| `align` | `Popover.Positioner.Props['align']` | `'end'` | Alignment along that side. Default `end`. |
| `sideOffset` | `number` | `10` | Gap from the trigger, in pixels. Default `10`. |
| `over` | `boolean` | `false` | Centre the content over the trigger. Default `false`. |
| `container` | `Popover.Portal.Props['container']` | — | Where the popup is mounted. |
| `className` | `string` | — | Additional classes for the popup. |

#### `TimePickerSphereProps`

| Prop | Type | Default | What it does |
| --- | --- | --- | --- |
| `placeholder` | `string` | `'Pick a time'` | Hint in the arc when the time is empty. |

#### `TimePickerFanProps`

| Prop | Type | Default | What it does |
| --- | --- | --- | --- |
| `className` | `string` | — | Additional classes for the fan. |

#### `TimePickerWheelProps`

| Prop | Type | Default | What it does |
| --- | --- | --- | --- |
| `className` | `string` | — | Additional classes for the wheel card. |

## In a Server Component

`TimePicker` is a client component. A Server Component cannot read `TimePicker.Field` off the import, so import each part by name: `TimePickerField`, `TimePickerTrigger`, `TimePickerContent`, `TimePickerSphere`, `TimePickerFan`, `TimePickerWheel`.

## Notes

#### Keyboard

On a drum, the up and down arrows move it a value and the left and right arrows go to the other drum. In the pill and the field, Enter sets what was typed.

#### Accessibility

Each drum and column is a spin button, named Hours, Minutes or AM or PM, with its value.

#### Value

The value is always written `HH:MM` on a 24-hour clock, whatever `hourCycle` shows, so it can be stored and compared as it is. `min`, `max` and `isDisabled` keep times from being chosen, and the drums pass over them.

#### Now

The name under the ball measures from `now`, which is the current time unless it is given.

## Example

```tsx
'use client';

import { useState } from 'react';
import { TimePicker } from '@/components/panelui/time-picker';

export default function TimePickerOverview() {
  const [time, setTime] = useState('09:40');
  return (
    <TimePicker value={time} onValueChange={setTime} now={new Date(2026, 11, 17, 17, 20)}>
      <TimePicker.Sphere />
    </TimePicker>
  );
}
```
