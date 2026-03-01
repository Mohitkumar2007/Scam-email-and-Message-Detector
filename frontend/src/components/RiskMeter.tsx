interface RiskMeterProps {
  value: number;
}

export function RiskMeter({ value }: RiskMeterProps) {
  const percentage = Math.round(value * 100);
  return (
    <div className="w-full">
      <div className="flex justify-between text-xs text-slate-400 mb-2">
        <span>Low</span>
        <span>Medium</span>
        <span>High</span>
      </div>
      <div className="w-full h-3 rounded-full bg-gradient-to-r from-emerald-500/40 via-amber-500/50 to-red-500/60 relative">
        <div
          className="absolute top-1/2 -translate-y-1/2 h-5 w-1.5 bg-white rounded-full shadow"
          style={{ left: `calc(${percentage}% - 4px)` }}
        />
      </div>
    </div>
  );
}
