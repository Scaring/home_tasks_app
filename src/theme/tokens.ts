/**
 * Design tokens for the three child themes (Playful / Warm / Calm).
 * Single source of truth: `ThemeProvider` turns these into CSS variables and
 * `scripts/check-contrast.ts` verifies every text/background pair.
 *
 * `palette` holds the owner-approved colours (theme spec 2.1) verbatim.
 * `derived` holds shades computed from the palette where a spec colour cannot
 * carry text at 4.5:1 on its own (e.g. white on Calm blue is 3.3:1).
 */

import type { AgeMode, ChildTheme } from '../../shared/types';

export type ThemeSurface = 'child' | 'parent';

export interface ThemePalette {
  primary: string;
  accent: string;
  secondary: string;
  danger: string;
  surface: string;
  text: string;
  cardTint: string;
}

export interface ThemeDerived {
  /** Fill behind white text and coloured text on light backgrounds. */
  primaryStrong: string;
  primaryHover: string;
  primarySoft: string;
  textMuted: string;
  border: string;
  /** Reward / "gold" actions. */
  reward: string;
  onReward: string;
  /** Positive actions (award points, claim). */
  success: string;
  onSuccess: string;
  dangerStrong: string;
  dangerSoft: string;
}

export interface ThemeTokens {
  palette: ThemePalette;
  derived: ThemeDerived;
  fontBody: string;
  fontHeading: string;
  /** Root font size on the child board (spec 2.2). */
  childFontSize: number;
  radius: number;
}

const SYSTEM_SANS = "-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif";

export const themes: Record<ChildTheme, ThemeTokens> = {
  playful: {
    palette: {
      primary: '#6C4DF6',
      accent: '#FFB020',
      secondary: '#2EC4B6',
      danger: '#FF6B6B',
      surface: '#FFF8EC',
      text: '#2A2440',
      cardTint: '#EEE9FF',
    },
    derived: {
      primaryStrong: '#694AEF',
      primaryHover: '#5C41D2',
      primarySoft: '#EAE6FE',
      textMuted: '#6A6679',
      border: '#E1E0E4',
      reward: '#FFB020',
      onReward: '#2A2440',
      success: '#2EC4B6',
      onSuccess: '#2A2440',
      dangerStrong: '#B24B4B',
      dangerSoft: '#FFEAEA',
    },
    fontBody: `'Nunito', ${SYSTEM_SANS}`,
    fontHeading: `'Nunito', ${SYSTEM_SANS}`,
    childFontSize: 18,
    radius: 20,
  },
  warm: {
    palette: {
      primary: '#F26B5B',
      accent: '#F6C85F',
      secondary: '#8BC6A0',
      danger: '#C0392B',
      surface: '#FDF6EC',
      text: '#2F4858',
      cardTint: '#FFF1EC',
    },
    derived: {
      primaryStrong: '#B04E42',
      primaryHover: '#9B453A',
      primarySoft: '#FDEAE8',
      textMuted: '#5D707D',
      border: '#E2E5E8',
      reward: '#F6C85F',
      onReward: '#2F4858',
      success: '#8BC6A0',
      onSuccess: '#2F4858',
      dangerStrong: '#BC382A',
      dangerSoft: '#F6E3E1',
    },
    fontBody: `'Inter', ${SYSTEM_SANS}`,
    // Quicksand has no Cyrillic; Nunito covers Ukrainian headings with a similar rounded shape.
    fontHeading: `'Quicksand', 'Nunito', ${SYSTEM_SANS}`,
    childFontSize: 18,
    radius: 18,
  },
  calm: {
    palette: {
      primary: '#3D8BFD',
      accent: '#22A06B',
      secondary: '#E5A100',
      danger: '#D64545',
      surface: '#F7F9FC',
      text: '#1F3A5F',
      cardTint: '#F1F6FF',
    },
    derived: {
      primaryStrong: '#2F6BC2',
      primaryHover: '#295EAB',
      primarySoft: '#E4EFFF',
      textMuted: '#5B6F8A',
      border: '#E0E3E9',
      reward: '#E5A100',
      onReward: '#1F3A5F',
      success: '#1D865A',
      onSuccess: '#FFFFFF',
      dangerStrong: '#BA3C3C',
      dangerSoft: '#F9E5E5',
    },
    fontBody: `'Inter', ${SYSTEM_SANS}`,
    fontHeading: `'Inter', ${SYSTEM_SANS}`,
    childFontSize: 16,
    radius: 12,
  },
};

