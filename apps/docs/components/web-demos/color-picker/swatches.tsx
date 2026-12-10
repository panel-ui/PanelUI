'use client';

import { ColorPicker } from 'panelui-web/color-picker';

export default function ColorPickerSwatchesDemo() {
  return (
    <ColorPicker defaultValue="#3b82f6">
      <ColorPicker.Swatches colors={['#ef4444', '#f59e0b', '#10b981', '#3b82f6', '#8b5cf6', '#ec4899', '#262626']}>
        <ColorPicker.More />
      </ColorPicker.Swatches>
      <ColorPicker.Content side="top">
        <ColorPicker.Sphere />
      </ColorPicker.Content>
    </ColorPicker>
  );
}
