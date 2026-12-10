'use client';

import { TimePicker } from 'panelui-web/time-picker';

const taken = new Set(['08:30', '10:00']);

export default function TimePickerFanDemo() {
  return (
    <TimePicker
      defaultValue="09:00"
      step={15}
      isDisabled={(time) => taken.has(time)}
      now={new Date(2026, 11, 18, 7, 30)}
    >
      <TimePicker.Fan />
    </TimePicker>
  );
}
