/**
 * Child "Look" settings: pick Playful / Warm / Calm for your own board.
 * The parent-side lock makes the cards read-only. Theme changes are applied
 * optimistically by the caller (`onChangeTheme`), which reverts on failure.
 */

import { useState } from 'react';
import { CHILD_THEMES, type ChildProfile, type ChildTheme } from '../../../shared/types';
import { useI18n } from '../../i18n';
import { Icon } from '../../icons/Icon';
import { THEME_DESCRIPTION_KEYS, THEME_LABEL_KEYS } from '../../theme/labels';
import { themes } from '../../theme/tokens';

interface ChildLookSettingsProps {
  child: ChildProfile;
  onChangeTheme: (theme: ChildTheme) => Promise<void>;
}

/** Miniature board drawn with the given theme's own tokens. */
export function ThemePreview({ theme }: { theme: ChildTheme }) {
  const { palette, derived, fontHeading, radius } = themes[theme];
  const small = Math.max(4, Math.round(radius / 3));
  return (
    <span
      className="theme-preview"
      aria-hidden="true"
      style={{ background: palette.surface, borderRadius: small + 2 }}
    >
      <span
        className="theme-preview-bar"
        style={{ background: `linear-gradient(135deg, ${palette.text}, ${derived.primaryStrong})` }}
      />
      <span
        className="theme-preview-card"
        style={{ background: palette.cardTint, borderRadius: small, color: palette.text, fontFamily: fontHeading }}
      >
        Aa
        <span className="theme-preview-dots">
          <span style={{ background: palette.primary }} />
          <span style={{ background: palette.accent }} />
          <span style={{ background: palette.secondary }} />
        </span>
      </span>
      <span
        className="theme-preview-button"
        style={{ background: derived.primaryStrong, borderRadius: small }}
      />
    </span>
  );
}

export function ChildLookSettings({ child, onChangeTheme }: ChildLookSettingsProps) {
  const { t } = useI18n();
  const [error, setError] = useState('');
  const locked = child.themeLocked;

  const select = async (theme: ChildTheme) => {
    if (locked || theme === child.theme) return;
    setError('');
    try {
      await onChangeTheme(theme);
    } catch {
      setError(t('themeChangeFailed'));
    }
  };

  return (
    <section className="settings-section look-settings" aria-labelledby="look-settings-title">
      <h3 id="look-settings-title">
        <Icon name="settings.look" /> {t('look')}
      </h3>
      {locked ? (
        <p className="look-locked">
          <Icon name="status.lock" /> {t('lockedByParent')}
        </p>
      ) : (
        <p className="modal-intro">{t('lookIntro')}</p>
      )}
      {error && (
        <div className="error-banner" role="alert">
          {error}
        </div>
      )}
      <div className="look-options" role="radiogroup" aria-labelledby="look-settings-title">
        {CHILD_THEMES.map((theme) => {
          const selected = child.theme === theme;
          return (
            <button
              key={theme}
              type="button"
              role="radio"
              aria-checked={selected}
              disabled={locked}
              className={`look-card ${selected ? 'selected' : ''}`}
              onClick={() => select(theme)}
            >
              <ThemePreview theme={theme} />
              <span className="look-card-name">{t(THEME_LABEL_KEYS[theme])}</span>
              <span className="look-card-desc">{t(THEME_DESCRIPTION_KEYS[theme])}</span>
              {selected && (
                <span className="look-card-check">
                  <Icon name="action.done" /> {t('themeSelected')}
                </span>
              )}
            </button>
          );
        })}
      </div>
    </section>
  );
}
