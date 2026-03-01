import { Bell, Search, SunMoon } from "lucide-react";
import { ThemeMode } from "../hooks/useTheme";

interface TopbarProps {
  theme: ThemeMode;
  onToggleTheme: () => void;
}

export function Topbar({ theme, onToggleTheme }: TopbarProps) {
  return (
    <header className="flex items-center justify-between gap-4 px-6 py-4 bg-slate-950/40 border-b border-slate-800">
      <div className="relative w-full max-w-md">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500 w-4 h-4" />
        <input
          placeholder="Search alerts, datasets, indicators..."
          className="w-full bg-slate-900/80 border border-slate-800 rounded-xl py-2.5 pl-10 pr-4 text-sm text-slate-200 placeholder:text-slate-500 focus:outline-none focus:border-cyan-500/60"
        />
      </div>
      <div className="flex items-center gap-3">
        <button
          onClick={onToggleTheme}
          className="flex items-center gap-2 px-3 py-2 rounded-xl bg-slate-900/80 border border-slate-800 text-slate-200 text-sm"
        >
          <SunMoon className="w-4 h-4 text-cyan-300" />
          {theme === "dark" ? "Dark" : "Light"}
        </button>
        <button className="w-10 h-10 rounded-xl bg-slate-900/80 border border-slate-800 flex items-center justify-center">
          <Bell className="w-4 h-4 text-slate-300" />
        </button>
      </div>
    </header>
  );
}
