import { Clock3 } from "lucide-react";

import type { HistoryItem } from "../hooks/useHistory";
import { formatDate } from "../utils/format";
import { GlassCard } from "./GlassCard";
import { StatusBadge } from "./StatusBadge";

interface HistoryPanelProps {
  items: HistoryItem[];
  onSelect: (item: HistoryItem) => void;
  onClear: () => void;
}

export function HistoryPanel({ items, onSelect, onClear }: HistoryPanelProps) {
  return (
    <GlassCard className="p-5">
      <div className="flex items-center justify-between gap-4">
        <div>
          <p className="text-faint text-xs font-medium uppercase tracking-[0.24em]">
            Recent scans
          </p>
          <h3 className="text-strong mt-2 text-lg font-semibold">Previous analysis sessions</h3>
        </div>
        <button onClick={onClear} className="text-muted text-sm transition hover:text-[var(--text-strong)]">
          Clear
        </button>
      </div>

      <div className="mt-5 space-y-3">
        {items.length === 0 && (
          <div className="surface-soft text-muted rounded-2xl px-4 py-5 text-sm">
            No recent scans yet.
          </div>
        )}

        {items.map((item) => (
          <button
            key={item.id}
            onClick={() => onSelect(item)}
            className="surface-soft surface-soft-hover w-full rounded-[24px] p-4 text-left transition hover:border-cyan-300/25"
          >
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="min-w-0 flex-1">
                <p className="text-strong truncate text-sm font-semibold">
                  {item.subject || "Untitled email"}
                </p>
                <p className="text-muted mt-2 line-clamp-2 text-sm leading-6">{item.body}</p>
              </div>
              <StatusBadge level={item.result.riskLevel} />
            </div>
            <div className="text-faint mt-4 inline-flex items-center gap-2 text-xs">
              <Clock3 className="h-3.5 w-3.5" />
              {formatDate(item.createdAt)}
            </div>
          </button>
        ))}
      </div>
    </GlassCard>
  );
}
