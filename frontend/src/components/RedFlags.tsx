interface RedFlagsProps {
  flags: string[];
}

export function RedFlags({ flags }: RedFlagsProps) {
  if (!flags.length) {
    return <p className="text-sm text-slate-400">No explicit red flags detected.</p>;
  }
  return (
    <div className="flex flex-wrap gap-2">
      {flags.map((flag) => (
        <span
          key={flag}
          className="px-3 py-1 rounded-full text-xs font-medium bg-amber-500/20 text-amber-200 border border-amber-500/30"
          title={`Indicator: ${flag}`}
        >
          {flag}
        </span>
      ))}
    </div>
  );
}
