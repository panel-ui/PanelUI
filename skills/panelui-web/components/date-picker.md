# Date Picker

A month on a drum that turns on a ball, with the search, the months and the years on circles round it.

```tsx
import { DatePicker } from "@/components/panelui/date-picker"
```

From npm the path is `panelui-web/date-picker`. Install with `npx shadcn@latest add @panelui/date-picker`.

## When to use it

Use it to choose a day for a booking, a due date or a filter, or a span of days with `mode="range"`. The weeks of the month are on a drum: wheel it, drag it or use the arrow keys to turn it, and press a day to choose it. The weekday header stays where it is, so every day stays in its column as the weeks go past.

The search is the pill bent round the top. It reads "18 dec", "next fri", "tomorrow" and dates written as `2026-12-18`; press Enter to choose what it found. The months are on the orbit to the right and the years on the lower left, and the chosen day or stay is named under the ball. Today has a blue ring.

It needs a square of about 380 pixels. Where there is less height, use `DatePicker.Fan`; in a form, `DatePicker.Panel`; in a toolbar, `DatePicker.Strip`.

## Usage

```tsx
<DatePicker value={date} onValueChange={setDate}>
  <DatePicker.Field placeholder="Pick a date">
    <DatePicker.Trigger />
  </DatePicker.Field>
  <DatePicker.Content>
    <DatePicker.Sphere />
  </DatePicker.Content>
</DatePicker>
```

## Parts

```tsx
<DatePicker>
  <DatePicker.Field>
    <DatePicker.Trigger />
  </DatePicker.Field>
  <DatePicker.Content>
    <DatePicker.Sphere />
  </DatePicker.Content>
</DatePicker>
```

- `DatePicker.Field` — A line showing the chosen day or stay, with a calendar at its start and the trigger at its end.
- `DatePicker.Trigger` — The button that opens the picker: a chevron in a field, a calendar anywhere else.
- `DatePicker.Content` — The layer the picker is in, which draws nothing of its own. `side` and `align` place it.
- `DatePicker.Sphere` — The weeks on a drum on a ball, with the search, the months, the years and the chosen day on circles round it. It can be put straight on a page.
- `DatePicker.Fan` — Two weeks on half a wheel rising out of a field, with the weekday by each day and a Today button.
- `DatePicker.Panel` — A month grid with arrows to the months either side, and `presets` as buttons under it. Its heading opens a page of years and then the months of the chosen year. `labels` translates the text it reads out.
- `DatePicker.Strip` — A week in a row, each day growing as the pointer nears it, with a trigger at its end.

## Props

Every part also takes the props of the element it renders, and a `className`.

#### `DatePickerProps`

| Prop | Type | Default | What it does |
| --- | --- | --- | --- |
| `mode` | `'single' \| 'range'` | `'single'` | Choose one day or a span. Default `single`. |
| `value` | `DateValue` | — | The held day or range; `null` means none. |
| `defaultValue` | `DateValue` | `null` | The initial day or range when the caller does not hold it. |
| `onValueChange` | `(value: DateValue) => void` | — | Called whenever a day or range changes. |
| `min` | `Date` | — | The earliest day that can be chosen. |
| `max` | `Date` | — | The latest day that can be chosen. |
| `isDisabled` | `(date: Date) => boolean` | — | Further days that cannot be chosen. |
| `today` | `Date` | — | The current day, for marking and relative searches. Default the actual day. |
| `weekStartsOn` | `0 \| 1` | `1` | First weekday, Sunday or Monday. Default Monday. |
| `locale` | `string` | `'en-GB'` | Locale for month and weekday names. Digits remain Latin. Default `en-GB`. |
| `open` | `boolean` | — | Whether the popover is open when held by the caller. |
| `defaultOpen` | `boolean` | `false` | Initial open state when not held. |
| `onOpenChange` | `Popover.Root.Props['onOpenChange']` | — | Called when the popover opens or closes. |

