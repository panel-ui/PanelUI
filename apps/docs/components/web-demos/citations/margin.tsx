'use client';

import { useEffect, useState } from 'react';
import { NodeLogo, TypeScriptLogo } from '@/components/site-logos';
import { Citations, type CitationSource } from 'panelui-web/citations';
import type { ThinkingOrbsState } from 'panelui-web/thinking-orbs';

const SOURCES: CitationSource[] = [
  {
    id: 'node',
    site: 'Node.js',
    title: 'Modules: TypeScript',
    url: 'https://nodejs.org/api/typescript.html',
    icon: <NodeLogo />,
    quote: (
      <>
        TypeScript syntax is <mark>replaced with whitespace</mark>, and no type checking is done.
      </>
    ),
  },
  {
    id: 'typescript',
    site: 'TypeScript',
    title: 'TypeScript 5.8',
    url: 'https://www.typescriptlang.org/docs/handbook/release-notes/typescript-5-8.html',
    icon: <TypeScriptLogo />,
    quote: (
      <>
        <mark>erasableSyntaxOnly</mark> reports constructs that have behaviour at run time.
      </>
    ),
  },
];

/** The orb's run before the answer is there: what it says, its shape, and how long it lasts. */
const RUN: { state: ThinkingOrbsState; says: string; lasts: number }[] = [
  { state: 'reading', says: 'Reading the release notes', lasts: 2000 },
  { state: 'writing', says: 'Writing it up', lasts: 1500 },
  { state: 'done', says: '2 sources', lasts: 0 },
];

function useRun() {
  const [at, setAt] = useState(0);
  useEffect(() => {
    if (at >= RUN.length - 1) return;
    const timer = window.setTimeout(() => setAt(at + 1), RUN[at]!.lasts);
    return () => window.clearTimeout(timer);
  }, [at]);
  return RUN[at]!;
}

export default function CitationsMargin() {
  const step = useRun();
  return (
    <Citations sources={SOURCES} className="max-w-2xl">
      <Citations.Status state={step.state}>{step.says}</Citations.Status>
      <Citations.Margin>
        <Citations.Content>
          <p>
            <Citations.Cite source="node">
              Node runs a .ts file by blanking out its types, without checking them.
            </Citations.Cite>{' '}
            So keep the type check as a step of its own.
          </p>
          <p>
            <Citations.Cite source="typescript">
              Turn on erasableSyntaxOnly to be told about enums and the like before Node is.
            </Citations.Cite>
          </p>
        </Citations.Content>
      </Citations.Margin>
    </Citations>
  );
}
