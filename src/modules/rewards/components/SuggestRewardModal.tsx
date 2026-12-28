import { useState, type FormEvent } from 'react';
import { useI18n } from '../../../i18n';
import { Icon } from '../../../icons/Icon';
import { emojiFor } from '../../../icons/iconMap';

interface SuggestRewardModalProps {
  onClose: () => void;
  onSubmit: (payload: {
    title: string;
    description: string;
    icon: string;
  }) => Promise<void>;
}

export function SuggestRewardModal({
  onClose,
  onSubmit,
}: SuggestRewardModalProps) {
  const { t } = useI18n();
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [icon, setIcon] = useState(emojiFor('default.reward'));
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setSaving(true);
    setError('');
    try {
      await onSubmit({ title, description, icon });
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : t('rewardSuggestFailed'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-card" onClick={(event) => event.stopPropagation()}>
        <div className="modal-header">
          <h2 style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <Icon name="action.gift" size={20} /> {t('suggestRewardTitle')}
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
          {error && <div className="error-banner">{error}</div>}
          <p className="field-help">{t('suggestRewardIntro')}</p>
          <div className="field">
            <label>{t('rewardTitle')}</label>
            <input
              value={title}
              onChange={(event) => setTitle(event.target.value)}
              placeholder={t('rewardPlaceholder')}
              required
            />
          </div>
          <div className="field">
            <label>{t('detailsOptional')}</label>
            <textarea
              value={description}
              onChange={(event) => setDescription(event.target.value)}
              placeholder={t('rewardDescPlaceholder')}
            />
          </div>
          <div className="field">
            <label>{t('emojiIcon')}</label>
            <input
              value={icon}
              onChange={(event) => setIcon(event.target.value)}
              maxLength={4}
            />
          </div>
          <div className="modal-footer">
            <button type="button" className="btn btn-ghost" onClick={onClose}>
              {t('cancel')}
            </button>
            <button type="submit" className="btn btn-warning" disabled={saving}>
              {saving ? t('sending') : t('sendToParents')}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
