'use client';

import { useState } from 'react';
import { DatePicker, type DateValue } from 'panelui-web/date-picker';

export default function DatePickerOverview() {
  const [date, setDate] = useState<DateValue>(new Date(2026, 11, 18));
  return (
    <DatePicker value={date} onValueChange={setDate} today={new Date(2026, 11, 10)}>
      <DatePicker.Sphere />
    </DatePicker>
  );
}
