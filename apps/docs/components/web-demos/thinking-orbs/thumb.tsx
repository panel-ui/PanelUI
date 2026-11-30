import { ThinkingOrbs } from 'panelui-web/thinking-orbs';

export default function ThinkingOrbsThumb() {
  return (
    <div className="flex items-center gap-6">
      <ThinkingOrbs state="searching" size={64} />
      <ThinkingOrbs state="solving" size={64} />
      <ThinkingOrbs state="thinking" finish="halftone" size={64} />
    </div>
  );
}
