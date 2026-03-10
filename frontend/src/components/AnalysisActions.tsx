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
        className="surface-soft surface-soft-hover text-soft inline-flex items-center gap-2 rounded-2xl px-4 py-3 text-sm font-medium"
      >
        <Copy className="h-4 w-4" />
        Copy summary
      </button>
      <button
        onClick={handleDownload}
        className="tone-brand inline-flex items-center gap-2 rounded-2xl px-4 py-3 text-sm font-medium transition hover:brightness-[0.98]"
      >
        <Download className="h-4 w-4" />
        Download report
      </button>
    </div>
  );
}
