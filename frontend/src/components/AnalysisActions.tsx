import { Copy, Download } from "lucide-react";
import { useRef } from "react";
import { downloadPdf } from "../utils/pdf";

interface AnalysisActionsProps {
  summary: string;
}

export function AnalysisActions({ summary }: AnalysisActionsProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);

  const handleCopy = async () => {
    await navigator.clipboard.writeText(summary);
  };

  const handleDownload = async () => {
    if (!containerRef.current) return;
    await downloadPdf(containerRef.current);
  };

  return (
    <div ref={containerRef} className="flex flex-wrap gap-3">
      <button
        onClick={handleCopy}
        className="px-4 py-2 rounded-xl bg-slate-900/80 border border-slate-800 text-sm text-slate-200 flex items-center gap-2"
      >
        <Copy className="w-4 h-4" />
        Copy Analysis
      </button>
      <button
        onClick={handleDownload}
        className="px-4 py-2 rounded-xl bg-cyan-500/20 border border-cyan-500/40 text-sm text-cyan-200 flex items-center gap-2"
      >
        <Download className="w-4 h-4" />
        Download Report
      </button>
    </div>
  );
}
