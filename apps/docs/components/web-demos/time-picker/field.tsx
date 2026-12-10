'use client';

import { useState } from 'react';
import { TimePicker } from 'panelui-web/time-picker';

export default function TimePickerFieldDemo() {
  const [time, setTime] = useState('09:40');
  return (
    <div className="w-full max-w-72">
      <TimePicker value={time} onValueChange={setTime}>
        <TimePicker.Field>
          <TimePicker.Trigger />
        </TimePicker.Field>
        <TimePicker.Content>
          <TimePicker.Sphere />
        </TimePicker.Content>
      </TimePicker>
    </div>
  );
}
