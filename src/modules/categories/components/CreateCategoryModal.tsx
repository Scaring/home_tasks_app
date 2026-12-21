/**
 * Modal dialog allowing parents to create a custom task category
 * with a display name, emoji icon, and badge color.
 */

import { useState, type FormEvent } from 'react';
import { useI18n } from '../../../i18n';
import { Icon } from '../../../icons/Icon';
import { emojiFor } from '../../../icons/iconMap';

interface CreateCategoryModalProps {
  onClose: () => void;
  onCreate: (payload: {
    name: string;
    icon: string;
    color: string;
  }) => Promise<void>;
}

export function CreateCategoryModal({
  onClose,
  onCreate,
}: CreateCategoryModalProps) {
  const { t } = useI18n();
  const [name, setName] = useState('');
  const [icon, setIcon] = useState(emojiFor('default.category'));
  const [color, setColor] = useState('#ec4899');
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await onCreate({ name, icon, color });
      onClose();
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div
        className="modal-card"
        style={{ maxWidth: 400 }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="modal-header">
          <h2>{t('newCategoryTitle')}</h2>
          <button
            className="btn btn-ghost btn-sm"
            onClick={onClose}
            aria-label={t('close')}
          >
            <Icon name="action.close" />
          </button>
        </div>
        <form className="form-grid" onSubmit={handleSubmit}>
          <div className="field">
            <label>{t('categoryName')}</label>
            <input
              placeholder={t('categoryPlaceholder')}
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
            />
          </div>
          <div className="form-row">
            <div className="field">
              <label>{t('emojiIcon')}</label>
              <input
                value={icon}
                onChange={(e) => setIcon(e.target.value)}
                maxLength={4}
              />
            </div>
            <div className="field">
              <label>{t('badgeColor')}</label>
              <input
                type="color"
                value={color}
                onChange={(e) => setColor(e.target.value)}
                style={{ height: 40, padding: 4 }}
              />
            </div>
          </div>
          <div className="modal-footer">
            <button type="button" className="btn btn-ghost" onClick={onClose}>
              {t('cancel')}
            </button>
            <button type="submit" className="btn btn-primary" disabled={saving}>
              {saving ? t('adding') : t('addCategoryBtn')}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
