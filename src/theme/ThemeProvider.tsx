/**
 * Applies the active theme's tokens as CSS variables on `document.documentElement`.
 * Pages declare what they show via `useThemeScope`: the child board passes the
 * child's theme and age mode; parent and auth pages always render Calm.
 */

import {
  createContext,
  useContext,
  useEffect,
  useLayoutEffect,
  useState,
  type ReactNode,
} from 'react';
import type { AgeMode, ChildTheme } from '../../shared/types';
import { PARENT_THEME, themeCssVariables, type ThemeSurface } from './tokens';

export interface ThemeScope {
  theme: ChildTheme;
  surface: ThemeSurface;
  ageMode?: AgeMode;
}

const PARENT_SCOPE: ThemeScope = { theme: PARENT_THEME, surface: 'parent' };

interface ThemeContextValue {
  scope: ThemeScope;
  setScope: (scope: ThemeScope) => void;
}

const ThemeContext = createContext<ThemeContextValue | null>(null);

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [scope, setScope] = useState<ThemeScope>(PARENT_SCOPE);

  useLayoutEffect(() => {
    const root = document.documentElement;
    const variables = themeCssVariables(scope.theme, scope.surface, scope.ageMode);
    for (const [name, value] of Object.entries(variables)) {
      root.style.setProperty(name, value);
    }
    root.dataset.theme = scope.surface === 'parent' ? PARENT_THEME : scope.theme;
    root.dataset.surface = scope.surface;
    if (scope.ageMode) root.dataset.ageMode = scope.ageMode;
    else delete root.dataset.ageMode;
  }, [scope.theme, scope.surface, scope.ageMode]);

  return (
    <ThemeContext.Provider value={{ scope, setScope }}>
      {children}
    </ThemeContext.Provider>
  );
}

function useThemeContext(): ThemeContextValue {
  const ctx = useContext(ThemeContext);
  if (!ctx) throw new Error('useThemeScope must be used inside ThemeProvider');
  return ctx;
}

/**
 * Sets the theme for the calling page. Parent surfaces ignore `theme` and use Calm.
 * Resets to the parent (Calm) scope when the page unmounts.
 */
export function useThemeScope(scope: ThemeScope): void {
  const { setScope } = useThemeContext();
  const theme = scope.surface === 'parent' ? PARENT_THEME : scope.theme;
  const ageMode = scope.surface === 'parent' ? undefined : scope.ageMode;

  useEffect(() => {
    setScope({ theme, surface: scope.surface, ageMode });
  }, [setScope, theme, scope.surface, ageMode]);

  useEffect(() => () => setScope(PARENT_SCOPE), [setScope]);
}

export function useActiveTheme(): ThemeScope {
  return useThemeContext().scope;
}
