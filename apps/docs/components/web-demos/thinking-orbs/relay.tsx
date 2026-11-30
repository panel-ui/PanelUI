'use client';

import { useEffect, useState } from 'react';
import { ThinkingOrbs, type ThinkingOrbsAgent } from 'panelui-web/thinking-orbs';

const ORDER = ['plan', 'search', 'write', 'review', 'write'];

const NOTES: Record<string, string> = {
  plan: 'Splits the question',
  search: 'Finds the passages',
  write: 'Drafts the answer',
  review: 'Checks every claim',
};

const AGENTS: ThinkingOrbsAgent[] = [
  { value: 'plan', label: 'Planner', note: NOTES.plan, state: 'thinking' },
  { value: 'search', label: 'Researcher', note: NOTES.search, state: 'searching' },
  { value: 'write', label: 'Writer', note: NOTES.write, state: 'writing' },
  { value: 'review', label: 'Reviewer', note: NOTES.review, state: 'solving' },
];

export default function ThinkingOrbsRelayDemo() {
  const [at, setAt] = useState(0);
  useEffect(() => {
    const timer = window.setTimeout(() => setAt((at + 1) % ORDER.length), 3600);
    return () => window.clearTimeout(timer);
  }, [at]);
  return <ThinkingOrbs.Relay className="max-w-xl" agents={AGENTS} value={ORDER[at]!} size={88} label="Answering" />;
}
