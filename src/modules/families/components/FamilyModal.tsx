/**
 * Modal dialog for application settings and family creation.
 * Child view: language + own "Look". Parent view (behind the PIN): manage
 * children plus each child's theme, age mode and theme lock.
 */

import { useState, type FormEvent } from 'react';
import { useI18n, type Language } from '../../../i18n';
import {
  AGE_MODES,
  DEFAULT_AGE_MODE,
  type AgeMode,
  type ChildProfile,
  type ChildTheme,
  type FamilySummary,
  type MemberRole,
} from '../../../../shared/types';
import { Emoji, Icon } from '../../../icons/Icon';
import { emojiFor } from '../../../icons/iconMap';
import { AGE_MODE_LABEL_KEYS } from '../../../theme/labels';
import { ChildLookSettings } from '../../settings/ChildLookSettings';
import { ParentChildSettings, ParentPinGate } from '../../settings/ParentChildSettings';
import { AvatarPicker } from './AvatarPicker';

type NewChild = { name: string; avatar: string; ageMode: AgeMode };

interface FamilyModalProps {
  onClose: () => void;
  family?: FamilySummary;
  role?: MemberRole;
  activeChild?: ChildProfile;
  hasParentAuth?: boolean;
  onCreate: (payload: {
    name: string;
    parents: Array<{ name: string; avatar: string }>;
    children: NewChild[];
    parentPin?: string;
  }) => Promise<void>;
  onAddChild?: (payload: { name: string; avatar?: string; ageMode?: AgeMode }) => Promise<void>;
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

function AgeModeSelect({
  id,
  value,
  onChange,
}: {
  id?: string;
  value: AgeMode;
  onChange: (ageMode: AgeMode) => void;
}) {
  const { t } = useI18n();
  return (
    <select
      id={id}
      aria-label={t('ageMode')}
      value={value}
      onChange={(event) => onChange(event.target.value as AgeMode)}
    >
      {AGE_MODES.map((ageMode) => (
        <option key={ageMode} value={ageMode}>
          {t(AGE_MODE_LABEL_KEYS[ageMode])}
        </option>
      ))}
    </select>
  );
}

export function FamilyModal({
  onClose,
  family,
  role = 'parent',
  activeChild,
  hasParentAuth = false,
  onCreate,
  onAddChild,
  onUpdateChild,
  onRemoveChild,
  onUnlockParent,
  onChangeOwnTheme,
  onUpdateChildSettings,
}: FamilyModalProps) {
  const { lang, setLang, t } = useI18n();
  const [name, setName] = useState('');
  const [parent1, setParent1] = useState('');
  const [hasSecondParent, setHasSecondParent] = useState(true);
  const [parent2, setParent2] = useState('');
  const [children, setChildren] = useState<NewChild[]>([
    { name: '', avatar: emojiFor('avatar.fox'), ageMode: DEFAULT_AGE_MODE },
  ]);
  const [newChildName, setNewChildName] = useState('');
  const [newChildAvatar, setNewChildAvatar] = useState(emojiFor('avatar.fox'));
  const [newChildAgeMode, setNewChildAgeMode] = useState<AgeMode>(DEFAULT_AGE_MODE);
  const [editedChildNames, setEditedChildNames] = useState<Record<string, string>>({});
  const [parentPin, setParentPin] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const updateNewChild = (index: number, patch: Partial<NewChild>) =>
    setChildren((current) =>
      current.map((item, itemIndex) => (itemIndex === index ? { ...item, ...patch } : item))
    );

  /** Validates member inputs and delegates creation to the parent handler. */
  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');

    const parents = [{ name: parent1.trim(), avatar: emojiFor('avatar.parent-1') }];
    if (hasSecondParent && parent2.trim()) {
      parents.push({ name: parent2.trim(), avatar: emojiFor('avatar.parent-2') });
    }

    if (!name.trim() || !parents[0].name || children.some((child) => !child.name.trim())) {
      setError(t('familyRequiredErr'));
      return;
    }

    setSubmitting(true);
    try {
      await onCreate({
        name: name.trim(),
        parents,
        children: children.map((child) => ({ ...child, name: child.name.trim() })),
        parentPin: parentPin.trim() || undefined,
      });
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create family');
    } finally {
      setSubmitting(false);
    }
  };

