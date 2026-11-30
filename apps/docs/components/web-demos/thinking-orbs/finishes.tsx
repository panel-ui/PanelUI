'use client';

import { useEffect, useState } from 'react';
import { ThinkingOrbs, type ThinkingOrbsFinish, type ThinkingOrbsState } from 'panelui-web/thinking-orbs';

const FINISHES: ThinkingOrbsFinish[] = ['dots', 'links', 'halftone'];
const STATES: ThinkingOrbsState[] = ['thinking', 'searching', 'solving', 'writing'];

export default function ThinkingOrbsFinishes() {
  const [at, setAt] = useState(0);
  useEffect(() => {
    const timer = window.setInterval(() => setAt((value) => (value + 1) % STATES.length), 3200);
    return () => window.clearInterval(timer);
  }, []);
  return (
    <div className="flex flex-wrap items-center justify-center gap-12">
      {FINISHES.map((finish) => (
        <div key={finish} className="flex flex-col items-center gap-4">
          <ThinkingOrbs state={STATES[at]} finish={finish} size={132} />
          <span className="text-xs capitalize text-muted-foreground">{finish}</span>
        </div>
      ))}
    </div>
  );
}
