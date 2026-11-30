# Citations

An answer with the sites it was taken from at its foot, as their own marks that open into a list.

```tsx
import { Citations } from "@/components/panelui/citations"
```

From npm the path is `panelui-web/citations`. Install with `npx shadcn@latest add @panelui/citations`.

## When to use it

Use it for an assistant's answer that was taken from somewhere, so a reader can see who is being quoted and go and check. The sites' own marks sit at the foot of the bubble, and open into the list of pages.

`stream` on `Citations.Content` brings the answer in a word at a time. `Citations.Status` says what is being done until then, and folds away when it starts.

Give each source an `id` and wrap the sentences taken from it in `Citations.Cite`. Pointing at a source lights its sentences, and the row counts how many it backs.

For an answer with no sources, use [Message](/docs/web/components/message). `Message.Cite`, `Message.Citation` and `Message.Sources` are still there for a conversation that already uses them.

The component draws no logos. Give each source an `icon`, an `<img>` or an `<svg>` that fills a circle; without one it shows the site's first letter. The marks on this page are the sites' own, and an app needs the right to show them.

## Usage

```tsx
const sources = [
  { id: 'git', site: 'Git', title: 'Pro Git: Rebasing', url: 'https://git-scm.com/book/en/v2/Git-Branching-Rebasing', icon: <GitLogo /> },
  { id: 'mdn', site: 'MDN', title: 'View Transition API', url: 'https://developer.mozilla.org/en-US/docs/Web/API/View_Transition_API', icon: <MdnLogo /> },
]

<Citations sources={sources}>
  <Citations.Bubble>
    <Citations.Content stream>
      <p>
        <Citations.Cite source="git">A rebased branch reads as one line.</Citations.Cite>
      </p>
    </Citations.Content>
    <Citations.Tray>Taken from</Citations.Tray>
  </Citations.Bubble>
</Citations>
```

## Parts

```tsx
<Citations>
  <Citations.Status />
  <Citations.Bubble>
    <Citations.Content>
      <Citations.Cite />
      <Citations.Citation />
    </Citations.Content>
    <Citations.Tray />
  </Citations.Bubble>
  <Citations.Dock />
</Citations>

<Citations>
  <Citations.Flip>
    <Citations.Content />
  </Citations.Flip>
</Citations>

<Citations>
  <Citations.Margin>
    <Citations.Content />
  </Citations.Margin>
</Citations>
```

- `Citations.Status` — What is being done before there is an answer, as a [Thinking Orb](/docs/web/components/thinking-orbs) and a line. `state` is the orb's: `searching`, `reading`. Turn `open` off when the answer starts, and it folds away.
- `Citations.Bubble` — The surface the answer is on.
- `Citations.Content` — The answer, set as prose, so rendered Markdown can go straight in. `stream` brings it in a word at a time, and the tray, dock, flip and notes wait for the last one.
- `Citations.Cite` — A sentence taken from a source. `source` is the source's `id`, or several. It is lit while its source is pointed at.
- `Citations.Citation` — A chip after a sentence, with the site's mark and domain. Pointing at it or focusing it opens a card with the passage, and the card pages when `source` names several.
- `Citations.Tray` — A strip at the bubble's foot with the marks piled at its end. Pressed, it rises to the height of the answer, each mark travels to its own row, and the rows scroll when there are more than fit. `early` shows it while the answer is still arriving.
- `Citations.Dock` — The marks in a pill on the bubble's lower edge, after the `Citations.Bubble`. They fan out when the pointer or focus comes to them, and each opens the passage it backs.
- `Citations.Flip` — A bubble with the answer on one side and the sources on the other, which scrolls when there are more than fit. It stands in for `Citations.Bubble`.
- `Citations.Margin` — The answer with a note beside each sentence that has a source, joined to it by a hairline. It stands in for `Citations.Bubble`, and needs 560 pixels; with less, the notes go under the answer.

## Props

Every part also takes the props of the element it renders, and a `className`.

#### `CitationsProviderProps`

| Prop | Type | Default | What it does |
| --- | --- | --- | --- |
| `sources` | `readonly CitationSource[]` | — | Every source, once each. |

#### `CitationsProps`

