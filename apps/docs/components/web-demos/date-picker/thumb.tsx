import { DatePicker } from 'panelui-web/date-picker';

export default function DatePickerThumb() {
  return (
    <DatePicker defaultValue={new Date(2026, 11, 18)} today={new Date(2026, 11, 10)}>
      <DatePicker.Strip />
    </DatePicker>
  );
}
