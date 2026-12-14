# Micro

A status pill that stays on screen and opens in place to show a task's details.

```tsx
import { Micro } from 'panelui-native';
// Copied into the project with the CLI instead:
// import { Micro } from '@/components/ui/micro';
```

### Anatomy

```tsx
<Micro>
  <Micro.Summary />
  <Micro.Content>
    <Micro.Progress />
    <Micro.Description />
    <Micro.Actions>
      <Micro.Action />
    </Micro.Actions>
  </Micro.Content>
</Micro>
```

### Variants

- **tone** — `default` *(default)*, `info`, `success`, `warning`, `destructive`

### Parts

- `Micro.Summary`
- `Micro.Content`
- `Micro.Description`
- `Micro.Progress`
- `Micro.Actions`
- `Micro.Action`

### Props

#### `MicroProps`

Extends `Omit<ViewProps, 'children'>`.

| Prop | Type | Default | What it does |
| --- | --- | --- | --- |
| `className` | `string` | — | — |
| `visible` | `boolean` | `true` | Whether it is on screen. It springs in and out as this changes. Default `true`. |
| `expanded` | `boolean` | — | Whether the details are open, when the app holds it. |
| `defaultExpanded` | `boolean` | `false` | Whether the details start open, when the app does not hold it. Default `false`. |
| `onExpandedChange` | `(expanded: boolean) => void` | — | Called with the new state when the summary is pressed or an action closes it. |
| `tone` | `MicroTone` | `default` | What the state means: colours the summary's icon and the progress fill. `default` uses the text colour and the primary fill. |
| `placement` | `MicroPlacement` | `top` | The edge it floats at. Ignored when `floating` is `false`. Default `top`. |
| `floating` | `boolean` | `true` | Float over the screen in a portal, inside the safe area. Pass `false` to lay it out where it is written, such as in a header. Default `true`. |
| `offset` | `number` | `12` | Extra distance from the edge, in points, on top of the safe area. Default `12`. |
| `children` | `ReactNode` | — | — |

#### `MicroSummaryProps`

Extends `Omit<ViewProps, 'children'>`.

| Prop | Type | Default | What it does |
| --- | --- | --- | --- |
| `className` | `string` | — | — |
| `icon` | `ReactNode` | — | A glyph or a spinner at the start. PanelUI icons take the tone's colour. |
| `label` | `ReactNode` | — | What the task is doing now: "Sending report", "Saved on this phone". |
| `detail` | `ReactNode` | — | A short reading at the end: "68%", "3 left". |
| `accessibilityHint` | `string` | — | What a screen reader says pressing it does. Defaults to "Shows details" or "Hides details"; pass your own in an app that is not in English. |
| `announce` | `boolean` | `true` | Announce a new string `label` to a screen reader as it changes. Default `true`. |
| `children` | `ReactNode` | — | Replaces the icon, label and detail when none of them fits. |

#### `MicroContentProps`

Extends `ViewProps`.

| Prop | Type | Default | What it does |
| --- | --- | --- | --- |
| `className` | `string` | — | — |
| `children` | `ReactNode` | — | — |

#### `MicroProgressProps`

Extends `Omit<ViewProps, 'children'>`.

| Prop | Type | Default | What it does |
| --- | --- | --- | --- |
| `className` | `string` | — | — |
| `value` | `number` | **required** | How much is done, from `0` to `max`. |
| `max` | `number` | `100` | What `value` counts up to. Default `100`. |
| `accessibilityLabel` | `string` | `Progress` | What a screen reader calls it. Default "Progress". |

#### `MicroActionsProps`

Extends `ViewProps`.

| Prop | Type | Default | What it does |
| --- | --- | --- | --- |
| `className` | `string` | — | — |
| `children` | `ReactNode` | — | — |

#### `MicroActionProps`

Extends `ButtonProps`.

| Prop | Type | Default | What it does |
| --- | --- | --- | --- |
| `collapse` | `boolean` | `true` | Close the details after the press, so the reader can carry on. Default `true`. |

### Example — A task that changes state

Keep the same Micro mounted and swap its summary and tone as the task moves. The pill resizes in place.

```tsx
<Micro tone={offline ? 'warning' : 'info'} expanded={expanded} onExpandedChange={setExpanded}>
  <Micro.Summary
    icon={offline ? <ClockIcon /> : <Spinner size="sm" />}
    label={offline ? 'Saved on this phone' : 'Sending report'}
    detail={`${sent}/${total}`}
  />
  <Micro.Content>
    <Micro.Progress value={sent} max={total} />
    <Micro.Description>
      {offline ? 'It sends on its own when you are back online.' : `${sent} of ${total} photos sent`}
    </Micro.Description>
  </Micro.Content>
</Micro>
```

### Notes

### Floating

A floating Micro renders through the portal that `PanelUIProvider` mounts, so it sits above the screen's content and above navigation headers. Only the pill takes touches; the rest of the screen stays usable. `offset` adds distance from the edge on top of the safe-area inset.

Put it in the screen that owns the task, or in a layout above your screens if the task should stay visible while the reader navigates.

### Tones

`tone` colours the summary icon and the progress fill: `info` for work in progress, `warning` for work waiting, `destructive` for a failure and `success` when it is done. `default` uses the text colour and the primary fill. PanelUI icons pick the tone up on their own; another icon needs the colour passed to it.

### Accessibility

The summary is a button that reports whether the pill is expanded, with a hint of "Shows details" or "Hides details". Pass `accessibilityHint` in an app that is not in English. When a string `label` changes, it is announced, so a screen-reader user hears the task move without looking for the pill; pass `announce={false}` to turn that off. `Micro.Progress` is a progress bar with its value and `max`.

With reduced motion on, the pill fades in and out and changes size without the spring.

---

Full page, with every example: https://panelui.dev/docs/components/micro