| Prop | Type | Default | What it does |
| --- | --- | --- | --- |
| `sources` | `readonly CitationSource[]` | **required** | Every source the answer cites, once each, in the order they are listed. |

#### `CitationsStatusProps`

| Prop | Type | Default | What it does |
| --- | --- | --- | --- |
| `state` | `ThinkingOrbsState` | `'searching'` | What is being done, as the orb's shape. Default `searching`. |
| `size` | `number` | `26` | The orb's size in pixels. Default `26`. |
| `open` | `boolean` | `true` | Whether it is there. Turn it off when the answer starts, and it folds away. Default `true`. |

#### `CitationsBubbleProps`

| Prop | Type | Default | What it does |
| --- | --- | --- | --- |
| `setTray` | `(tray: { foot: number; open: boolean; least: number } \| null) => void` | **required** | The tray's, while there is one: the room it keeps at the bubble's foot, and the least the bubble can be. |
| `covered` | `boolean` | **required** | — |

#### `CitationsContentProps`

| Prop | Type | Default | What it does |
| --- | --- | --- | --- |
| `stream` | `boolean` | `false` | Brings the answer in a word at a time. The tray, dock, flip and notes wait for it. Default `false`. |
| `wordDelay` | `number` | `55` | About how long each word takes, in ms. Default `55`. |
| `onStreamEnd` | `() => void` | — | Called when the last word is in. |

#### `CitationsCiteProps`

| Prop | Type | Default | What it does |
| --- | --- | --- | --- |
| `source` | `string \| readonly string[]` | **required** | The id, or ids, of the sources this sentence comes from. |

#### `CitationsCitationProps`

| Prop | Type | Default | What it does |
| --- | --- | --- | --- |
| `source` | `string \| readonly string[]` | — | The id, or ids, of the sources for the sentence before it. |
| `sources` | `readonly CitationSource[]` | — | The sources themselves, where there is no `Citations` round it to find them by id. |
| `delay` | `number` | — | How long the pointer rests on the chip before the card opens, in ms. Default `120`. |

#### `CitationsTrayProps`

| Prop | Type | Default | What it does |
| --- | --- | --- | --- |
| `open` | `boolean` | — | Whether it has risen, when the caller holds it. |
| `defaultOpen` | `boolean` | `false` | Whether it starts risen, when the caller does not hold it. Default `false`. |
| `onOpenChange` | `(open: boolean) => void` | — | Called when it is pressed, or Escape puts it down. |
| `early` | `boolean` | `false` | Shows it while the answer is still arriving, for marks that land as they are found. Default `false`. |

#### `CitationsDockProps`

| Prop | Type | Default | What it does |
| --- | --- | --- | --- |
| `label` | `string` | `'Where this comes from'` | What a screen reader calls the row. Default "Sources". |

#### `CitationsFlipProps`

| Prop | Type | Default | What it does |
| --- | --- | --- | --- |
| `flipped` | `boolean` | — | Whether the sources are showing, when the caller holds it. |
| `defaultFlipped` | `boolean` | `false` | Whether they show to begin with, when the caller does not hold it. Default `false`. |
| `onFlippedChange` | `(flipped: boolean) => void` | — | Called when the bubble is turned over. |
| `label` | `ReactNode` | `'Where this comes from'` | The line beside the marks. Default "Where this comes from". |
| `backLabel` | `ReactNode` | `'Back to the answer'` | The line on the back's way back. Default "Back to the answer". |

#### `CitationsMarginProps`

| Prop | Type | Default | What it does |
| --- | --- | --- | --- |
| `beside` | `boolean` | **required** | — |
| `width` | `number` | **required** | — |
| `height` | `number` | **required** | — |
| `places` | `Record<string, { top: number; from: { x: number; y: number }; to: number }>` | **required** | — |
| `width` | `NOTE_WIDTH,` | **required** | — |
| `top` | `layout.places[source.id]?.top ?? 0,` | **required** | — |
| `visibility` | `layout.places[source.id] ? undefined : 'hidden',` | **required** | — |

## In a Server Component

`Citations` is a client component. A Server Component cannot read `Citations.Status` off the import, so import each part by name: `CitationsStatus`, `CitationsBubble`, `CitationsContent`, `CitationsCite`, `CitationsCitation`, `CitationsTray`, `CitationsDock`, `CitationsFlip`, `CitationsMargin`.

