/**
 * Modal dialog allowing parents to create a new reward with a point cost and icon.
 */

import { useState, type FormEvent } from 'react';
import { X } from 'lucide-react';
import { useI18n } from '../../../i18n';

interface CreateRewardModalProps {
  onClose: () => void;
  onCreate: (payload: {
    title: string;
    description: string;
    costPoints: number;
    icon: string;
  }) => Promise<void>;
}

export function CreateRewardModal({
  onClose,
  onCreate,
}: CreateRewardModalProps) {
  const { t } = useI18n();
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [costPoints, setCostPoints] = useState(50);
  const [icon, setIcon] = useState('🎁');
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await onCreate({ title, description, costPoints, icon });
      onClose();
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div
        className="modal-card"
        style={{ maxWidth: 420 }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="modal-header">
          <h2>{t('createRewardTitle')}</h2>
          <button className="btn btn-ghost btn-sm" onClick={onClose}>
            <X size={16} />
          </button>
        </div>
        <form className="form-grid" onSubmit={handleSubmit}>
          <div className="field">
            <label>{t('rewardTitle')}</label>
            <input
              placeholder={t('rewardPlaceholder')}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              required
            />
          </div>
          <div className="field">
            <label>{t('description')}</label>
            <textarea
              placeholder={t('rewardDescPlaceholder')}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
            />
          </div>
          <div className="form-row">
            <div className="field">
              <label>{t('pointCost')}</label>
              <input
                type="number"
                min={1}
                value={costPoints}
                onChange={(e) => setCostPoints(Number(e.target.value))}
                required
              />
            </div>
            <div className="field">
              <label>{t('emojiIcon')}</label>
              <input
                value={icon}
                onChange={(e) => setIcon(e.target.value)}
                maxLength={4}
              />
            </div>
          </div>
          <div className="modal-footer">
            <button type="button" className="btn btn-ghost" onClick={onClose}>
              {t('cancel')}
            </button>
            <button type="submit" className="btn btn-warning" disabled={saving}>
              {saving ? t('adding') : t('addRewardBtn')}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
