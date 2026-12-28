/**
 * Modal dialog for application settings.
 * Child view: language + own "Look". Parent view (behind the PIN): manage
 * children plus each child's theme, age mode and theme lock.
 */

import { useState } from 'react';
import { useI18n, type Language } from '../../../i18n';
import {
  DEFAULT_AGE_MODE,
  type AgeMode,
  type ChildProfile,
  type ChildTheme,
  type FamilySummary,
  type MemberRole,
} from '../../../../shared/types';
import { Emoji, Icon } from '../../../icons/Icon';
import { emojiFor } from '../../../icons/iconMap';
import { ChildLookSettings } from '../../settings/ChildLookSettings';
import { ParentChildSettings, ParentPinGate } from '../../settings/ParentChildSettings';
import { AgeModeSelect } from './AgeModeSelect';
import { AvatarPicker } from './AvatarPicker';

interface FamilyModalProps {
  onClose: () => void;
  family: FamilySummary;
  role?: MemberRole;
  activeChild?: ChildProfile;
  hasParentAuth?: boolean;
  onAddChild?: (payload: {
    name: string;
    avatar?: string;
    ageMode?: AgeMode;
    phone?: string;
  }) => Promise<void>;
  onUpdateChild?: (
    childId: string,
    payload: { name: string }
  ) => Promise<void>;
  onRemoveChild?: (childId: string) => Promise<void>;
  onUnlockParent?: (pin: string) => Promise<boolean>;
  onChangeOwnTheme?: (theme: ChildTheme) => Promise<void>;
  onUpdateChildSettings?: (
    childId: string,
    patch: { theme?: ChildTheme; ageMode?: AgeMode; themeLocked?: boolean }
  ) => Promise<void>;
}

export function FamilyModal({
  onClose,
  family,
  role = 'parent',
  activeChild,
  hasParentAuth = false,
  onAddChild,
  onUpdateChild,
  onRemoveChild,
  onUnlockParent,
  onChangeOwnTheme,
  onUpdateChildSettings,
}: FamilyModalProps) {
  const { lang, setLang, t } = useI18n();
  const [newChildName, setNewChildName] = useState('');
  const [newChildPhone, setNewChildPhone] = useState('');
  const [newChildAvatar, setNewChildAvatar] = useState(emojiFor('avatar.fox'));
  const [newChildAgeMode, setNewChildAgeMode] = useState<AgeMode>(DEFAULT_AGE_MODE);
  const [editedChildNames, setEditedChildNames] = useState<Record<string, string>>({});
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const showParentSettings = role === 'parent';

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div
        className={`modal-card ${showParentSettings ? 'modal-wide' : ''}`}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="modal-header">
          <h2>
            <Icon name="nav.settings" /> {t('settings')}
          </h2>
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            onClick={onClose}
            aria-label={t('close')}
          >
            <Icon name="action.close" />
          </button>
        </div>

        <div className="settings-section">
          <label className="settings-label">{t('language')}</label>
          <div className="language-options" aria-label={t('language')}>
            {([
              ['en', t('english')],
              ['uk', t('ukrainian')],
            ] as Array<[Language, string]>).map(([language, label]) => (
              <button
                key={language}
                type="button"
                className={`language-option ${lang === language ? 'active' : ''}`}
                onClick={() => setLang(language)}
                aria-pressed={lang === language}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

          <div className="form-grid">
            {error && <div className="error-banner">{error}</div>}
            {role === 'child' && activeChild && onChangeOwnTheme && (
              <ChildLookSettings child={activeChild} onChangeTheme={onChangeOwnTheme} />
            )}
            {showParentSettings && !hasParentAuth && onUnlockParent && (
              <ParentPinGate onUnlock={onUnlockParent} />
            )}
            {showParentSettings && hasParentAuth && (
              <section className="settings-section">
                <h3>{t('manageChildren')}</h3>
                <div className="children-fields">
                  {family.children.map((child) => {
                    const editedName = editedChildNames[child._id] ?? child.name;
                    const nameChanged = editedName.trim() !== child.name;
                    return (
                      <div className="child-edit-row child-settings-row" key={child._id}>
                        <span className="child-avatar">
                          <Emoji char={child.avatar} />
                        </span>
                        <input
                          aria-label={t('childName')}
                          value={editedName}
                          onChange={(event) =>
                            setEditedChildNames((current) => ({
                              ...current,
                              [child._id]: event.target.value,
                            }))
                          }
                        />
                        <button
                          type="button"
                          className="btn btn-primary btn-sm"
                          disabled={submitting || !editedName.trim() || !nameChanged}
                          onClick={async () => {
                            if (!onUpdateChild) return;
                            setSubmitting(true);
                            setError('');
                            try {
                              await onUpdateChild(child._id, {
                                name: editedName.trim(),
                              });
                            } catch (err) {
                              setError(
                                err instanceof Error
                                  ? err.message
                                  : t('childRenameFailed')
                              );
                            } finally {
                              setSubmitting(false);
                            }
                          }}
                        >
                          {t('save')}
                        </button>
                        <button
                          type="button"
                          className="btn btn-danger btn-sm"
                          disabled={submitting || family.children.length <= 1}
                          onClick={async () => {
                            if (!onRemoveChild) return;
                            setSubmitting(true);
                            setError('');
                            try {
                              await onRemoveChild(child._id);
                            } catch (err) {
                              setError(err instanceof Error ? err.message : t('childRemoveFailed'));
                            } finally {
                              setSubmitting(false);
                            }
                          }}
                        >
                          {t('removeChild')}
                        </button>
                      </div>
                    );
                  })}
                </div>
                <div className="new-child-block add-child-block">
                  <div className="child-edit-row add-child-row">
                    <input
                      placeholder={t('childNamePlaceholder')}
                      aria-label={t('childName')}
                      value={newChildName}
                      onChange={(event) => setNewChildName(event.target.value)}
                    />
                    <AgeModeSelect value={newChildAgeMode} onChange={setNewChildAgeMode} />
                    <button
                      type="button"
                      className="btn btn-primary btn-sm"
                      disabled={submitting || !newChildName.trim() || !newChildPhone.trim() || family.children.length >= 6}
                      onClick={async () => {
                        if (!onAddChild) return;
                        setSubmitting(true);
                        setError('');
                        try {
                          await onAddChild({
                            name: newChildName.trim(),
                            avatar: newChildAvatar,
                            ageMode: newChildAgeMode,
                            phone: newChildPhone.trim(),
                          });
                          setNewChildName('');
                          setNewChildPhone('');
                        } catch (err) {
                          setError(err instanceof Error ? err.message : t('childAddFailed'));
                        } finally {
                          setSubmitting(false);
                        }
                      }}
                    >
                      {t('addChild')}
                    </button>
                  </div>
                  <div className="field">
                    <input
                      type="tel"
                      placeholder={t('childPhonePlaceholder')}
                      aria-label={t('childPhonePlaceholder')}
                      value={newChildPhone}
                      onChange={(event) => setNewChildPhone(event.target.value)}
                    />
                  </div>
                  <AvatarPicker
                    label={t('childAvatar')}
                    value={newChildAvatar}
                    onChange={setNewChildAvatar}
                  />
                </div>
                <small>{t('maxChildren')}</small>
              </section>
            )}
            {showParentSettings && hasParentAuth && onUpdateChildSettings && (
              <ParentChildSettings children={family.children} onUpdate={onUpdateChildSettings} />
            )}
            <div className="modal-footer">
              <button type="button" className="btn btn-ghost" onClick={onClose}>
                {t('close')}
              </button>
            </div>
          </div>
      </div>
    </div>
  );
}
