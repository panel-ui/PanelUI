'use client';

import { useEffect, useState } from 'react';
import { NasaLogo, WikipediaLogo } from '@/components/site-logos';
import { Citations, type CitationSource } from 'panelui-web/citations';
import type { ThinkingOrbsState } from 'panelui-web/thinking-orbs';

const SOURCES: CitationSource[] = [
  {
    id: 'nasa',
    site: 'NASA Space Place',
    title: 'What is an aurora?',
    url: 'https://spaceplace.nasa.gov/aurora/en/',
    icon: <NasaLogo />,
  },
  {
    id: 'wikipedia',
    site: 'Wikipedia',
    title: 'Aurora',
    url: 'https://en.wikipedia.org/wiki/Aurora',
    icon: <WikipediaLogo />,
  },
];

/** The orb's run before the answer is there: what it says, its shape, and how long it lasts. */
const RUN: { state: ThinkingOrbsState; says: string; lasts: number }[] = [
  { state: 'thinking', says: 'Thinking', lasts: 1300 },
  { state: 'searching', says: 'Checking two sources', lasts: 1900 },
  { state: 'done', says: 'Both agree', lasts: 0 },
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

export default function CitationsFlip() {
  const step = useRun();
  return (
    <Citations sources={SOURCES} className="max-w-md">
      <Citations.Status state={step.state}>{step.says}</Citations.Status>
      <Citations.Flip>
        <Citations.Content>
          <p>
            <Citations.Cite source="nasa">
              Oxygen glows green and red, and nitrogen blue and purple, when particles from the Sun reach the air above
              the poles.
            </Citations.Cite>{' '}
            <Citations.Cite source="wikipedia">
              Green is the one seen most often: lower down it outshines the red, and eyes are most sensitive to it.
            </Citations.Cite>
          </p>
        </Citations.Content>
      </Citations.Flip>
    </Citations>
  );
}
