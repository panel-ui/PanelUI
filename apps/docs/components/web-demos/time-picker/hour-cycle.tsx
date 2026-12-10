'use client';

import { useState } from 'react';
import { TimePicker } from 'panelui-web/time-picker';

export default function TimePickerHourCycle() {
  const [time, setTime] = useState('18:30');
  return (
    <TimePicker hourCycle={24} value={time} onValueChange={setTime} now={new Date(2026, 11, 18, 9, 20)}>
      <TimePicker.Sphere />
    </TimePicker>
  );
}
