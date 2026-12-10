'use client';

import { useState } from 'react';
import { ColorPicker, type ColorFormat } from 'panelui-web/color-picker';

export default function ColorPickerFormats() {
  const [color, setColor] = useState('#8b5cf680');
  const [format, setFormat] = useState<ColorFormat>('oklch');
  return (
    <div className="flex flex-col items-center gap-3">
      <ColorPicker value={color} onValueChange={setColor} format={format} onFormatChange={setFormat}>
        <ColorPicker.Panel />
      </ColorPicker>
      <p className="font-mono text-xs text-muted-foreground">{color}</p>
    </div>
  );
}
