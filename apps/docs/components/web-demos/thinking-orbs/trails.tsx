import { ThinkingOrbs, type ThinkingOrbsState } from 'panelui-web/thinking-orbs';

const STATES: ThinkingOrbsState[] = ['thinking', 'searching', 'writing', 'listening'];

export default function ThinkingOrbsTrails() {
  return (
    <div className="grid grid-cols-2 gap-x-12 gap-y-8 sm:grid-cols-4">
      {STATES.map((state) => (
        <div key={state} className="flex flex-col items-center gap-3">
          <ThinkingOrbs state={state} finish="trails" size={120} />
          <span className="text-xs capitalize text-muted-foreground">{state}</span>
        </div>
      ))}
    </div>
  );
}
