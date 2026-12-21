/** Avatar chooser rendered with Noto Emoji (a native <select> can only show system emoji). */

import { useI18n, type TranslationKey } from '../../../i18n';
import { Emoji } from '../../../icons/Icon';
import { CHILD_AVATAR_ICONS, emojiFor, type IconName } from '../../../icons/iconMap';

const AVATAR_LABEL_KEYS: Partial<Record<IconName, TranslationKey>> = {
  'avatar.fox': 'avatarFox',
  'avatar.unicorn': 'avatarUnicorn',
  'avatar.panda': 'avatarPanda',
  'avatar.lion': 'avatarLion',
  'avatar.rocket': 'avatarRocket',
  'avatar.dino': 'avatarDino',
};

interface AvatarPickerProps {
  value: string;
  onChange: (avatar: string) => void;
  label: string;
}

export function AvatarPicker({ value, onChange, label }: AvatarPickerProps) {
  const { t } = useI18n();
  return (
    <div className="avatar-picker" role="radiogroup" aria-label={label}>
      {CHILD_AVATAR_ICONS.map((name) => {
        const avatar = emojiFor(name);
        const labelKey = AVATAR_LABEL_KEYS[name];
        return (
          <button
            key={name}
            type="button"
            role="radio"
            aria-checked={value === avatar}
            aria-label={labelKey ? t(labelKey) : undefined}
            className={`avatar-option ${value === avatar ? 'selected' : ''}`}
            onClick={() => onChange(avatar)}
          >
            <Emoji char={avatar} size={24} />
          </button>
        );
      })}
    </div>
  );
}