/** Shared across themes: status colours (always shown with icon + text), panels, shadows. */
export const sharedTokens = {
  panel: '#FFFFFF',
  onPrimary: '#FFFFFF',
  statusConfirmedText: '#166534',
  statusConfirmedBg: '#DCFCE7',
  statusConfirmedBorder: '#86EFAC',
  statusPendingText: '#92400E',
  statusPendingBg: '#FEF3C7',
  statusPendingBorder: '#FCD34D',
  shadow: '0 4px 16px rgba(15, 23, 42, 0.06)',
  shadowRaised: '0 8px 24px rgba(15, 23, 42, 0.12)',
} as const;

/** Parent dashboard is always Calm (spec 2.4). */
export const PARENT_THEME: ChildTheme = 'calm';
export const PARENT_FONT_SIZE = 16;

/** Minimum interactive target heights in px (spec: child 64, Little 72, parent 48, floor 44). */
export const TARGET_SIZES = {
  little: 72,
  child: 64,
  parent: 48,
  floor: 44,
} as const;

export function targetSizeFor(surface: ThemeSurface, ageMode?: AgeMode): number {
  if (surface === 'parent') return TARGET_SIZES.parent;
  return ageMode === 'little' ? TARGET_SIZES.little : TARGET_SIZES.child;
}

/** Builds the CSS custom properties applied to the document root. */
export function themeCssVariables(
  theme: ChildTheme,
  surface: ThemeSurface,
  ageMode?: AgeMode
): Record<string, string> {
  const t = themes[surface === 'parent' ? PARENT_THEME : theme];
  const { palette: p, derived: d } = t;
  return {
    '--color-primary': p.primary,
    '--color-accent': p.accent,
    '--color-secondary': p.secondary,
    '--color-danger': p.danger,
    '--color-surface': p.surface,
    '--color-text': p.text,
    '--color-card-tint': p.cardTint,
    '--color-primary-strong': d.primaryStrong,
    '--color-primary-hover': d.primaryHover,
    '--color-primary-soft': d.primarySoft,
    '--color-text-muted': d.textMuted,
    '--color-border': d.border,
    '--color-reward': d.reward,
    '--color-on-reward': d.onReward,
    '--color-success': d.success,
    '--color-on-success': d.onSuccess,
    '--color-danger-strong': d.dangerStrong,
    '--color-danger-soft': d.dangerSoft,
    '--color-panel': sharedTokens.panel,
    '--color-on-primary': sharedTokens.onPrimary,
    '--status-confirmed-text': sharedTokens.statusConfirmedText,
    '--status-confirmed-bg': sharedTokens.statusConfirmedBg,
    '--status-confirmed-border': sharedTokens.statusConfirmedBorder,
    '--status-pending-text': sharedTokens.statusPendingText,
    '--status-pending-bg': sharedTokens.statusPendingBg,
    '--status-pending-border': sharedTokens.statusPendingBorder,
    '--shadow': sharedTokens.shadow,
    '--shadow-raised': sharedTokens.shadowRaised,
    '--font-body': t.fontBody,
    '--font-heading': t.fontHeading,
    '--font-size-root': `${surface === 'parent' ? PARENT_FONT_SIZE : t.childFontSize}px`,
    '--radius': `${t.radius}px`,
    '--radius-sm': `${Math.round(t.radius * 0.6)}px`,
    '--target-min': `${targetSizeFor(surface, ageMode)}px`,
    '--target-floor': `${TARGET_SIZES.floor}px`,
  };
}
