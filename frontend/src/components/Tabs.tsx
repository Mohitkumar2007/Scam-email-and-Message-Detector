import { motion } from "motion/react";

interface TabsProps {
  tabs: string[];
  active: string;
  onChange: (tab: string) => void;
}

export function Tabs({ tabs, active, onChange }: TabsProps) {
  return (
    <div className="flex gap-2 bg-slate-900/80 border border-slate-800 rounded-xl p-1">
      {tabs.map((tab) => {
        const isActive = tab === active;
        return (
          <button
            key={tab}
            onClick={() => onChange(tab)}
            className={`relative px-4 py-2 text-sm rounded-lg ${
              isActive ? "text-cyan-100" : "text-slate-400"
            }`}
          >
            {isActive && (
              <motion.span
                layoutId="tab-pill"
                className="absolute inset-0 bg-cyan-500/20 rounded-lg border border-cyan-500/30"
              />
            )}
            <span className="relative z-10">{tab}</span>
          </button>
        );
      })}
    </div>
  );
}
