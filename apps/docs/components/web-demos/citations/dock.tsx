'use client';

import { useEffect, useState } from 'react';
import { ArxivLogo, GitHubLogo, WikipediaLogo } from '@/components/site-logos';
import { Citations, type CitationSource } from 'panelui-web/citations';
import type { ThinkingOrbsState } from 'panelui-web/thinking-orbs';

const SOURCES: CitationSource[] = [
  {
    id: 'arxiv',
    site: 'arXiv',
    title: 'Attention Is All You Need',
    url: 'https://arxiv.org/abs/1706.03762',
    icon: <ArxivLogo />,
    kind: 'Summary',
    quote: (
      <>
        The Transformer is built on attention alone, <mark>without recurrence or convolutions</mark>, and trains in far
        less time.
      </>
    ),
  },
  {
    id: 'wikipedia',
    site: 'Wikipedia',
    title: 'Transformer (deep learning)',
    url: 'https://en.wikipedia.org/wiki/Transformer_(deep_learning)',
    icon: <WikipediaLogo />,
    kind: 'Summary',
    quote: (
      <>
        Because tokens are not processed one at a time, training can be <mark>parallelised across the sequence</mark>.
      </>
    ),
  },
  {
    id: 'github',
    site: 'GitHub',
    title: 'tensorflow/tensor2tensor',
    url: 'https://github.com/tensorflow/tensor2tensor',
    icon: <GitHubLogo />,
    kind: 'Summary',
    quote: (
      <>
        The library is <mark>now deprecated</mark>, and points its users to its successor, Trax.
      </>
    ),
  },
];

/** What is done before there is an answer, and for how long. */
const RUN: { state: ThinkingOrbsState; says: string; lasts: number }[] = [
  { state: 'searching', says: 'Looking for the paper', lasts: 1700 },
  { state: 'reading', says: 'Reading the abstract', lasts: 1500 },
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

export default function CitationsDock() {
  const { step, answering } = useRun();
  return (
    <Citations sources={SOURCES} className="max-w-lg">
      <Citations.Status state={step.state} open={!answering}>
        {step.says}
      </Citations.Status>
      {answering ? (
        <div>
          <Citations.Bubble>
            <Citations.Content stream className="pb-8">
              <p>
                <Citations.Cite source="arxiv">
                  The 2017 paper dropped recurrence and kept only attention.
                </Citations.Cite>{' '}
                <Citations.Cite source="wikipedia">
                  That is what lets training run across a whole sequence at once.
                </Citations.Cite>{' '}
                <Citations.Cite source="github">
                  Its first library is still online, but is deprecated in favour of Trax.
                </Citations.Cite>
              </p>
            </Citations.Content>
          </Citations.Bubble>
          <Citations.Dock />
        </div>
      ) : null}
    </Citations>
  );
}
