'use client';

import { useState } from 'react';
import { TimePicker } from 'panelui-web/time-picker';

export default function TimePickerOverview() {
  const [time, setTime] = useState('09:40');
  return (
    <TimePicker value={time} onValueChange={setTime} now={new Date(2026, 11, 17, 17, 20)}>
      <TimePicker.Sphere />
    </TimePicker>
  );
}
