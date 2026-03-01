export function formatPercent(value?: number) {
  if (value === undefined || value === null || Number.isNaN(value)) return "-";
  return `${(value * 100).toFixed(1)}%`;
}

export function formatDate(value: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleString();
}

export function riskColor(level: string) {
  if (level === "High") return "bg-red-500/20 text-red-300 border-red-500/40";
  if (level === "Medium") return "bg-amber-500/20 text-amber-300 border-amber-500/40";
  if (level === "Low") return "bg-emerald-500/20 text-emerald-300 border-emerald-500/40";
  return "bg-slate-500/20 text-slate-300 border-slate-500/40";
}
