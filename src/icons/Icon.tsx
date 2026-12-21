/**
 * Noto Emoji renderers. `Icon` draws a named UI icon from `iconMap.ts`;
 * `Emoji` draws an emoji that came from data (avatars, category/reward icons),
 * falling back to the system glyph when no matching Noto SVG is shipped.
 * Pass `label` for meaningful icons; omit it for icons next to visible text.
 */

import { iconUrl, notoUrlForEmoji, type IconName } from './iconMap';

interface IconProps {
  name: IconName;
  label?: string;
  size?: number | string;
  className?: string;
}

function a11yProps(label?: string) {
  return label ? { alt: label } : { alt: '', 'aria-hidden': true as const };
}

function sizeStyle(size: number | string) {
  const value = typeof size === 'number' ? `${size}px` : size;
  return { width: value, height: value };
}

export function Icon({ name, label, size = '1.15em', className }: IconProps) {
  const src = iconUrl(name);
  if (!src) return null;
  return (
    <img
      src={src}
      draggable={false}
      className={['noto-icon', className].filter(Boolean).join(' ')}
      style={sizeStyle(size)}
      {...a11yProps(label)}
    />
  );
}

interface EmojiProps {
  char: string;
  label?: string;
  size?: number | string;
  className?: string;
}

export function Emoji({ char, label, size = '1.15em', className }: EmojiProps) {
  const src = notoUrlForEmoji(char);
  const classes = ['noto-icon', className].filter(Boolean).join(' ');
  if (!src) {
    return (
      <span
        className={classes}
        {...(label ? { role: 'img', 'aria-label': label } : { 'aria-hidden': true })}
      >
        {char}
      </span>
    );
  }
  return (
    <img
      src={src}
      draggable={false}
      className={classes}
      style={sizeStyle(size)}
      {...a11yProps(label)}
    />
  );
}
