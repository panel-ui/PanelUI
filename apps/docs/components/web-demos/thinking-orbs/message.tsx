'use client';

import { useEffect, useState } from 'react';
import { Message } from 'panelui-web/message';
import { ThinkingOrbs, type ThinkingOrbsState } from 'panelui-web/thinking-orbs';

const STEPS: { state: ThinkingOrbsState; says: string }[] = [
  { state: 'thinking', says: 'Working out what you mean' },
  { state: 'searching', says: 'Looking through your calendar' },
  { state: 'writing', says: 'Writing it up' },
  { state: 'done', says: 'Moved to Thursday' },
];

export default function ThinkingOrbsMessage() {
  const [at, setAt] = useState(0);
  useEffect(() => {
    const timer = window.setTimeout(() => setAt((at + 1) % STEPS.length), at === STEPS.length - 1 ? 4200 : 2400);
    return () => window.clearTimeout(timer);
  }, [at]);
  const step = STEPS[at]!;
  return (
    <div className="flex w-full max-w-md flex-col gap-5">
      <Message from="user">
        <Message.Content>
          <Message.Bubble>
            <Message.BubbleContent>Find an hour this week for the design review.</Message.BubbleContent>
          </Message.Bubble>
        </Message.Content>
      </Message>
      <ThinkingOrbs state={step.state} size={28}>
        <ThinkingOrbs.Label>{step.says}</ThinkingOrbs.Label>
      </ThinkingOrbs>
    </div>
  );
}
