import { useCallback } from "react";
import { useLocalStorage } from "./useLocalStorage";
import type { AnalysisResult } from "../services/api";

export interface HistoryItem {
  id: string;
  subject: string;
  body: string;
  result: AnalysisResult;
  createdAt: string;
}

const MAX_ITEMS = 10;

export function useHistory() {
  const [history, setHistory] = useLocalStorage<HistoryItem[]>("sd-history", []);

  const addItem = useCallback(
    (item: Omit<HistoryItem, "id" | "createdAt">) => {
      const next: HistoryItem = {
        ...item,
        id: crypto.randomUUID(),
        createdAt: new Date().toISOString(),
      };
      const updated = [next, ...history].slice(0, MAX_ITEMS);
      setHistory(updated);
    },
    [history, setHistory],
  );

  const clear = useCallback(() => setHistory([]), [setHistory]);

  return { history, addItem, clear };
}
