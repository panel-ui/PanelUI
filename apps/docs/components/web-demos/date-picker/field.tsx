'use client';

import { useState } from 'react';
import { DatePicker, type DateValue } from 'panelui-web/date-picker';

export default function DatePickerFieldDemo() {
  const [date, setDate] = useState<DateValue>(null);
  return (
    <div className="w-full max-w-72">
      <DatePicker value={date} onValueChange={setDate}>
        <DatePicker.Field placeholder="Pick a date">
          <DatePicker.Trigger />
        </DatePicker.Field>
        <DatePicker.Content>
          <DatePicker.Sphere />
        </DatePicker.Content>
      </DatePicker>
    </div>
  );
}
