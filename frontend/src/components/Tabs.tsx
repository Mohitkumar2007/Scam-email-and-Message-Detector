import { motion } from "motion/react";

interface TabsProps {
  tabs: string[];
  active: string;
  onChange: (tab: string) => void;
}

export function Tabs({ tabs, active, onChange }: TabsProps) {
  return (
    <div className="surface-soft flex flex-wrap gap-2 rounded-2xl p-1.5">
      {tabs.map((tab) => {
        const isActive = tab === active;

        return (
          <button
            key={tab}
            onClick={() => onChange(tab)}
            className={`relative rounded-xl px-4 py-2.5 text-sm font-medium transition ${
              isActive ? "text-[var(--text-strong)]" : "text-[var(--text-muted)] hover:text-[var(--text-soft)]"
            }`}
          >
            {isActive && (
              <motion.span
                layoutId="tab-pill"
                className="absolute inset-0 rounded-xl border border-cyan-300/20 bg-cyan-300/12 shadow-[inset_0_1px_0_rgba(255,255,255,0.08)]"
              />
            )}
            <span className="relative z-10">{tab}</span>
          </button>
        );
      })}
    </div>
  );
}
