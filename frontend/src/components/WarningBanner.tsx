import { ShieldAlert, Lock } from "lucide-react";

interface WarningBannerProps {
  level: "Low" | "Medium" | "High";
}

export function WarningBanner({ level }: WarningBannerProps) {
  if (level !== "High") {
    return (
      <div className="bg-emerald-500/10 border border-emerald-500/30 text-emerald-200 rounded-xl p-4 flex items-center gap-3">
        <Lock className="w-5 h-5" />
        <p className="text-sm">No critical threats detected. Continue with standard caution.</p>
      </div>
    );
  }
  return (
    <div className="bg-red-500/10 border border-red-500/40 text-red-200 rounded-xl p-4 flex items-center gap-3">
      <ShieldAlert className="w-5 h-5" />
      <p className="text-sm">
        High risk detected. Avoid clicking links or sharing sensitive information.
      </p>
    </div>
  );
}
