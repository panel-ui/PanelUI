'use client';

import { TimePicker } from 'panelui-web/time-picker';

export default function TimePickerWheelDemo() {
  return (
    <TimePicker defaultValue="09:40">
      <TimePicker.Wheel />
    </TimePicker>
  );
}
