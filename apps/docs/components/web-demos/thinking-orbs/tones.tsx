import { ThinkingOrbs } from 'panelui-web/thinking-orbs';

export default function ThinkingOrbsTones() {
  return (
    <div className="flex flex-wrap items-center justify-center gap-10">
      <ThinkingOrbs state="thinking" size={72} tone="current" className="text-muted-foreground" />
      <ThinkingOrbs state="thinking" size={72} tone="info" />
      <ThinkingOrbs state="thinking" size={72} tone="success" />
      <ThinkingOrbs state="thinking" size={72} tone="warning" />
      <ThinkingOrbs state="thinking" size={72} tone="destructive" />
    </div>
  );
}
