import { motion } from "motion/react";

interface RiskMeterProps {
  value: number;
}

export function RiskMeter({ value }: RiskMeterProps) {
  const percentage = Math.max(0, Math.min(100, Math.round(value * 100)));

  return (
    <div className="w-full">
      <div className="text-faint mb-3 flex items-center justify-between text-[11px] font-medium uppercase tracking-[0.24em]">
        <span>Safe</span>
        <span>Monitor</span>
        <span>Critical</span>
      </div>

      <div className="surface-soft relative h-4 overflow-hidden rounded-full">
        <div className="absolute inset-0 bg-[linear-gradient(90deg,rgba(16,185,129,0.9)_0%,rgba(245,158,11,0.95)_52%,rgba(239,68,68,0.95)_100%)]" />
        <motion.div
          className="absolute inset-y-0 left-0 rounded-full bg-white/14"
          initial={{ width: 0 }}
          animate={{ width: `${percentage}%` }}
          transition={{ duration: 0.6, ease: "easeOut" }}
        />
        <motion.div
          className="absolute top-1/2 h-6 w-6 -translate-x-1/2 -translate-y-1/2 rounded-full border border-white/40 bg-white shadow-[0_10px_30px_rgba(255,255,255,0.28)]"
          initial={{ left: "0%" }}
          animate={{ left: `${percentage}%` }}
          transition={{ duration: 0.6, ease: "easeOut" }}
        />
      </div>

      <div className="text-muted mt-3 flex items-center justify-between text-xs">
        <span>0</span>
        <span className="text-soft font-medium">{percentage}/100</span>
        <span>100</span>
      </div>
    </div>
  );
}