#### `DatePickerFieldProps`

| Prop | Type | Default | What it does |
| --- | --- | --- | --- |
| `placeholder` | `string` | — | Text shown until a day is chosen. |

#### `DatePickerTriggerProps`

| Prop | Type | Default | What it does |
| --- | --- | --- | --- |
| `className` | `string` | — | Extra classes for the calendar button. |

#### `DatePickerContentProps`

| Prop | Type | Default | What it does |
| --- | --- | --- | --- |
| `side` | `Popover.Positioner.Props['side']` | `'top'` | Side of the trigger. Default top. |
| `align` | `Popover.Positioner.Props['align']` | `'end'` | Alignment along that side. Default end. |
| `sideOffset` | `number` | `10` | Gap from the trigger in pixels. Default 10. |
| `over` | `boolean` | `false` | Centre the content over its trigger. |
| `container` | `Popover.Portal.Props['container']` | — | Portal container. Default document body. |
| `className` | `string` | — | Extra classes for the popup. |

#### `DatePickerSphereProps`

| Prop | Type | Default | What it does |
| --- | --- | --- | --- |
| `className` | `string` | — | Extra classes for the 380 by 380 sphere. |

#### `DatePickerFanProps`

| Prop | Type | Default | What it does |
| --- | --- | --- | --- |
| `className` | `string` | — | Extra classes for the half wheel. |

#### `DatePickerPanelProps`

| Prop | Type | Default | What it does |
| --- | --- | --- | --- |
| `presets` | `{ label: string; value: Date }[]` | — | Optional day shortcuts under the grid. |
| `labels` | `DatePickerPanelLabels` | — | Text the Panel reads out, for a locale other than English. |
| `className` | `string` | — | Extra classes for the card. |

#### `DatePickerStripProps`

| Prop | Type | Default | What it does |
| --- | --- | --- | --- |
| `className` | `string` | — | Extra classes for the week strip. |

## In a Server Component

`DatePicker` is a client component. A Server Component cannot read `DatePicker.Field` off the import, so import each part by name: `DatePickerField`, `DatePickerTrigger`, `DatePickerContent`, `DatePickerSphere`, `DatePickerFan`, `DatePickerPanel`, `DatePickerStrip`.

## Notes

#### Keyboard

On the drum, the left and right arrows move a day, the up and down arrows a week, and Page Up and Page Down a month; the drum turns to follow, and Enter chooses. In the search, Enter chooses what was typed.

In the panel the days are one tab stop. The arrows move a day or a week, Home and End go to the start and end of the week, Page Up and Page Down move a month, and Shift with Page Up or Page Down a year. Days that cannot be chosen are skipped, and Enter or Space chooses. Over the years and the months the arrows move a cell, Page Up and Page Down a page, and Escape goes back to the days. In a right-to-left page the left and right arrows swap.

#### Accessibility

The drum is a calendar group named by its month, and the day the keyboard is on is announced as it moves. The panel is a grid of rows of days under named weekday headers, with today marked as the current date.

#### Limits

`min`, `max` and `isDisabled` stop days from being chosen, whichever part they are pressed in.

#### Language

Month and weekday names come from `locale` through the browser's own date formatting, with Latin digits. `weekStartsOn` puts Sunday or Monday first. The weekday names over the panel's columns are two letters in English. In other languages they are the locale's one-letter names where those are all different, as in Arabic, and its short names otherwise, as in Turkish. The panel's arrow and heading names are in English by default; pass `labels` to translate them.

## Example

```tsx
'use client';

import { useState } from 'react';
import { DatePicker, type DateValue } from '@/components/panelui/date-picker';

export default function DatePickerOverview() {
  const [date, setDate] = useState<DateValue>(new Date(2026, 11, 18));
  return (
    <DatePicker value={date} onValueChange={setDate} today={new Date(2026, 11, 10)}>
      <DatePicker.Sphere />
    </DatePicker>
  );
}
```
