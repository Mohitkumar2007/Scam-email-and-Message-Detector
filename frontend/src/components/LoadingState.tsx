import { motion } from "motion/react";

import { GlassCard } from "./GlassCard";

function SkeletonBlock({ className }: { className: string }) {
  return (
    <motion.div
      className={`rounded-2xl bg-[var(--surface-strong)] ${className}`}
      animate={{ opacity: [0.45, 0.9, 0.45] }}
      transition={{ duration: 1.4, repeat: Infinity, ease: "easeInOut" }}
    />
  );
}

export function LoadingState() {
  return (
    <GlassCard className="min-h-[680px] p-6 sm:p-7">
      <div className="flex items-center justify-between gap-4">
        <div>
          <p className="text-faint text-xs font-medium uppercase tracking-[0.24em]">
            AI analysis results
          </p>
          <h3 className="text-strong mt-2 text-2xl font-semibold">Running phishing scan</h3>
          <p className="text-muted mt-2 text-sm">
            Inspecting threat language, urgency signals, and behavioral anomalies.
          </p>
        </div>
        <motion.div
          className="h-11 w-11 rounded-full border border-cyan-300/25 border-t-cyan-200"
          animate={{ rotate: 360 }}
          transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
        />
      </div>

      <div className="mt-8 grid gap-4 xl:grid-cols-[1.1fr,0.9fr]">
        <div className="surface-soft rounded-[28px] p-5">
          <SkeletonBlock className="h-4 w-32" />
          <SkeletonBlock className="mt-4 h-12 w-40" />
          <SkeletonBlock className="mt-6 h-4 w-full" />
          <SkeletonBlock className="mt-2 h-4 w-10/12" />
          <SkeletonBlock className="mt-6 h-4 w-full rounded-full" />
          <div className="mt-5 grid gap-3 sm:grid-cols-3">
            <SkeletonBlock className="h-28 w-full" />
            <SkeletonBlock className="h-28 w-full" />
            <SkeletonBlock className="h-28 w-full" />
          </div>
        </div>

        <div className="surface-soft rounded-[28px] p-5">
          <SkeletonBlock className="h-4 w-28" />
          <div className="mt-4 flex flex-wrap gap-2">
            <SkeletonBlock className="h-8 w-24 rounded-full" />
            <SkeletonBlock className="h-8 w-20 rounded-full" />
            <SkeletonBlock className="h-8 w-28 rounded-full" />
          </div>
          <SkeletonBlock className="mt-6 h-36 w-full" />
        </div>
      </div>

      <div className="surface-soft mt-6 rounded-[28px] p-5">
        <div className="flex gap-2">
          <SkeletonBlock className="h-10 w-28" />
          <SkeletonBlock className="h-10 w-32" />
          <SkeletonBlock className="h-10 w-36" />
        </div>
        <SkeletonBlock className="mt-5 h-48 w-full" />
      </div>
    </GlassCard>
  );
}
