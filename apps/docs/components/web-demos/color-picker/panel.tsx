'use client';

import { ColorPicker } from 'panelui-web/color-picker';

export default function ColorPickerPanelDemo() {
  return (
    <ColorPicker defaultValue="#3b82f6">
      <ColorPicker.Panel />
    </ColorPicker>
  );
}
