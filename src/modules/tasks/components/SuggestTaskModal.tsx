/**
 * Modal dialog allowing the child to suggest an extra task
 * for parents to review, estimate points for, and approve into Backlog.
 */

import { useState, type FormEvent } from 'react';
import type { Category } from '../../../../shared/types';
import { useI18n } from '../../../i18n';
import { Icon } from '../../../icons/Icon';

interface SuggestTaskModalProps {
  categories: Category[];
  onClose: () => void;
  onSubmit: (payload: {
    title: string;
    description: string;
    categoryId: string;
  }) => Promise<void>;
}

export function SuggestTaskModal({
  categories,
  onClose,
  onSubmit,
}: SuggestTaskModalProps) {
  const { t, translateCategoryName } = useI18n();
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [categoryId, setCategoryId] = useState(categories[0]?._id || '');
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await onSubmit({ title, description, categoryId });
      onClose();
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-card" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2 style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <Icon name="action.suggest" size={20} /> {t('suggestTitle')}
          </h2>
          <button
            className="btn btn-ghost btn-sm"
            onClick={onClose}
            aria-label={t('close')}
          >
            <Icon name="action.close" />
          </button>
        </div>

        <form className="form-grid" onSubmit={handleSubmit}>
          <p style={{ margin: 0, fontSize: '0.86rem', color: 'var(--text-muted)' }}>
            {t('suggestIntro')}
          </p>

          <div className="field">
            <label>{t('whatToDo')}</label>
            <input
              placeholder={t('suggestPlaceholder')}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              required
            />
          </div>

          <div className="field">
            <label>{t('detailsOptional')}</label>
            <textarea
              placeholder={t('suggestDescPlaceholder')}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
            />
          </div>

          <div className="field">
            <label>{t('category')}</label>
            <select
              value={categoryId}
              onChange={(e) => setCategoryId(e.target.value)}
            >
              {categories.map((c) => (
                <option key={c._id} value={c._id}>
                  {c.icon} {translateCategoryName(c.name)}
                </option>
              ))}
            </select>
          </div>

          <div className="modal-footer">
            <button type="button" className="btn btn-ghost" onClick={onClose}>
              {t('cancel')}
            </button>
            <button type="submit" className="btn btn-primary" disabled={saving}>
              {saving ? t('sending') : t('sendToParents')}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
