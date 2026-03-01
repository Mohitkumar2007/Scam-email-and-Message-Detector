import { RadialBarChart, RadialBar, PolarAngleAxis, ResponsiveContainer } from "recharts";

interface RiskGaugeProps {
  value: number;
}

export function RiskGauge({ value }: RiskGaugeProps) {
  const percentage = Math.round(value * 100);
  const data = [{ name: "risk", value: percentage }];

  return (
    <div className="w-full h-40">
      <ResponsiveContainer>
        <RadialBarChart
          innerRadius="70%"
          outerRadius="100%"
          data={data}
          startAngle={180}
          endAngle={0}
        >
          <PolarAngleAxis type="number" domain={[0, 100]} tick={false} />
          <RadialBar dataKey="value" cornerRadius={12} fill="#22d3ee" />
        </RadialBarChart>
      </ResponsiveContainer>
      <div className="text-center text-lg font-semibold text-cyan-200 -mt-6">{percentage}%</div>
    </div>
  );
}