  const showParentSettings = family && role === 'parent';

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div
        className={`modal-card ${showParentSettings ? 'modal-wide' : ''}`}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="modal-header">
          <h2>
            {family && <Icon name="nav.settings" />}
            {family ? t('settings') : t('createFamilyTitle')}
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

        {family ? (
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
                      disabled={submitting || !newChildName.trim() || family.children.length >= 6}
                      onClick={async () => {
                        if (!onAddChild) return;
                        setSubmitting(true);
                        setError('');
                        try {
                          await onAddChild({
                            name: newChildName.trim(),
                            avatar: newChildAvatar,
                            ageMode: newChildAgeMode,
                          });
                          setNewChildName('');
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
        ) : (
        <form className="form-grid" onSubmit={handleSubmit}>
          {error && <div className="error-banner">{error}</div>}

          <div className="field">
            <label>{t('familyName')}</label>
            <input
              placeholder={t('familyNamePlaceholder')}
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
            />
          </div>

          <div className="field">
            <label>{t('parent1Name')}</label>
            <input
              placeholder={t('parent1Placeholder')}
              value={parent1}
              onChange={(e) => setParent1(e.target.value)}
              required
            />
          </div>

          <div className="field">
            <label style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <input
                type="checkbox"
                style={{ width: 'auto', minHeight: 0 }}
                checked={hasSecondParent}
                onChange={(e) => setHasSecondParent(e.target.checked)}
              />
              {t('addSecondParent')}
            </label>
            {hasSecondParent && (
              <input
                placeholder={t('parent2Placeholder')}
                value={parent2}
                onChange={(e) => setParent2(e.target.value)}
              />
            )}
          </div>

          <div className="field">
            <label>{t('children')}</label>
            {children.map((child, index) => (
              <div className="new-child-block" key={index}>
                <div className="child-edit-row">
                  <input
                    placeholder={t('childNamePlaceholder')}
                    aria-label={t('childName')}
                    value={child.name}
                    onChange={(event) => updateNewChild(index, { name: event.target.value })}
                    required
                  />
                  <AgeModeSelect
                    value={child.ageMode}
                    onChange={(ageMode) => updateNewChild(index, { ageMode })}
                  />
                  {children.length > 1 && (
                    <button
                      type="button"
                      className="btn btn-danger btn-sm"
                      onClick={() => setChildren((current) =>
                        current.filter((_, itemIndex) => itemIndex !== index)
                      )}
                    >
                      {t('removeChild')}
                    </button>
                  )}
                </div>
                <AvatarPicker
                  label={t('childAvatar')}
                  value={child.avatar}
                  onChange={(avatar) => updateNewChild(index, { avatar })}
                />
              </div>
            ))}
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              disabled={children.length >= 6}
              onClick={() => setChildren((current) => [
                ...current,
                { name: '', avatar: emojiFor('avatar.unicorn'), ageMode: DEFAULT_AGE_MODE },
              ])}
            >
              {t('addChild')}
            </button>
          </div>

          <div className="field">
            <label>{t('parentPinLabel')}</label>
            <input
              type="password"
              placeholder={t('parentPinPlaceholder')}
              value={parentPin}
              onChange={(e) => setParentPin(e.target.value)}
              maxLength={8}
            />
          </div>

          <div className="modal-footer">
            <button type="button" className="btn btn-ghost" onClick={onClose}>
              {t('cancel')}
            </button>
            <button
              type="submit"
              className="btn btn-primary"
              disabled={submitting}
            >
              {submitting ? t('creating') : t('createFamilyBtn')}
            </button>
          </div>
        </form>
        )}
      </div>
    </div>
  );
}
