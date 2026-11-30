'use client';

import { useEffect, useState } from 'react';
import { ThinkingOrbs, type ThinkingOrbsState } from 'panelui-web/thinking-orbs';

const RUN: { state: ThinkingOrbsState; says: string }[] = [
  { state: 'listening', says: 'Listening' },
  { state: 'thinking', says: 'Thinking about the question' },
  { state: 'searching', says: 'Searching the changelog' },
  { state: 'reading', says: 'Reading 6 release notes' },
  { state: 'solving', says: 'Finding what broke the build' },
  { state: 'writing', says: 'Writing the fix' },
  { state: 'waiting', says: 'Waiting for your approval' },
  { state: 'done', says: 'Merged to main' },
];

export default function ThinkingOrbsMorph() {
  const [at, setAt] = useState(0);
  useEffect(() => {
    const timer = window.setTimeout(() => setAt((at + 1) % RUN.length), 2600);
    return () => window.clearTimeout(timer);
  }, [at]);
  const step = RUN[at]!;
  return (
    <ThinkingOrbs state={step.state} size={148} className="flex-col gap-5">
      <ThinkingOrbs.Label className="w-72 text-center">{step.says}</ThinkingOrbs.Label>
    </ThinkingOrbs>
  );
}
