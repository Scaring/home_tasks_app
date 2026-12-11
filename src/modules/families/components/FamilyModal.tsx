/**
 * Modal dialog for creating a new family group (1–2 parents, 1 child, optional PIN).
 */

import { useState, type FormEvent } from 'react';
import { X } from 'lucide-react';
import { useI18n } from '../../../i18n';

interface FamilyModalProps {
  onClose: () => void;
  onCreate: (payload: {
    name: string;
    parents: Array<{ name: string; avatar: string }>;
    child: { name: string; avatar: string };
    parentPin?: string;
  }) => Promise<void>;
}

export function FamilyModal({ onClose, onCreate }: FamilyModalProps) {
  const { t } = useI18n();
  const [name, setName] = useState('');
  const [parent1, setParent1] = useState('');
  const [hasSecondParent, setHasSecondParent] = useState(true);
  const [parent2, setParent2] = useState('');
  const [childName, setChildName] = useState('');
  const [childAvatar, setChildAvatar] = useState('🦊');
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

    if (!name.trim() || !parents[0].name || !childName.trim()) {
      setError(t('familyRequiredErr'));
      return;
    }

    setSubmitting(true);
    try {
      await onCreate({
        name: name.trim(),
        parents,
        child: { name: childName.trim(), avatar: childAvatar },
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
          <h2>{t('createFamilyTitle')}</h2>
          <button className="btn btn-ghost btn-sm" onClick={onClose}>
            <X size={16} />
          </button>
        </div>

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

          <div className="form-row">
            <div className="field">
              <label>{t('childName')}</label>
              <input
                placeholder={t('childNamePlaceholder')}
                value={childName}
                onChange={(e) => setChildName(e.target.value)}
                required
              />
            </div>
            <div className="field">
              <label>{t('childAvatar')}</label>
              <select
                value={childAvatar}
                onChange={(e) => setChildAvatar(e.target.value)}
              >
                <option value="🦊">🦊</option>
                <option value="🦁">🦁</option>
                <option value="🐼">🐼</option>
                <option value="🦄">🦄</option>
                <option value="🚀">🚀</option>
                <option value="🦖">🦖</option>
              </select>
            </div>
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
      </div>
    </div>
  );
}
