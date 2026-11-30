# Emoji Picker

Every emoji on a sphere that turns under the hand, with its search bent round it.

```tsx
import { EmojiPicker } from "@/components/panelui/emoji-picker"
```

From npm the path is `panelui-web/emoji-picker`. Install with `npx shadcn@latest add @panelui/emoji-picker`.

## When to use it

Use it to add an emoji to a message, a reaction to a post or an icon to a page. All of them are on a sphere: drag it, wheel it or use the arrow keys to turn it, and press one to choose it. The picker stays open, so several can be added.

Typing searches by name and by a few other words for each. The rest dim, the sphere turns to the first match, and the search says which match it is on.

It needs a square of about 340 pixels. Where there is less height, use `EmojiPicker.Fan`; where there is less of both, `EmojiPicker.Reactions`.

The emoji are drawn by the reader's own system, so they look as that system draws them.

## Usage

```tsx
<EmojiPicker onSelect={({ emoji }) => setText(text + emoji)}>
  <EmojiPicker.Field value={text} onChange={(event) => setText(event.target.value)} placeholder="Message">
    <EmojiPicker.Trigger />
  </EmojiPicker.Field>
  <EmojiPicker.Content>
    <EmojiPicker.Sphere />
  </EmojiPicker.Content>
</EmojiPicker>
```

## Parts

```tsx
<EmojiPicker>
  <EmojiPicker.Field>
    <EmojiPicker.Trigger />
  </EmojiPicker.Field>
  <EmojiPicker.Content>
    <EmojiPicker.Sphere />
  </EmojiPicker.Content>
</EmojiPicker>

<EmojiPicker>
  <EmojiPicker.Reactions>
    <EmojiPicker.Trigger />
  </EmojiPicker.Reactions>
  <EmojiPicker.Content>
    <EmojiPicker.Panel />
  </EmojiPicker.Content>
</EmojiPicker>
```

- `EmojiPicker.Field` — A line to write in, with the trigger at its end. It takes an input's props. A chosen emoji flies to the trigger, or into the field when there is none.
- `EmojiPicker.Trigger` — The button that opens the picker: a face, or what it is given.
- `EmojiPicker.Content` — The layer the picker is in, which draws nothing of its own. `side` and `align` place it, and `over` puts it middle on middle over the trigger.
- `EmojiPicker.Sphere` — Every emoji on a sphere, with the search, the categories, the skin tones and the name of the one pointed at on circles round it. It can be put straight on a page, without a trigger.
- `EmojiPicker.Fan` — Every emoji on half a wheel of three rings, rising out of a search bar. It is a little over half as tall as it is wide.
- `EmojiPicker.Panel` — A grid under category headings, with a search, a row of categories, and the name of the one pointed at.
- `EmojiPicker.Reactions` — A row of the usual few, each growing as the pointer nears it. A `Trigger` as its child leads to the rest.
- `EmojiPicker.Dial` — A few emoji in a ring, chosen by the pointer's direction from the middle. Put it in a `Content` with `over`.

## Props

Every part also takes the props of the element it renders, and a `className`.

#### `EmojiPickerProps`

| Prop | Type | Default | What it does |
| --- | --- | --- | --- |
| `onSelect` | `(choice: EmojiChoice) => void` | — | Called with the emoji and its name when one is chosen. The picker stays open. |
| `categories` | `readonly EmojiCategory[]` | — | The emoji to offer, by category. Default Unicode's, with English names. |
| `tone` | `number` | — | The skin tone, from 0 for none to 5, when the caller holds it. |
| `defaultTone` | `number` | `0` | The skin tone to begin with, when the caller does not hold it. Default `0`. |
| `onToneChange` | `(tone: number) => void` | — | Called with the skin tone when another is chosen. |
| `recents` | `readonly string[]` | — | The emoji used lately, newest first, when the caller holds them. They come first. |
| `defaultRecents` | `readonly string[]` | `[]` | The emoji used lately to begin with. |
| `onRecentsChange` | `(recents: string[]) => void` | — | Called with the emoji used lately, newest first, when one is chosen. |

#### `EmojiPickerTriggerProps`

| Prop | Type | Default | What it does |
| --- | --- | --- | --- |
| `className` | `string` | — | — |

#### `EmojiPickerContentProps`

