# Contributing to PanelUI

Thanks for taking the time to contribute. This document covers how the repository is laid out,
what a change is expected to include, and how to get a pull request merged.

By participating you agree to abide by the [Code of Conduct](CODE_OF_CONDUCT.md).

## Before you start

- **Bug fix?** Go ahead: open a [bug report](https://github.com/panel-ui/PanelUI/issues/new?template=bug_report.yml)
  and send the fix.
- **New component, or a change to an existing API?** Open an issue or a
  [discussion](https://github.com/panel-ui/PanelUI/discussions) first. PanelUI aims at one
  coherent visual language across the full component catalogue, and the design conversation is much cheaper
  before the code than after it.
- **Documentation or a typo?** Straight to a pull request.
- **A question?** Ask it in [Discussions](https://github.com/panel-ui/PanelUI/discussions).

### What every report and pull request needs

A maintainer reads each one, so it has to say enough to act on:

1. **The problem.** What goes wrong, or what cannot be done, and for whom. One problem each.
2. **That it is in PanelUI.** The cause is in this repository, not in an app that uses it, its theme
   or another package. Try the component on its own in a new project before you report it.
3. **Where it is.** The component, and the file and line if you looked. It should still be there on
   the current `main`, not only in the version you have installed.
4. **How to see it.** A reproduction that you have run yourself, or for a pull request, what you ran
   and on which platforms.
5. **Whether AI was used.** See below.

The issue forms and the pull request template ask for all five.

### Using AI

You can use AI to find a problem, write code or translate a report. Say so when you do:

- In an issue, answer the question *Was AI used?*
- In a pull request, tick *AI was used* and name the tool and what it did.

Either one adds the **`AI-used`** label, within the hour for a pull request. The label tells the reviewer where to look harder. It does
not lower a contribution's priority, and a maintainer reviews it personally, as with any other.

What we ask of you is the same as for code you typed:

- **Read all of it before you send it**, and remove what does not belong.
- **Run it.** Do not report a bug you have not seen happen, or tick a test you did not do.
- **Be able to answer questions about it** in your own words during review.

If you find out later that something was written with AI, edit the description and the label follows.
Leaving it out on purpose is a reason to close a contribution. Using AI is not.

### What gets closed

These may be closed without a full review:

- Required answers left empty, or filled with text that says nothing.
- A bug that does not happen on the current version, or that comes from another package.
- Code quoted as PanelUI's that is not in the repository.
- Several issues or pull requests sent at once with the same generated text.
- Changes with no problem behind them: reformatting, reworded comments, renamed variables.
- Advertising, or requests to add a link, a badge or a listing for another project.

If yours was closed for missing information, add it and say so in a comment, and it will be reopened.
Advertising and repeated spam are not reopened.

## Getting set up

Requires **Node 20+** and npm. The repo is an npm-workspaces monorepo, so install once at the root.

```sh
git clone https://github.com/panel-ui/PanelUI.git
cd PanelUI
npm install
```

| Command | What it does |
| --- | --- |
| `npm run example` | Start the Expo showcase app |
| `npm test` | Discover and run every repository contract test |
| `npm run typecheck` | Typecheck every workspace |
| `npm run build` | Build the library with `react-native-builder-bob` |
| `npm run performance:example` | Production-export the Android showcase and check its bundle budget |
| `npm run docs` | Start the documentation site |
| `npm run docs:generate --workspace=docs` | Regenerate the docs pages and the CLI registry |

The example and docs workspaces resolve `panelui-native` directly from `packages/panelui/src`.
That keeps local typechecks and development on the current source even when the ignored `lib/`
publish output is missing or was built from an older commit. Run `npm run build` when validating
the package that will be published; a normal workspace typecheck does not require it.

### Where things live

```
packages/panelui   the app library: pure TypeScript, no native code (npm: panelui-native)
packages/web       the web library (npm: panelui-web)
packages/cli       copies a component's source into a project (npm: panelui-cli)
apps/example       Expo Router showcase, one live demo per component
apps/docs          documentation site and landing page (panelui.dev)
```

## Conventions

These are not style preferences; the build enforces most of them.

**One folder per component.** `packages/panelui/src/components/<name>/index.tsx`, exported from
`src/index.ts` — the component and every public type, in the alphabetical position.

**Animations run on the UI thread.** Reanimated 4 only. The React Native `Animated` API is not
used anywhere in this library and should not be introduced.

**Variants are computed once.** `tv()` objects live at module scope, never inside render. A
variant belongs to the part it configures — if an option only applies to `Foo.Item`, express it as
a lookup rather than a `tv()` variant on the root, or the docs generator will document it as
something you can pass to `<Foo>`.

**No hardcoded colours.** Everything resolves through the semantic tokens in
`packages/panelui/theme.css`. A dynamic colour comes from `useCSSVariable`, with a literal only as
a fallback.

**Accessibility is part of the component.** Interactive parts wire up `accessibilityRole`, mirror
their state through `accessibilityState`, and label anything that is not self-describing.

**Forward consumer props before props the component owns.** A later JSX spread can silently
replace internal handlers, disabled state, roles, state, or layout. Compound controls with these
boundaries belong in `scripts/owned-props.json`; `npm test` parses their TSX and requires every
inventoried prop after the consumer spread. Compose consumer callbacks explicitly when both must
run rather than surrendering the internal boundary.

**Every component takes `className`.** It is how a consumer restyles anything.

**Overlays mount lazily** through `Portal` and unmount after their exit animation.

**Compound components** are assembled with `Object.assign` — `Card.Header`, `Dialog.Content`.

### React Native has two rules that catch people out

- A bare string is only legal inside a `<Text>`. Dropping one into a `<View>` throws
  *"Text strings must be rendered within a `<Text>` component"*. The `textChildren` helper in
  `src/primitives/text.tsx` wraps bare strings for you; most compound parts already use it.
- A `<View>` inside a `<Text>` breaks the line around it. Anything meant to sit inline — a bolded
  run, inline code — has to be a `<Text>`.

## Documentation is part of the change

**A component change is not complete until its documentation page is updated in the same commit.**

The MDX pages are generated. Do not edit `apps/docs/content/docs/**` by hand — the next
regeneration will overwrite it. Edit these files in `apps/docs/scripts` instead:

| For | Name, summary and options | Usage, parts, examples and notes |
| --- | --- | --- |
| `panelui-native` | `meta.json` | `usage/<slug>.json` |
| `panelui-web` | `web-meta.json` | `web-usage/<slug>.json` |

[`apps/docs/scripts/README.md`](apps/docs/scripts/README.md) says what each key becomes. For a new
component, set `addedIn` to the next version. Leave `updatedIn` alone: it is set when the release is
cut.

Then run:

```sh
npm run docs:generate --workspace=docs
```

Props tables are read from the actual TypeScript interfaces and their JSDoc, so the way to fix a
wrong props table is to fix the JSDoc.

The same command rebuilds the CLI registry under `apps/docs/public/r`, which is generated from the
library source and never hand-written. Two consequences:

- **A new relative import** must be resolvable by the builder or it throws. Import from
  `../../primitives`, `../../utils/cn`, `../../icons`, `../../native`, `../<component>` or
  `../hooks/<name>`; anything else needs a mapping added to
  [`apps/docs/scripts/build-registry.mjs`](apps/docs/scripts/build-registry.mjs) first.
- **A new npm dependency** is picked up automatically. Decide whether it is required or optional —
  optional means reached through a lazy `require`/`import` inside a `try`/`catch`, and listed in
  `OPTIONAL` in the builder.

## Adding a component

1. `packages/panelui/src/components/<name>/index.tsx`
2. Export it and its types from `packages/panelui/src/index.ts`
3. New icons → `packages/panelui/src/icons/index.tsx`
4. New tokens → `packages/panelui/theme.css` **and** `apps/docs/app/global.css`, kept in sync
5. A demo entry in `apps/example/src/data/components.tsx`
6. `apps/docs/scripts/meta.json` and `usage/<slug>.json`, then `npm run docs:generate --workspace=docs`
7. The component lists and counts in `README.md`, `packages/panelui/README.md` and
   `apps/docs/content/docs/index.mdx`

A demo that needs the whole screen — a transcript, a map, a long answer — is marked
`fullPage: true` with an `id` and a `description`, so it opens on a route of its own instead of
being squeezed into a section.

## Commits and pull requests

[Conventional Commits](https://www.conventionalcommits.org/), scoped with the component or area
where it helps:

```
feat(table): frame the table and make sorting read as working
fix(calendar): clamp navigation to its bounds
docs(readme): list the AI components
```

`feat`, `fix`, `docs`, `refactor`, `chore`, `test`, `perf`, `build`, `ci`.

Keep a pull request to one logical change. Before you open it:

```sh
npm run typecheck   # must pass
npm test            # must pass; focused `.only` tests are rejected
npm run build       # must pass
```

CI runs these on every pull request, along with the accessibility, docs, template and package-size
checks. On your first pull request a maintainer has to start the run, so it can wait a while before
anything shows.

Fill in the pull request template: it is what the review is against. Link the issue with `Refs #123`
rather than `Closes #123`. An issue is closed once the fix is on npm, not when it is merged.

A maintainer may push a fix to your branch rather than ask for another round. Leave *Allow edits by
maintainers* on for that.

Do **not** bump the version in `packages/panelui/package.json` in a pull request; releases are cut
separately.

## Reporting a security issue

Please do not open a public issue. Use the repository's **Security** tab → *Report a
vulnerability*, which is private and visible only to the maintainers.

## Licence

By contributing you agree that your contributions will be licensed under the
[MIT Licence](LICENSE).
