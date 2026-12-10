'use client';

import { useState } from 'react';
import { ColorPicker } from 'panelui-web/color-picker';

export default function ColorPickerField() {
  const [color, setColor] = useState('#10b981');
  return (
    <div className="w-full max-w-72">
      <ColorPicker value={color} onValueChange={setColor}>
        <ColorPicker.Field>
          <ColorPicker.Trigger />
        </ColorPicker.Field>
        <ColorPicker.Content>
          <ColorPicker.Sphere />
        </ColorPicker.Content>
      </ColorPicker>
    </div>
  );
}
