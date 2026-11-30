'use client';

import { useEffect, useState } from 'react';
import { ChromeLogo, MdnLogo } from '@/components/site-logos';
import { Citations, type CitationSource } from 'panelui-web/citations';
import type { ThinkingOrbsState } from 'panelui-web/thinking-orbs';

const SOURCES: CitationSource[] = [
  {
    id: 'mdn',
    site: 'MDN',
    title: 'View Transition API',
    url: 'https://developer.mozilla.org/en-US/docs/Web/API/View_Transition_API',
    icon: <MdnLogo />,
    kind: 'Summary',
    quote: (
      <>
        <mark>document.startViewTransition()</mark> starts a transition within one page and returns an object that
        stands for it.
      </>
    ),
  },
  {
    id: 'chrome',
    site: 'Chrome for Developers',
    title: 'Smooth transitions with the View Transition API',
    url: 'https://developer.chrome.com/docs/web-platform/view-transitions',
    icon: <ChromeLogo />,
    kind: 'Summary',
    quote: (
      <>
        Transitions within one document are supported <mark>from Chrome 111</mark>, and are driven by CSS animations.
      </>
    ),
  },
];

/** The orb's run before the answer is there: what it says, its shape, and how long it lasts. */
const RUN: { state: ThinkingOrbsState; says: string; lasts: number }[] = [
  { state: 'thinking', says: 'Working out the question', lasts: 1400 },
  { state: 'searching', says: 'Searching the docs', lasts: 1700 },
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

export default function CitationsInline() {
  const step = useRun();
  return (
    <Citations sources={SOURCES} className="max-w-lg">
      <Citations.Status state={step.state}>{step.says}</Citations.Status>
      <Citations.Bubble pending={step.state !== 'done'}>
        <Citations.Content>
          <p>
            <Citations.Cite source="mdn">
              Call <code>document.startViewTransition()</code> with a function that changes the page
            </Citations.Cite>
            <Citations.Citation source="mdn" />, and the browser animates between the two states.{' '}
            <Citations.Cite source="chrome">The motion is CSS, and it works in Chrome from version 111</Citations.Cite>
            <Citations.Citation source={['chrome', 'mdn']} />.
          </p>
        </Citations.Content>
      </Citations.Bubble>
    </Citations>
  );
}
