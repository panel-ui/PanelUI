# Dialog

Modal dialog with a backdrop and footer actions.

```tsx
import { Dialog } from 'panelui-native';
// Copied into the project with the CLI instead:
// import { Dialog } from '@/components/ui/dialog';
```

### Anatomy

```tsx
<Dialog>
  <Dialog.Trigger>…</Dialog.Trigger>
  <Dialog.Content>
    <Dialog.Title>…</Dialog.Title>
    <Dialog.Description>…</Dialog.Description>
    <Dialog.Footer>
      <Dialog.Close>…</Dialog.Close>
    </Dialog.Footer>
  </Dialog.Content>
</Dialog>
```

### Variants

- **variant** — `plain` *(default)*, `panel`

### Parts

- `Dialog.Trigger` — Clones its child and opens the dialog on press.
- `Dialog.Content` — The dialog surface, rendered in a portal. It is capped at the height of the screen's safe area, and its body scrolls when the content is taller than that.
- `Dialog.Title` — Required for accessibility.
- `Dialog.Description` — Supporting text.
- `Dialog.Footer` — Row of actions, aligned to the trailing edge. It wraps, so two long labels or a large text size put the second action on its own line. Placed directly inside `Dialog.Content`, it stays pinned below the scrolling body. `variant="panel"` draws it as a band instead — a rule across the top, a step darker, and the dialog's own bottom corners, bleeding out through the dialog's padding to reach its edges.
- `Dialog.Close` — Clones its child and closes the dialog on press.

### Props

#### `DialogProps`

| Prop | Type | Default | What it does |
| --- | --- | --- | --- |
| `children` | `ReactNode` | **required** | — |
| `open` | `boolean` | — | Controlled open state. |
| `onOpenChange` | `(open: boolean) => void` | — | — |
| `defaultOpen` | `boolean` | — | Initial state when uncontrolled. |

#### `DialogContentProps`

Extends `ViewProps`.

| Prop | Type | Default | What it does |
| --- | --- | --- | --- |
| `className` | `string` | — | — |
| `dismissible` | `boolean` | `true` | Tap on the backdrop closes the dialog. Default true. |
| `blur` | `boolean` | `false` | Frost the screen behind the dialog instead of dimming it. Uses `expo-blur` when installed and falls back to the dim when it is not, so it is safe to pass either way. Someone who has Reduce Transparency switched on gets an opaque backdrop instead, which is the whole point of the setting. |
| `scrollable` | `boolean` | `true` | Scroll the body when the dialog is taller than the screen. Default true. The dialog is capped at the height of the safe area. Everything except a `Dialog.Footer` placed directly inside `Dialog.Content` scrolls, and the footer stays pinned below it so its actions can always be reached. The spacing between children moves to the scroller's content, so set it with `contentClassName`; `className` still dresses the panel. Turn this off for content that scrolls or drags on its own, such as a wheel picker. |
| `contentClassName` | `string` | — | Classes for the scrolling body's content: spacing and alignment of the children. Default `gap-1.5`. Ignored when `scrollable` is off. |
| `closeLabel` | `string` | `Close dialog` | What screen readers call the backdrop, which closes the dialog. Default "Close dialog". When `dismissible` is off the backdrop is hidden from them instead. |
| `children` | `ReactNode` | — | — |

#### `DialogFooterProps`

Extends `ViewProps, VariantProps<typeof dialogFooterVariants>`.

| Prop | Type | Default | What it does |
| --- | --- | --- | --- |
| `className` | `string` | — | — |

### Example — Uncontrolled, with a trigger

```tsx
<Dialog>
  <Dialog.Trigger>
    <Button variant="outline">Rename</Button>
  </Dialog.Trigger>
  <Dialog.Content>
    <Dialog.Title>Rename project</Dialog.Title>
    <Dialog.Description>This is visible to everyone on the team.</Dialog.Description>
    <Input className="mt-4" defaultValue={project.name} />
    <Dialog.Footer>
      <Dialog.Close>
        <Button variant="ghost">Cancel</Button>
      </Dialog.Close>
      <Button onPress={save}>Save</Button>
    </Dialog.Footer>
  </Dialog.Content>
</Dialog>
```

### Notes

### Focus after closing

On the web, closing returns keyboard focus to the element that had it before the overlay opened. Nested overlays return to the still-open parent first. If that element was removed or disabled while the overlay was open, it is skipped rather than focusing a stale control. Native screen-reader containment remains the platform's `accessibilityViewIsModal` behaviour.

### Long content

A dialog is never taller than the screen's safe area. When its content is taller, everything except the footer scrolls, and the footer stays visible below it.

The footer is only pinned when it is a direct child of `Dialog.Content`. A footer inside another element scrolls with that element.

Because the children sit in a scroller, spacing between them comes from `contentClassName` (default `gap-1.5`). `className` styles the panel itself. Content that scrolls or drags on its own, such as a wheel picker, should set `scrollable={false}`.

### Screen readers

The backdrop is announced as a button labelled with `closeLabel` ("Close dialog" by default; pass your own for other languages). When `dismissible` is off it closes nothing, so it is hidden from screen readers.

### Right-to-left

The dialog follows the `Direction` it is rendered inside, even though it draws in a portal.

---

Full page, with every example: https://panelui.dev/docs/components/dialog
