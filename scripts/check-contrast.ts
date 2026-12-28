/**
 * WCAG 2.1 contrast check for every theme in src/theme/tokens.ts.
 * Run: npm run check:contrast
 *
 * Text pairs must reach 4.5:1 (3:1 for large text); meaningful borders must
 * reach 3:1 (WCAG 1.4.11). Spec palette colours used only decoratively are
 * printed as INFO so their text ratio stays visible. Exits with code 1 if any
 * required pair fails.
 */

import { sharedTokens, themes, type ThemeTokens } from '../src/theme/tokens.ts';

type Kind = 'text' | 'large-text' | 'non-text' | 'info';

interface Pair {
  label: string;
  fg: (t: ThemeTokens) => string;
  bg: (t: ThemeTokens) => string;
  kind: Kind;
}

const REQUIRED: Record<Kind, number> = { text: 4.5, 'large-text': 3, 'non-text': 3, info: 0 };

function channel(value: number): number {
  const c = value / 255;
  return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
}

function luminance(hex: string): number {
  const h = hex.replace('#', '');
  const [r, g, b] = [0, 2, 4].map((i) => channel(parseInt(h.slice(i, i + 2), 16)));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

export function contrastRatio(a: string, b: string): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

const s = sharedTokens;
const pairs: Pair[] = [
  { label: 'text / surface', fg: (t) => t.palette.text, bg: (t) => t.palette.surface, kind: 'text' },
  { label: 'text / panel', fg: (t) => t.palette.text, bg: () => s.panel, kind: 'text' },
  { label: 'text / card tint', fg: (t) => t.palette.text, bg: (t) => t.palette.cardTint, kind: 'text' },
  { label: 'text / primary soft', fg: (t) => t.palette.text, bg: (t) => t.derived.primarySoft, kind: 'text' },
  { label: 'muted / surface', fg: (t) => t.derived.textMuted, bg: (t) => t.palette.surface, kind: 'text' },
  { label: 'muted / panel', fg: (t) => t.derived.textMuted, bg: () => s.panel, kind: 'text' },
  { label: 'muted / card tint', fg: (t) => t.derived.textMuted, bg: (t) => t.palette.cardTint, kind: 'text' },
  { label: 'primary strong / surface', fg: (t) => t.derived.primaryStrong, bg: (t) => t.palette.surface, kind: 'text' },
  { label: 'primary strong / panel', fg: (t) => t.derived.primaryStrong, bg: () => s.panel, kind: 'text' },
  { label: 'primary strong / card tint', fg: (t) => t.derived.primaryStrong, bg: (t) => t.palette.cardTint, kind: 'text' },
  { label: 'primary strong / primary soft', fg: (t) => t.derived.primaryStrong, bg: (t) => t.derived.primarySoft, kind: 'text' },
  { label: 'white / primary strong (button)', fg: () => s.onPrimary, bg: (t) => t.derived.primaryStrong, kind: 'text' },
  { label: 'white / primary hover', fg: () => s.onPrimary, bg: (t) => t.derived.primaryHover, kind: 'text' },
  { label: 'white / topbar start (text)', fg: () => s.onPrimary, bg: (t) => t.palette.text, kind: 'text' },
  { label: 'on reward / reward (button)', fg: (t) => t.derived.onReward, bg: (t) => t.derived.reward, kind: 'text' },
  { label: 'on success / success (button)', fg: (t) => t.derived.onSuccess, bg: (t) => t.derived.success, kind: 'text' },
  { label: 'danger strong / danger soft', fg: (t) => t.derived.dangerStrong, bg: (t) => t.derived.dangerSoft, kind: 'text' },
  { label: 'danger strong / panel', fg: (t) => t.derived.dangerStrong, bg: () => s.panel, kind: 'text' },
  { label: 'danger strong / surface', fg: (t) => t.derived.dangerStrong, bg: (t) => t.palette.surface, kind: 'text' },
  { label: 'panel / text (toast)', fg: () => s.panel, bg: (t) => t.palette.text, kind: 'text' },
  { label: 'status confirmed / its bg', fg: () => s.statusConfirmedText, bg: () => s.statusConfirmedBg, kind: 'text' },
  { label: 'status confirmed / panel', fg: () => s.statusConfirmedText, bg: () => s.panel, kind: 'text' },
  { label: 'status confirmed / surface', fg: () => s.statusConfirmedText, bg: (t) => t.palette.surface, kind: 'text' },
  { label: 'status pending / its bg', fg: () => s.statusPendingText, bg: () => s.statusPendingBg, kind: 'text' },
  { label: 'status pending / panel', fg: () => s.statusPendingText, bg: () => s.panel, kind: 'text' },
  { label: 'text / status pending bg', fg: (t) => t.palette.text, bg: () => s.statusPendingBg, kind: 'text' },
  { label: 'muted / status pending bg', fg: (t) => t.derived.textMuted, bg: () => s.statusPendingBg, kind: 'text' },
  { label: 'text / status confirmed bg', fg: (t) => t.palette.text, bg: () => s.statusConfirmedBg, kind: 'text' },
  { label: 'muted / status confirmed bg', fg: (t) => t.derived.textMuted, bg: () => s.statusConfirmedBg, kind: 'text' },
  { label: 'primary strong / panel [chip, card border]', fg: (t) => t.derived.primaryStrong, bg: () => s.panel, kind: 'non-text' },
  { label: 'danger strong / danger soft [error border]', fg: (t) => t.derived.dangerStrong, bg: (t) => t.derived.dangerSoft, kind: 'non-text' },
  { label: 'danger (spec) / surface', fg: (t) => t.palette.danger, bg: (t) => t.palette.surface, kind: 'info' },
  { label: 'primary (spec) / panel [avatar ring]', fg: (t) => t.palette.primary, bg: () => s.panel, kind: 'info' },
];

let failures = 0;
for (const [name, tokens] of Object.entries(themes)) {
  console.log(`\n${name.toUpperCase()}`);
  for (const pair of pairs) {
    const fg = pair.fg(tokens);
    const bg = pair.bg(tokens);
    const ratio = contrastRatio(fg, bg);
    const required = REQUIRED[pair.kind];
    const ok = ratio >= required;
    if (!ok) failures += 1;
    const status = pair.kind === 'info' ? 'INFO' : ok ? 'PASS' : 'FAIL';
    const threshold = pair.kind === 'info' ? '  -  ' : `≥${required}`.padEnd(5);
    const note =
      pair.kind === 'info'
        ? `  (spec colour, not used for text; ${ratio >= 4.5 ? 'would pass' : 'below'} 4.5:1 as text)`
        : '';
    console.log(
      `  ${status}  ${ratio.toFixed(2).padStart(5)}:1  ${threshold} ${pair.label.padEnd(44)} ${fg} on ${bg}${note}`
    );
  }
}

console.log(`\n${failures === 0 ? 'All contrast checks passed.' : `${failures} contrast check(s) failed.`}`);
process.exit(failures === 0 ? 0 : 1);
