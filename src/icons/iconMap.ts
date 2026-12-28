/**
 * Single map of every icon used in the UI, keyed by semantic name.
 * Values are Unicode codepoint sequences (underscore-separated hex), which is
 * also how Noto Emoji names its SVGs (`emoji_u<codepoints>.svg`, without FE0F).
 * Components never contain raw emoji: they use `<Icon name>` for UI icons and
 * `<Emoji char>` for emoji stored in data (avatars, category and reward icons).
 */

export const iconCodepoints = {
  // Tasks
  'task.broom': '1f9f9',
  'task.pet': '1f436',
  'task.book': '1f4da',
  'task.dishes': '1f37d_fe0f',
  'task.plant': '1fab4',
  'task.seedling': '1f331',
  'task.bed': '1f6cf_fe0f',
  // Actions
  'action.done': '2705',
  'action.add': '2795',
  'action.suggest': '1f4a1',
  'action.gift': '1f381',
  'action.trophy': '1f3c6',
  'action.award': '1f3c5',
  'action.category': '1f3f7_fe0f',
  'action.close': '2716_fe0f',
  'action.delete': '1f5d1_fe0f',
  'action.back': '2b05_fe0f',
  'action.forward': '27a1_fe0f',
  'action.help': '2753',
  'action.celebrate': '1f389',
  // Status
  'status.pending': '23f3',
  'status.confirmed': '2705',
  'status.declined': '274c',
  'status.in-progress': '2728',
  'status.lock': '1f512',
  'status.unlock': '1f513',
  // Navigation
  'nav.settings': '2699_fe0f',
  'nav.history': '1f4dc',
  'nav.switch': '1f504',
  'nav.board': '1f5c2_fe0f',
  'nav.backlog': '1f4cb',
  'nav.parent': '1f6e1_fe0f',
  'nav.calendar': '1f4c5',
  'nav.sign-out': '1f6aa',
  // Task metadata
  'meta.points': '2b50',
  'meta.repeat': '1f501',
  'meta.deadline': '23f0',
  'meta.pin': '1f4cc',
  // Brand & settings
  'brand.logo': '1f3c6',
  'settings.look': '1f3a8',
  // Avatars
  'avatar.default-child': '1f98a',
  'avatar.fox': '1f98a',
  'avatar.unicorn': '1f984',
  'avatar.panda': '1f43c',
  'avatar.lion': '1f981',
  'avatar.rocket': '1f680',
  'avatar.dino': '1f996',
  'avatar.parent-1': '1f9b8_200d_2640_fe0f',
  'avatar.parent-2': '1f9b8_200d_2642_fe0f',
  // Defaults stored in data
  'default.category': '1f3a8',
  'default.reward': '1f381',
} as const satisfies Record<string, string>;

export type IconName = keyof typeof iconCodepoints;

const notoUrls = import.meta.glob<string>('./noto/*.svg', {
  eager: true,
  query: '?url',
  import: 'default',
});

function codepointsOf(emoji: string): string[] {
  return Array.from(emoji, (char) => char.codePointAt(0)!.toString(16));
}

/** Noto filename key: lowercase hex joined by `_`, variation selector FE0F dropped. */
function notoKey(codepoints: string[]): string {
  return codepoints.filter((cp) => cp !== 'fe0f').join('_');
}

function notoUrlForKey(key: string): string | undefined {
  return notoUrls[`./noto/emoji_u${key}.svg`];
}

/** Emoji character for an icon, e.g. to store as a default avatar or reward icon. */
export function emojiFor(name: IconName): string {
  return String.fromCodePoint(...iconCodepoints[name].split('_').map((hex) => parseInt(hex, 16)));
}

export function iconUrl(name: IconName): string | undefined {
  return notoUrlForKey(notoKey(iconCodepoints[name].split('_')));
}

/** Noto SVG for an arbitrary emoji string, if it is one of the shipped files. */
export function notoUrlForEmoji(emoji: string): string | undefined {
  const trimmed = emoji.trim();
  if (!trimmed) return undefined;
  return notoUrlForKey(notoKey(codepointsOf(trimmed)));
}

export const CHILD_AVATAR_ICONS: IconName[] = [
  'avatar.fox',
  'avatar.unicorn',
  'avatar.panda',
  'avatar.lion',
  'avatar.rocket',
  'avatar.dino',
];
