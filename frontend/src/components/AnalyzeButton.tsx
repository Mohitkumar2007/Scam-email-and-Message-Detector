import { motion } from "motion/react";
import { ScanSearch } from "lucide-react";

interface AnalyzeButtonProps {
  loading: boolean;
  onClick: () => void;
}

export function AnalyzeButton({ loading, onClick }: AnalyzeButtonProps) {
  return (
    <motion.button
      whileHover={{ scale: 1.01, y: -1 }}
      whileTap={{ scale: 0.99 }}
      onClick={onClick}
      disabled={loading}
      className="group relative inline-flex h-12 min-w-[180px] items-center justify-center overflow-hidden rounded-2xl border border-cyan-300/35 bg-[linear-gradient(135deg,rgba(6,182,212,0.9),rgba(59,130,246,0.85))] px-5 text-sm font-semibold text-white shadow-[0_18px_40px_rgba(6,182,212,0.28)] transition disabled:cursor-not-allowed disabled:opacity-80"
    >
      <motion.span
        aria-hidden="true"
        className="absolute inset-0 bg-[linear-gradient(120deg,transparent,rgba(255,255,255,0.4),transparent)]"
        animate={loading ? { x: ["-120%", "120%"] } : { x: "-120%" }}
        transition={loading ? { duration: 1.2, repeat: Infinity, ease: "linear" } : undefined}
      />
      <span className="relative z-10 inline-flex items-center gap-2">
        <ScanSearch className="h-4 w-4" />
        {loading ? "Analyzing threat signals..." : "Analyze email"}
      </span>
    </motion.button>
  );
}
