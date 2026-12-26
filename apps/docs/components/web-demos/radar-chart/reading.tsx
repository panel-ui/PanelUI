'use client';

import { useState } from 'react';
import { RadarChart, type RadarChartDatum } from 'panelui-web/radar-chart';

const SCORES = [
  { axis: 'Speed', you: 82, team: 64 },
  { axis: 'Reach', you: 54, team: 72 },
  { axis: 'Depth', you: 71, team: 58 },
  { axis: 'Cost', you: 38, team: 66 },
  { axis: 'Care', you: 64, team: 49 },
];

export default function RadarChartReading() {
  const [reading, setReading] = useState<RadarChartDatum | null>(null);
  const you = Number(reading?.you ?? 0);
  const team = Number(reading?.team ?? 0);

  return (
    <RadarChart
      className="max-w-sm"
      data={SCORES}
      domain={[0, 100]}
      label="Your scores and the team's, out of 100"
      onActiveIndexChange={(_, datum) => setReading(datum)}
    >
      <RadarChart.Header
        title={reading ? String(reading.axis) : 'All axes'}
        value={reading ? `${you} of 100` : 'Point to read'}
        caption={
          reading
            ? you >= team
              ? `${you - team} ahead of the team`
              : `${team - you} behind the team`
            : 'Or walk round with the arrow keys'
        }
      />
      <RadarChart.Grid />
      <RadarChart.Axis />
      <RadarChart.Series dataKey="you" name="You" />
      <RadarChart.Series dataKey="team" name="Team" fillOpacity={0} />
      <RadarChart.Tooltip />
    </RadarChart>
  );
}
