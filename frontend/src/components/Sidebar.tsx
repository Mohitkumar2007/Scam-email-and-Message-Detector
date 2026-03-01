import { ShieldCheck, History, Activity, Settings } from "lucide-react";

interface SidebarProps {
  onNav: (section: string) => void;
  active: string;
}

export function Sidebar({ onNav, active }: SidebarProps) {
  const items = [
    { id: "analyze", label: "Analyze", icon: ShieldCheck },
    { id: "history", label: "History", icon: History },
    { id: "metrics", label: "Metrics", icon: Activity },
    { id: "settings", label: "Settings", icon: Settings },
  ];

  return (
    <aside className="hidden lg:flex lg:flex-col lg:w-64 bg-slate-950/60 border-r border-slate-800 px-6 py-8">
      <div className="flex items-center gap-3 text-white mb-10">
        <div className="w-10 h-10 rounded-xl bg-cyan-500/20 flex items-center justify-center">
          <ShieldCheck className="text-cyan-300" />
        </div>
        <div>
          <p className="text-sm uppercase tracking-[0.2em] text-slate-400">Scam Detecting AI</p>
          <p className="text-lg font-semibold">Security Console</p>
        </div>
      </div>
      <nav className="space-y-2">
        {items.map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            onClick={() => onNav(id)}
            className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl transition ${
              active === id
                ? "bg-cyan-500/20 text-cyan-200 border border-cyan-500/30"
                : "text-slate-300 hover:bg-slate-800/60"
            }`}
          >
            <Icon className="w-4 h-4" />
            <span className="text-sm font-medium">{label}</span>
          </button>
        ))}
      </nav>
    </aside>
  );
}