| Prop | Type | Default | What it does |
| --- | --- | --- | --- |
| `side` | `Popover.Positioner.Props['side']` | `'top'` | Which side of the trigger it opens on. Default `top`. |
| `align` | `Popover.Positioner.Props['align']` | `'end'` | How it lines up with the trigger along that side. Default `end`. |
| `sideOffset` | `number` | `10` | The gap between the trigger and the picker, in pixels. Default `10`. |
| `over` | `boolean` | `false` | Puts it over the trigger, middle on middle, as a `Dial` wants. Default `false`. |
| `container` | `Popover.Portal.Props['container']` | — | Where in the document it is put. Default `document.body`. |
| `className` | `string` | — | — |

#### `EmojiPickerSphereProps`

| Prop | Type | Default | What it does |
| --- | --- | --- | --- |
| `size` | `number` | `232` | How wide the sphere is, in pixels, without what is round it. Default `232`. |
| `placeholder` | `string` | `'Search'` | What the search says while empty. Default "Search". |
| `showCategories` | `boolean` | `true` | Whether the categories are round its trailing side. Default `true`. |
| `showTones` | `boolean` | `true` | Whether the skin tones are round its lower corner. Default `true`. |

#### `EmojiPickerFanProps`

| Prop | Type | Default | What it does |
| --- | --- | --- | --- |
| `size` | `number` | `232` | How wide it is, in pixels. It is a little over half as tall. Default `344`. |
| `placeholder` | `string` | `'Search'` | What the search says while empty. Default "Search". |

#### `EmojiPickerPanelProps`

| Prop | Type | Default | What it does |
| --- | --- | --- | --- |
| `placeholder` | `string` | `'Search emoji…'` | What the search says while empty. Default "Search emoji…". |
| `emptyText` | `ReactNode` | `'No emoji match'` | What the list says when nothing matches. Default "No emoji match". |

#### `EmojiPickerReactionsProps`

| Prop | Type | Default | What it does |
| --- | --- | --- | --- |
| `emojis` | `readonly string[]` | `['👍', '❤️', '😂', '🎉', '😮']` | The usual few. Default `👍 ❤️ 😂 🎉 😮`. |
| `value` | `readonly string[]` | `[]` | Which are on, drawn as pressed. |

#### `EmojiPickerDialProps`

| Prop | Type | Default | What it does |
| --- | --- | --- | --- |
| `emojis` | `readonly string[]` | `['👍', '❤️', '😂', '🎉', '😮']` | The emoji in the ring, from the top round clockwise. Six to ten read best. |
| `size` | `number` | `232` | The ring's width, in pixels. Default `216`. |
| `hint` | `ReactNode` | — | What its middle says before one is pointed at. Default "Pick one". |

## In a Server Component

`EmojiPicker` is a client component. A Server Component cannot read `EmojiPicker.Field` off the import, so import each part by name: `EmojiPickerField`, `EmojiPickerTrigger`, `EmojiPickerContent`, `EmojiPickerSphere`, `EmojiPickerFan`, `EmojiPickerPanel`, `EmojiPickerReactions`, `EmojiPickerDial`.

## Notes

#### Keyboard

The search has focus when the picker opens. With nothing typed, the arrow keys move over the sphere and Enter chooses. With something typed, the up and down arrows step through the matches. The first Escape clears the search and the next closes the picker.

#### Accessibility

The search is a combobox for a listbox of emoji, and the one under the highlight is announced by its name. The categories are a toolbar and the skin tones a radio group.

#### What is drawn

The sphere draws the emoji facing the reader and no others, about a hundred however many there are. The panel holds every emoji in the page and leaves the ones out of view undrawn.

#### The emoji

The set is Unicode's, up to Emoji 15.0, one per person rather than one per gender. Skin tones apply to the emoji that take them, and to the ones used lately. The names and words are English; pass `categories` for another language.

#### Reduced motion

With reduced motion turned on, the sphere goes straight to where it is turned, and a chosen emoji does not fly.

## Example

```tsx
'use client';

import { useState } from 'react';
import { EmojiPicker } from '@/components/panelui/emoji-picker';

export default function EmojiPickerOverview() {
  const [text, setText] = useState('');
  return (
    <div className="flex w-full max-w-sm flex-col items-center gap-3">
      <EmojiPicker onSelect={({ emoji }) => setText((value) => value + emoji)}>
        <EmojiPicker.Sphere />
        <EmojiPicker.Field
          aria-label="Message"
          placeholder="Message"
          value={text}
          onChange={(event) => setText(event.target.value)}
        />
      </EmojiPicker>
    </div>
  );
}
```
