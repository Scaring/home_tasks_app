/**
 * Modal dialog allowing a parent to manually award bonus points
 * directly to the child's balance.
 */

import { useState, type FormEvent } from 'react';
import { useI18n } from '../../../i18n';
import { Icon } from '../../../icons/Icon';

interface AddPointsModalProps {
  onClose: () => void;
  onAward: (points: number) => Promise<void>;
}

export function AddPointsModal({ onClose, onAward }: AddPointsModalProps) {
  const { t } = useI18n();
  const [points, setPoints] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const amount = Number(points);
    if (!Number.isSafeInteger(amount) || amount <= 0) {
      setError(t('pointsMustBePositive'));
      return;
    }

    setSaving(true);
    setError('');
    try {
      await onAward(amount);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : t('pointsAwardFailed'));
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
          <h2>{t('addPointsTitle')}</h2>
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
            <label htmlFor="points-to-add">{t('pointsAmount')}</label>
            <input
              id="points-to-add"
              type="number"
              min={1}
              step={1}
              value={points}
              onChange={(e) => setPoints(e.target.value)}
              required
            />
          </div>
          {error && (
            <div className="error-banner" role="alert">
              {error}
            </div>
          )}
          <div className="modal-footer">
            <button type="button" className="btn btn-ghost" onClick={onClose}>
              {t('cancel')}
            </button>
            <button type="submit" className="btn btn-primary" disabled={saving}>
              {saving ? t('adding') : t('addPoints')}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
