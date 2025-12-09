import React from 'react';
import { RadialBarChart, RadialBar, PolarAngleAxis, ResponsiveContainer } from 'recharts';
import { RiskLevel } from '../types';

interface ScoreGaugeProps {
  score: number;
  level: RiskLevel;
}

const ScoreGauge: React.FC<ScoreGaugeProps> = ({ score, level }) => {
  const data = [{ name: 'Risk', value: score }];

  let fill = '#10B981'; // Green
  if (level === RiskLevel.MEDIUM) fill = '#F59E0B'; // Orange
  if (level === RiskLevel.HIGH) fill = '#EF4444'; // Red

  return (
    <div className="relative w-full h-64 flex flex-col items-center justify-center">
      <ResponsiveContainer width="100%" height="100%">
        <RadialBarChart
          cx="50%"
          cy="50%"
          innerRadius="70%"
          outerRadius="100%"
          barSize={20}
          data={data}
          startAngle={180}
          endAngle={0}
        >
          <PolarAngleAxis
            type="number"
            domain={[0, 100]}
            angleAxisId={0}
            tick={false}
          />
          <RadialBar
            background
            dataKey="value"
            cornerRadius={10}
            fill={fill}
          />
        </RadialBarChart>
      </ResponsiveContainer>
      <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 mt-8 text-center">
        <span className="block text-5xl font-bold text-slate-800">{score}</span>
        <span className="text-sm font-medium text-slate-500 uppercase tracking-wider">Risk Score</span>
      </div>
    </div>
  );
};

export default ScoreGauge;
