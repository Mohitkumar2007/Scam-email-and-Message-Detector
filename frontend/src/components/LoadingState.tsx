import { motion } from "motion/react";

export function LoadingState() {
  return (
    <div className="bg-slate-950/60 border border-slate-800 rounded-2xl p-8 min-h-[420px] flex flex-col items-center justify-center text-center">
      <motion.div
        animate={{ rotate: 360 }}
        transition={{ repeat: Infinity, duration: 1.4, ease: "linear" }}
        className="w-16 h-16 rounded-full border-4 border-cyan-400/40 border-t-cyan-300"
      />
      <h3 className="mt-6 text-lg font-semibold text-slate-100">AI Threat Analysis in Progress</h3>
      <p className="text-sm text-slate-400 mt-2 max-w-md">
        Parsing linguistic markers, inspecting social engineering patterns, and scoring risk.
      </p>
      <div className="mt-6 w-full max-w-sm h-2 rounded-full bg-slate-800 overflow-hidden">
        <motion.div
          className="h-full bg-gradient-to-r from-cyan-500 to-blue-500"
          animate={{ x: ["-100%", "100%"] }}
          transition={{ repeat: Infinity, duration: 1.2, ease: "linear" }}
        />
      </div>
    </div>
  );
}
