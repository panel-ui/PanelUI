import { TimePicker } from 'panelui-web/time-picker';

export default function TimePickerThumb() {
  return (
    <TimePicker defaultValue="09:40">
      <TimePicker.Wheel />
    </TimePicker>
  );
}
