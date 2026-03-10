import { AlertTriangle, CheckCircle2, ShieldAlert } from "lucide-react";

interface StatusBadgeProps {
  level: "Low" | "Medium" | "High";
}

export function StatusBadge({ level }: StatusBadgeProps) {
  const config =
    level === "High"
      ? {
          icon: ShieldAlert,
          label: "Phishing likely",
          className: "tone-danger",
        }
      : level === "Medium"
        ? {
            icon: AlertTriangle,
            label: "Review required",
            className: "tone-warn",
          }
        : {
            icon: CheckCircle2,
            label: "Lower risk",
            className: "tone-safe",
          };

  const Icon = config.icon;

  return (
    <div
      className={`inline-flex items-center gap-2 rounded-full border px-4 py-2 text-sm font-medium ${config.className}`}
    >
      <Icon className="h-4 w-4" />
      {level} risk - {config.label}
    </div>
  );
}
