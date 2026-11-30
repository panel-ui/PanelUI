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
  },
  {
    id: 'typescript',
    site: 'TypeScript',
    title: 'TypeScript 5.8 release notes',
    url: 'https://www.typescriptlang.org/docs/handbook/release-notes/typescript-5-8.html',
    icon: <TypeScriptLogo />,
  },
];

/** What is done before there is an answer, and for how long. */
const RUN: { state: ThinkingOrbsState; says: string; lasts: number }[] = [
  { state: 'thinking', says: 'Thinking', lasts: 1200 },
  { state: 'reading', says: 'Reading the release notes', lasts: 1700 },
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

export default function CitationsFlip() {
  const { step, answering } = useRun();
  return (
    <Citations sources={SOURCES} className="max-w-md">
      <Citations.Status state={step.state} open={!answering}>
        {step.says}
      </Citations.Status>
      {answering ? (
        <Citations.Flip>
          <Citations.Content stream>
            <p>
              <Citations.Cite source="node">
                Node runs a TypeScript file by putting spaces where its types were. It does not check them.
              </Citations.Cite>{' '}
              <Citations.Cite source="typescript">
                Turn on erasableSyntaxOnly and the compiler reports what Node cannot run, such as enums.
              </Citations.Cite>
            </p>
          </Citations.Content>
        </Citations.Flip>
      ) : null}
    </Citations>
  );
}
