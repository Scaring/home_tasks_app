/**
 * Modal dialog for application settings and family creation.
 */

import { useState, type FormEvent } from 'react';
import { X } from 'lucide-react';
import { useI18n, type Language } from '../../../i18n';
import type { FamilySummary, MemberRole } from '../../../../shared/types';

interface FamilyModalProps {
  onClose: () => void;
  family?: FamilySummary;
  role?: MemberRole;
  onCreate: (payload: {
    name: string;
    parents: Array<{ name: string; avatar: string }>;
    children: Array<{ name: string; avatar: string }>;
    parentPin?: string;
  }) => Promise<void>;
  onAddChild?: (payload: { name: string; avatar?: string }) => Promise<void>;
  onUpdateChild?: (
    childId: string,
    payload: { name: string }
  ) => Promise<void>;
  onRemoveChild?: (childId: string) => Promise<void>;
}

export function FamilyModal({
  onClose,
  family,
  role = 'parent',
  onCreate,
  onAddChild,
  onUpdateChild,
  onRemoveChild,
}: FamilyModalProps) {
  const { lang, setLang, t } = useI18n();
  const [name, setName] = useState('');
  const [parent1, setParent1] = useState('');
  const [hasSecondParent, setHasSecondParent] = useState(true);
  const [parent2, setParent2] = useState('');
  const [children, setChildren] = useState([{ name: '', avatar: '🦊' }]);
  const [newChildName, setNewChildName] = useState('');
  const [newChildAvatar, setNewChildAvatar] = useState('🦊');
  const [editedChildNames, setEditedChildNames] = useState<Record<string, string>>({});
  const [parentPin, setParentPin] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  /** Validates member inputs and delegates creation to the parent handler. */
  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');

    const parents = [{ name: parent1.trim(), avatar: '🦸‍♀️' }];
    if (hasSecondParent && parent2.trim()) {
      parents.push({ name: parent2.trim(), avatar: '🦸‍♂️' });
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
        children: children.map((child) => ({
          name: child.name.trim(),
          avatar: child.avatar,
        })),
        parentPin: parentPin.trim() || undefined,
      });
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create family');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-card" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2>{family ? t('settings') : t('createFamilyTitle')}</h2>
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            onClick={onClose}
            aria-label={t('close')}
          >
            <X size={16} />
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
            {role === 'parent' && (
              <section className="settings-section">
                <h3>{t('manageChildren')}</h3>
                <div className="children-fields">
                  {family.children.map((child) => {
                    const editedName = editedChildNames[child._id] ?? child.name;
                    const nameChanged = editedName.trim() !== child.name;
                    return (
                      <div className="child-edit-row child-settings-row" key={child._id}>
                        <span className="child-avatar" aria-hidden="true">{child.avatar}</span>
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
                <div className="child-edit-row add-child-row">
                  <input
                    placeholder={t('childNamePlaceholder')}
                    value={newChildName}
                    onChange={(event) => setNewChildName(event.target.value)}
                  />
                  <select
                    aria-label={t('childAvatar')}
                    value={newChildAvatar}
                    onChange={(event) => setNewChildAvatar(event.target.value)}
                  >
                    {['🦊', '🦄', '🐼', '🦁', '🚀', '🦖'].map((avatar) => (
                      <option key={avatar} value={avatar}>{avatar}</option>
                    ))}
                  </select>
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
                <small>{t('maxChildren')}</small>
              </section>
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
                style={{ width: 'auto' }}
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
              <div className="child-edit-row" key={index}>
                <input
                  placeholder={t('childNamePlaceholder')}
                  value={child.name}
                  onChange={(event) =>
                    setChildren((current) =>
                      current.map((item, itemIndex) =>
                        itemIndex === index
                          ? { ...item, name: event.target.value }
                          : item
                      )
                    )
                  }
                  required
                />
                <select
                  value={child.avatar}
                  onChange={(event) =>
                    setChildren((current) =>
                      current.map((item, itemIndex) =>
                        itemIndex === index
                          ? { ...item, avatar: event.target.value }
                          : item
                      )
                    )
                  }
                >
                  {['🦊', '🦁', '🐼', '🦄', '🚀', '🦖'].map((avatar) => (
                    <option key={avatar} value={avatar}>{avatar}</option>
                  ))}
                </select>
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
            ))}
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              disabled={children.length >= 6}
              onClick={() => setChildren((current) => [
                ...current,
                { name: '', avatar: '🦄' },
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