## Notes

#### Accessibility

The tray's button says how many sources there are and which sites they are from, and whether it is open. While it is open the answer under it is out of the tab order, and while it is closed its rows are. Escape closes it and puts focus back on the button. The marks are decoration, and every row is a link.

A chip is a link named "Source:" and the titles. Its card opens on focus as well as on hover.

#### Reduced motion

With reduced motion turned on, the tray, the marks and the flip change at once, and a streamed answer arrives whole.

#### Streaming

`stream` plays back an answer that is already whole. For one still coming from a model, leave it off and render the text as it arrives; the content grows with it.

The content is marked busy until the last word, so a screen reader reads it once.

#### Quoting

`kind` says what the passage is: "Exact quote" for the site's own words, "Summary" for yours. In `quote`, words inside `<mark>` are set in the text's colour and the rest muted, so the part the sentence relies on stands out.

#### Your own layout

`useCitations` returns the sources, which of them are lit and a function to light them, for a part of your own inside `Citations`. `CitationsProvider` is the lighting without the layout.

## Example

```tsx
'use client';

import { useEffect, useState } from 'react';
import { AtlassianLogo, GitHubLogo, GitLogo } from '@/components/site-logos';
import { Citations, type CitationSource } from '@/components/panelui/citations';
import type { ThinkingOrbsState } from '@/components/panelui/thinking-orbs';

const SOURCES: CitationSource[] = [
  {
    id: 'git',
    site: 'Git',
    title: 'Pro Git: Rebasing',
    url: 'https://git-scm.com/book/en/v2/Git-Branching-Rebasing',
    icon: <GitLogo />,
    kind: 'Summary',
    quote: (
      <>
        The result is the same either way, but a rebased branch <mark>reads as a linear history</mark>.
      </>
    ),
  },
  {
    id: 'atlassian',
    site: 'Atlassian',
    title: 'Merging vs. rebasing',
    url: 'https://www.atlassian.com/git/tutorials/merging-vs-rebasing',
    icon: <AtlassianLogo />,
    kind: 'Summary',
    quote: (
      <>
        A merge is <mark>non-destructive</mark>: the existing branches are left as they are.
      </>
    ),
  },
  {
    id: 'github',
    site: 'GitHub Docs',
    title: 'About Git rebase',
    url: 'https://docs.github.com/en/get-started/using-git/about-git-rebase',
    icon: <GitHubLogo />,
    kind: 'Summary',
    quote: (
      <>
        Rebasing commits you have <mark>already pushed</mark> makes things difficult for everyone else using them.
      </>
    ),
  },
];

/** What is done before there is an answer, and for how long. */
const RUN: { state: ThinkingOrbsState; says: string; lasts: number }[] = [
  { state: 'searching', says: 'Searching the web', lasts: 1700 },
  { state: 'reading', says: 'Reading 3 pages', lasts: 1600 },
];

/** The step being done, and whether the answer has started. */
function useRun() {
  const [at, setAt] = useState(0);
  useEffect(() => {
    if (at >= RUN.length) return;
    const timer = window.setTimeout(() => setAt(at + 1), RUN[at]!.lasts);
    return () => window.clearTimeout(timer);
  }, [at]);
  return { step: RUN[Math.min(at, RUN.length - 1)]!, answering: at >= RUN.length };
}

export default function CitationsOverview() {
  const { step, answering } = useRun();
  return (
    <Citations sources={SOURCES} className="max-w-lg">
      <Citations.Status state={step.state} open={!answering}>
        {step.says}
      </Citations.Status>
      {answering ? (
        <Citations.Bubble>
          <Citations.Content stream>
            <p>
              <Citations.Cite source="git">Rebase to keep a branch&apos;s history in one straight line.</Citations.Cite>{' '}
              <Citations.Cite source="atlassian">
                Merge when other people share the branch, because a merge changes nothing that is already there.
              </Citations.Cite>{' '}
              <Citations.Cite source={['github', 'git']}>
                Once commits are pushed and somebody may have built on them, leave them as they are.
              </Citations.Cite>
            </p>
          </Citations.Content>
          <Citations.Tray>Taken from</Citations.Tray>
        </Citations.Bubble>
      ) : null}
    </Citations>
  );
}
```
