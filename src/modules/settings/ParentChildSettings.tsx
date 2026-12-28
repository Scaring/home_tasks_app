/**
 * Parent per-child settings: theme, age mode and theme lock.
 * Rendered only behind the parent PIN (see `ParentPinGate`). The parent view
 * itself stays Calm; each child's own theme colour appears only as an avatar ring.
 */

import { useState, type CSSProperties, type FormEvent } from 'react';
import {
  AGE_MODES,
  CHILD_THEMES,
  type AgeMode,
  type ChildProfile,
  type ChildTheme,
} from '../../../shared/types';
import { useI18n } from '../../i18n';
import { Emoji, Icon } from '../../icons/Icon';
import { AGE_MODE_LABEL_KEYS, THEME_LABEL_KEYS } from '../../theme/labels';
import { themes } from '../../theme/tokens';

type ChildSettingsPatch = { theme?: ChildTheme; ageMode?: AgeMode; themeLocked?: boolean };

interface ParentPinGateProps {
  onUnlock: (pin: string) => Promise<boolean>;
}

/** Inline PIN prompt shown when the parent signed in without entering the PIN in this session. */
export function ParentPinGate({ onUnlock }: ParentPinGateProps) {
  const { t } = useI18n();
  const [pin, setPin] = useState('');
  const [error, setError] = useState('');
  const [checking, setChecking] = useState(false);

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setError('');
    setChecking(true);
    try {
      if (!(await onUnlock(pin))) setError(t('pinIncorrect'));
    } catch {
      setError(t('pinError'));
    } finally {
      setChecking(false);
    }
  };

  return (
    <form className="settings-section pin-gate form-grid" onSubmit={handleSubmit}>
      <h3>
        <Icon name="status.lock" /> {t('parentAccess')}
      </h3>
      <p className="modal-intro">{t('parentPinRequired')}</p>
      {error && (
        <div className="error-banner" role="alert">
          {error}
        </div>
      )}
      <div className="field">
        <label htmlFor="parent-settings-pin">{t('pinLabel')}</label>
        <input
          id="parent-settings-pin"
          type="password"
          inputMode="numeric"
          autoComplete="current-password"
          value={pin}
          onChange={(event) => setPin(event.target.value)}
          required
        />
      </div>
      <button type="submit" className="btn btn-primary" disabled={checking || !pin.trim()}>
        {checking ? t('checking') : t('unlock')}
      </button>
    </form>
  );
}

interface ParentChildSettingsProps {
  children: ChildProfile[];
  onUpdate: (childId: string, patch: ChildSettingsPatch) => Promise<void>;
}

export function ParentChildSettings({ children, onUpdate }: ParentChildSettingsProps) {
  const { t } = useI18n();
  const [savingChildId, setSavingChildId] = useState<string | null>(null);
  const [error, setError] = useState('');

  const save = async (childId: string, patch: ChildSettingsPatch) => {
    setError('');
    setSavingChildId(childId);
    try {
      await onUpdate(childId, patch);
    } catch (err) {
      setError(err instanceof Error ? err.message : t('childSettingsSaveFailed'));
    } finally {
      setSavingChildId(null);
    }
  };

  return (
    <section className="settings-section" aria-labelledby="child-look-settings-title">
      <h3 id="child-look-settings-title">
        <Icon name="settings.look" /> {t('childLookSettings')}
      </h3>
      <p className="modal-intro">{t('childLookSettingsHelp')}</p>
      {error && (
        <div className="error-banner" role="alert">
          {error}
        </div>
      )}
      <div className="child-look-rows">
        {children.map((child) => {
          const saving = savingChildId === child._id;
          const ringStyle = { '--child-ring': themes[child.theme].palette.primary } as CSSProperties;
          return (
            <div className="child-look-row" key={child._id}>
              <div className="child-look-name">
                <span className="child-theme-ring" style={ringStyle}>
                  <Emoji char={child.avatar} size={26} />
                </span>
                <strong>{child.name}</strong>
                {saving && <span className="child-look-saving">{t('saving')}</span>}
              </div>
              <div className="field">
                <label htmlFor={`theme-${child._id}`}>{t('theme')}</label>
                <select
                  id={`theme-${child._id}`}
                  value={child.theme}
                  disabled={saving}
                  onChange={(event) => save(child._id, { theme: event.target.value as ChildTheme })}
                >
                  {CHILD_THEMES.map((theme) => (
                    <option key={theme} value={theme}>
                      {t(THEME_LABEL_KEYS[theme])}
                    </option>
                  ))}
                </select>
              </div>
              <div className="field">
                <label htmlFor={`age-${child._id}`}>{t('ageMode')}</label>
                <select
                  id={`age-${child._id}`}
                  value={child.ageMode}
                  disabled={saving}
                  onChange={(event) => save(child._id, { ageMode: event.target.value as AgeMode })}
                >
                  {AGE_MODES.map((ageMode) => (
                    <option key={ageMode} value={ageMode}>
                      {t(AGE_MODE_LABEL_KEYS[ageMode])}
                    </option>
                  ))}
                </select>
              </div>
              <div className="field">
                <span className="field-label" id={`lock-${child._id}`}>
                  {t('themeLock')}
                </span>
                <button
                  type="button"
                  role="switch"
                  aria-checked={child.themeLocked}
                  aria-labelledby={`lock-${child._id}`}
                  className={`lock-toggle ${child.themeLocked ? 'on' : ''}`}
                  disabled={saving}
                  onClick={() => save(child._id, { themeLocked: !child.themeLocked })}
                >
                  <Icon name={child.themeLocked ? 'status.lock' : 'status.unlock'} />
                  {child.themeLocked ? t('themeLockedStatus') : t('themeUnlockedStatus')}
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
