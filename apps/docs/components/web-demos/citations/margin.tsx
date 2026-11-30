'use client';

import { useEffect, useState } from 'react';
import { MdnLogo, ReactLogo } from '@/components/site-logos';
import { Citations, type CitationSource } from 'panelui-web/citations';
import type { ThinkingOrbsState } from 'panelui-web/thinking-orbs';

const SOURCES: CitationSource[] = [
  {
    id: 'need',
    site: 'React',
    title: 'You Might Not Need an Effect',
    url: 'https://react.dev/learn/you-might-not-need-an-effect',
    icon: <ReactLogo />,
    quote: (
      <>
        What can be worked out from props or state is <mark>calculated during rendering</mark>.
      </>
    ),
  },
  {
    id: 'effect',
    site: 'React reference',
    title: 'useEffect',
    url: 'https://react.dev/reference/react/useEffect',
    icon: <ReactLogo />,
    quote: (
      <>
        After a change, React runs <mark>the cleanup with the old values</mark> first.
      </>
    ),
  },
  {
    id: 'abort',
    site: 'MDN',
    title: 'AbortController',
    url: 'https://developer.mozilla.org/en-US/docs/Web/API/AbortController',
    icon: <MdnLogo />,
    quote: (
      <>
        <mark>abort()</mark> stops a fetch before it has finished.
      </>
    ),
  },
];

/** What is done before there is an answer, and for how long. */
const RUN: { state: ThinkingOrbsState; says: string; lasts: number }[] = [
  { state: 'searching', says: 'Looking through the docs', lasts: 1600 },
  { state: 'reading', says: 'Reading 3 pages', lasts: 1500 },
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

export default function CitationsMargin() {
  const { step, answering } = useRun();
  return (
    <Citations sources={SOURCES} className="max-w-2xl">
      <Citations.Status state={step.state} open={!answering}>
        {step.says}
      </Citations.Status>
      {answering ? (
        <Citations.Margin>
          <Citations.Content stream>
            <p>
              <Citations.Cite source="need">
                A value that follows from props needs no effect. Work it out as you render.
              </Citations.Cite>
            </p>
            <p>
              <Citations.Cite source="effect">
                When you do need one, return a cleanup: React runs it before the next.
              </Citations.Cite>
            </p>
            <p>
              <Citations.Cite source="abort">
                For a fetch, let that cleanup abort the request it started.
              </Citations.Cite>
            </p>
          </Citations.Content>
        </Citations.Margin>
      ) : null}
    </Citations>
  );
}
