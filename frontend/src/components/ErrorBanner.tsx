import { AlertTriangle } from "lucide-react";

interface ErrorBannerProps {
  message: string;
  onRetry?: () => void;
}

export function ErrorBanner({ message, onRetry }: ErrorBannerProps) {
  return (
    <div className="bg-red-500/10 border border-red-500/40 text-red-200 rounded-xl p-4 flex items-start gap-3">
      <AlertTriangle className="w-5 h-5 mt-0.5" />
      <div className="space-y-2">
        <p className="text-sm">{message}</p>
        {onRetry && (
          <button onClick={onRetry} className="text-xs font-medium text-red-200 underline">
            Retry
          </button>
        )}
      </div>
    </div>
  );
}
