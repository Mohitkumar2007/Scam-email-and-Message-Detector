import { formatDate } from "../utils/format";
import type { HistoryItem } from "../hooks/useHistory";

interface HistoryPanelProps {
  items: HistoryItem[];
  onSelect: (item: HistoryItem) => void;
  onClear: () => void;
}

export function HistoryPanel({ items, onSelect, onClear }: HistoryPanelProps) {
  return (
    <div className="bg-slate-950/60 border border-slate-800 rounded-2xl p-5 space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="text-sm uppercase tracking-[0.2em] text-slate-400">Recent Scans</h3>
        <button onClick={onClear} className="text-xs text-slate-400 hover:text-cyan-200">
          Clear
        </button>
      </div>
      <div className="space-y-3 max-h-80 overflow-auto pr-2">
        {items.length === 0 && (
          <p className="text-sm text-slate-500">No recent scans yet.</p>
        )}
        {items.map((item) => (
          <button
            key={item.id}
            onClick={() => onSelect(item)}
            className="w-full text-left p-3 rounded-xl bg-slate-900/70 border border-slate-800 hover:border-cyan-500/40 transition"
          >
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium text-slate-200 truncate">{item.subject || "Untitled email"}</span>
              <span className="text-xs text-slate-500">{formatDate(item.createdAt)}</span>
            </div>
            <p className="text-xs text-slate-400 mt-2 line-clamp-2">{item.body}</p>
          </button>
        ))}
      </div>
    </div>
  );
}
