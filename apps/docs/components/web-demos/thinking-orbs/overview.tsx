import { ThinkingOrbs, type ThinkingOrbsState } from 'panelui-web/thinking-orbs';

const STATES: { state: ThinkingOrbsState; name: string }[] = [
  { state: 'thinking', name: 'Thinking' },
  { state: 'searching', name: 'Searching' },
  { state: 'reading', name: 'Reading' },
  { state: 'writing', name: 'Writing' },
  { state: 'solving', name: 'Solving' },
  { state: 'listening', name: 'Listening' },
  { state: 'waiting', name: 'Waiting' },
  { state: 'done', name: 'Done' },
  { state: 'error', name: 'Error' },
  { state: 'idle', name: 'Idle' },
];

export default function ThinkingOrbsOverview() {
  return (
    <div className="grid grid-cols-2 gap-x-10 gap-y-10 sm:grid-cols-5">
      {STATES.map(({ state, name }) => (
        <div key={state} className="flex flex-col items-center gap-3">
          <ThinkingOrbs state={state} size={84} />
          <span className="text-xs text-muted-foreground">{name}</span>
        </div>
      ))}
    </div>
  );
}
