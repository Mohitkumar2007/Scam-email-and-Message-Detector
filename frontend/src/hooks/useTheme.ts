import { useEffect } from "react";
import { useLocalStorage } from "./useLocalStorage";

export type ThemeMode = "dark" | "light";

export function useTheme() {
  const [theme, setTheme] = useLocalStorage<ThemeMode>("sd-theme", "dark");

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
  }, [theme]);

  return { theme, setTheme };
}
