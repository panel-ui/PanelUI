'use client';

import { DatePicker } from 'panelui-web/date-picker';

const today = new Date(2026, 11, 10);

export default function DatePickerPanelDemo() {
  return (
    <DatePicker defaultValue={new Date(2026, 11, 18)} today={today}>
      <DatePicker.Panel
        presets={[
          { label: 'Today', value: today },
          { label: 'Tomorrow', value: new Date(2026, 11, 11) },
          { label: 'Next week', value: new Date(2026, 11, 17) },
        ]}
      />
    </DatePicker>
  );
}
