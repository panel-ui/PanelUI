<!--
Thank you for the pull request.

Keep it to one logical change. Fill in every section above the checklist: a pull request that
leaves them empty may be closed until they are filled in. CONTRIBUTING.md says what we look for.
-->

## The problem

<!--
What goes wrong today, or what cannot be done? Say it so that somebody who has not seen the issue
can follow. Link the issue with "Refs #123". Issues are closed once the fix is on npm, so please do
not use "Closes" or "Fixes".
-->

Refs #

## Where it is in the code

<!--
The file and line on the current `main` that causes it, such as
`packages/panelui/src/components/select/index.tsx:512`. For something new, say which package it goes
in and why it cannot be built from the components already there.
-->

- [ ] The problem is in this repository, not in an app that uses it or in another package
- [ ] I checked that it still happens on the current `main`

## What this changes

<!-- One or two sentences. What is different after this than before it? -->

## AI use

<!--
AI is allowed, and saying so does not count against you. A maintainer reviews every pull request
either way. Ticking the second box adds the "AI-used" label. Tick one.
-->

- [ ] No AI was used
- [ ] AI was used. Tool, and what it did:

<!-- If you ticked the second box, this one is needed too. -->

- [ ] I have read every line of this change, run it myself, and can answer questions about it

## How it was tested

<!--
Which platforms did you run it on, and what did you do? For example: "Ran the example app on iOS,
opened the Table screen and pressed each sortable header."
-->

- [ ] iOS
- [ ] Android
- [ ] Web
- [ ] Light and dark themes

## Screenshots or recording

<!-- For anything visual, before and after. -->

## Type of change

- [ ] Bug fix
- [ ] New component
- [ ] New prop, variant or behaviour on an existing component
- [ ] Breaking change: an existing API is renamed, removed or behaves differently
- [ ] Documentation only
- [ ] Internal: refactor, tooling, CI

## Checklist

- [ ] `npm run typecheck`, `npm test` and `npm run build` pass
- [ ] Commits follow [Conventional Commits](https://www.conventionalcommits.org/)
- [ ] No hardcoded colours: everything resolves through the theme tokens
- [ ] Interactive parts have a role, a state and a name for assistive technology
- [ ] Every new part accepts `className`
- [ ] Native animations use Reanimated on the UI thread, not the React Native `Animated` API

### If this touches a component's API

- [ ] The page's source is updated: `usage/<slug>.json` for the app, or `web-usage/<slug>.json` for
      the web, both in `apps/docs/scripts`
- [ ] `npm run docs:generate --workspace=docs` has been run and the generated files are committed
- [ ] There is a demo, in `apps/example/src/data` or `apps/docs/components/web-demos`

### If this adds a component

- [ ] It was agreed in an issue or a discussion first
- [ ] Exported from the package's `src/index.ts`, with its types
- [ ] Listed in `README.md` and the package's own `README.md`, with the counts updated

## Notes for the reviewer

<!-- Anything you are unsure about, or a part of the change worth reading first. -->
