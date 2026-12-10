'use client';

import { useState } from 'react';
import { DatePicker, type DateValue } from 'panelui-web/date-picker';

export default function DatePickerRange() {
  const [stay, setStay] = useState<DateValue>({ from: new Date(2026, 11, 18), to: new Date(2026, 11, 23) });
  return (
    <DatePicker mode="range" value={stay} onValueChange={setStay} today={new Date(2026, 11, 10)}>
      <DatePicker.Sphere />
    </DatePicker>
  );
}
