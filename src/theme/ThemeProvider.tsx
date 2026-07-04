import { createContext, useContext, useMemo, type ReactNode } from 'react';
import { useSomniStore } from '../store/useSomniStore';
import { resolveTheme, type SomniTheme } from './themes';

const ThemeContext = createContext<SomniTheme>(resolveTheme(undefined));

export function SomniThemeProvider({ children }: { children: ReactNode }) {
  const themeId = useSomniStore((state) => state.settings.themeId);
  const theme = useMemo(() => resolveTheme(themeId), [themeId]);
  return <ThemeContext.Provider value={theme}>{children}</ThemeContext.Provider>;
}

export function useSomniTheme() {
  return useContext(ThemeContext);
}
