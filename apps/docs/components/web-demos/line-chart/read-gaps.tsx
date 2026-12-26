'use client';

import { useState } from 'react';
import { LineChart, type LineChartDatum } from 'panelui-web/line-chart';

const READINGS = [
  { day: 'Mon', temperature: 21.4 },
  { day: 'Tue', temperature: 22.1 },
  { day: 'Wed', temperature: 21.8 },
  { day: 'Thu', temperature: null },
  { day: 'Fri', temperature: null },
  { day: 'Sat', temperature: 23.5 },
  { day: 'Sun', temperature: 22.9 },
];

const describe = ({ temperature }: LineChartDatum) => (typeof temperature === 'number' ? `${temperature}°C` : 'No reading');

export default function LineChartReadGaps() {
  const [reading, setReading] = useState<LineChartDatum | null>(null);
  const row = reading ?? READINGS[READINGS.length - 1]!;

  return (
    <LineChart
      data={READINGS}
      xDataKey="day"
      label="Temperature by day"
      onActiveIndexChange={(_, datum) => setReading(datum)}
      className="max-w-lg"
    >
      <LineChart.Header title={String(row.day)} value={describe(row)} />
      <LineChart.Grid />
      <LineChart.Line dataKey="temperature" color="chart-2" />
      <LineChart.YAxis format={(value) => `${value}°`} />
      <LineChart.XAxis ticks={7} />
      <LineChart.Tooltip readGaps showLabel={false} />
    </LineChart>
  );
}
