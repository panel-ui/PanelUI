import { ThinkingOrbs } from 'panelui-web/thinking-orbs';

export default function ThinkingOrbsSizes() {
  return (
    <div className="flex flex-wrap items-center justify-center gap-8">
      {[16, 20, 24, 32, 48, 72, 112].map((size) => (
        <ThinkingOrbs key={size} state="searching" size={size} />
      ))}
    </div>
  );
}
