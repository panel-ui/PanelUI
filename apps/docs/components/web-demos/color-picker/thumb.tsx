import { ColorPicker } from 'panelui-web/color-picker';

export default function ColorPickerThumb() {
  return (
    <ColorPicker defaultValue="#3b82f6">
      <ColorPicker.Swatches colors={['#ef4444', '#f59e0b', '#3b82f6', '#8b5cf6']} />
    </ColorPicker>
  );
}
