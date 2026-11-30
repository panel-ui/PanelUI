# Thinking Orbs

A swarm of dots that takes a different shape for each thing an agent is doing.

```tsx
import { ThinkingOrbs } from "@/components/panelui/thinking-orbs"
```

From npm the path is `panelui-web/thinking-orbs`. Install with `npx shadcn@latest add @panelui/thinking-orbs`.

## When to use it

Use it beside an assistant's answer, in a composer or on a voice screen, to say what the assistant is doing while there is nothing to read yet. Each state is a shape: a globe with a beam going round it for a search, lines on a drum for reading, two strands for writing, a cube turning its slices for working something out.

The dots are the same ones in every state. Change `state` and they pour from one shape into the next.

It says what kind of work is being done and not how far along it is. Where the share done is known, show that too. For a button or a field that is busy, [Spinner](/docs/web/components/spinner) is smaller and plainer.

## Usage

```tsx
<ThinkingOrbs state="searching" />

<ThinkingOrbs state="reading" size={24}>
  <ThinkingOrbs.Label>Reading 6 release notes</ThinkingOrbs.Label>
</ThinkingOrbs>
```

## Parts

```tsx
<ThinkingOrbs>
  <ThinkingOrbs.Label />
</ThinkingOrbs>

<ThinkingOrbs.Relay />
```

- `ThinkingOrbs.Label` — What is being done, in words, beside the orb. New words roll in as the old ones roll out, and a highlight sweeps along them while there is work going on. Without text it is the state's own name.
- `ThinkingOrbs.Relay` — Several agents' orbs in a row, one of them at work. When `value` changes, dots leave the first orb, cross in an arc and join the next.

## Props

Every part also takes the props of the element it renders, and a `className`.

#### `ThinkingOrbsProps`

| Prop | Type | Default | What it does |
| --- | --- | --- | --- |
| `state` | `ThinkingOrbsState` | `'thinking'` | What is being done, which is the shape the swarm takes. Default `thinking`. |
| `size` | `number` | `40` | The orb's width and height in pixels, from 16 up. Default `40`. |
| `finish` | `ThinkingOrbsFinish` | `'dots'` | `dots`, `links` between the near ones, `halftone`, printed through a screen, `trails`, which draw the way each has come, or `glyphs`, typed out in characters. Default `dots`. |
| `tone` | `ThinkingOrbsTone` | `'auto'` | Its colour. `auto` is the text colour, with `done`, `error` and `waiting` in their own roles; `current` is the text colour throughout; the others are that role throughout. Default `auto`. |
| `level` | `number \| { current: number }` | `0.5` | How loud, from 0 to 1, for `listening`. Pass a ref to change it on every frame without rendering. Default `0.5`. |
| `speed` | `number` | `1` | How fast it moves: `2` is twice as fast. Default `1`. |
| `count` | `number` | — | How many dots it is made of. Worked out from `size` when left out. |
| `interactive` | `boolean` | `size >= 40` | Whether the dots lean away from the pointer. Default `true` from 40 pixels up. |
| `label` | `string` | — | What a screen reader says when there is no `ThinkingOrbs.Label`. Default the state's name: "Searching". |

#### `ThinkingOrbsLabelProps`

| Prop | Type | Default | What it does |
| --- | --- | --- | --- |
| `shimmer` | `boolean` | — | Whether a highlight sweeps along it. Default on while something is being worked on. |

#### `ThinkingOrbsRelayProps`

| Prop | Type | Default | What it does |
| --- | --- | --- | --- |
| `agents` | `readonly ThinkingOrbsAgent[]` | **required** | The agents, in the order they stand. |
| `value` | `string` | **required** | The `value` of the one that has the work. Change it and the work streams across. |
| `size` | `number` | `64` | Each orb's width and height in pixels, or less where the row has no room for it. Default `64`. |
| `finish` | `ThinkingOrbsFinish` | `'dots'` | How the orbs are drawn. `trails` is drawn as `dots` here. Default `dots`. |
| `label` | `string` | `'Agents'` | What a screen reader calls the row. Default "Agents". |

## In a Server Component

`ThinkingOrbs` is a client component. A Server Component cannot read `ThinkingOrbs.Label` off the import, so import each part by name: `ThinkingOrbsLabel`, `ThinkingOrbsRelay`.

## Notes

#### Accessibility

The orb is a `role="status"`, so a screen reader announces each change. It says the `ThinkingOrbs.Label` when there is one, and otherwise `label`, or the state's own name. The canvas is hidden from it.

#### Reduced motion

With reduced motion turned on, an orb holds a still of its state and changes to the next at once, and a label changes without rolling.

#### Cost

Every orb on the page is drawn from one animation frame, and an orb that is scrolled out of view is not drawn. `links` compares each point with the others, so it is capped at 190 points.

#### The pointer

From 40 pixels up, the dots lean away from the pointer. `interactive={false}` turns that off.

## Example

```tsx
import { ThinkingOrbs, type ThinkingOrbsState } from '@/components/panelui/thinking-orbs';

const STATES: { state: ThinkingOrbsState; name: string }[] = [
  { state: 'thinking', name: 'Thinking' },
  { state: 'searching', name: 'Searching' },
  { state: 'reading', name: 'Reading' },
  { state: 'writing', name: 'Writing' },
  { state: 'solving', name: 'Solving' },
  { state: 'listening', name: 'Listening' },
  { state: 'waiting', name: 'Waiting' },
  { state: 'done', name: 'Done' },
  { state: 'error', name: 'Error' },
  { state: 'idle', name: 'Idle' },
];

export default function ThinkingOrbsOverview() {
  return (
    <div className="grid grid-cols-2 gap-x-10 gap-y-10 sm:grid-cols-5">
      {STATES.map(({ state, name }) => (
        <div key={state} className="flex flex-col items-center gap-3">
          <ThinkingOrbs state={state} size={84} />
          <span className="text-xs text-muted-foreground">{name}</span>
        </div>
      ))}
    </div>
  );
}
```
