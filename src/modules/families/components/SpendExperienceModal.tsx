/**
 * Modal dialog allowing the child to convert spendable balance points
 * into Experience Points (XP) at a 1:1 rate to progress toward higher levels.
 */

import { useState, type FormEvent } from 'react';
import { useI18n } from '../../../i18n';
import { Icon } from '../../../icons/Icon';

interface SpendPointsForExperienceModalProps {
  availablePoints: number;
  onClose: () => void;
  onSpend: (points: number) => Promise<void>;
}

export function SpendPointsForExperienceModal({
  availablePoints,
  onClose,
  onSpend,
}: SpendPointsForExperienceModalProps) {
  const { t } = useI18n();
  const [points, setPoints] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const amount = Number(points);
  const isValidAmount =
    Number.isSafeInteger(amount) && amount > 0 && amount <= availablePoints;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!isValidAmount) {
      setError(
        amount > availablePoints
          ? t('pointsExceedBalance')
          : t('pointsMustBePositive')
      );
      return;
    }

    setSaving(true);
    setError('');
    try {
      await onSpend(amount);
      onClose();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : t('experiencePurchaseFailed')
      );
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
          <h2>{t('spendPointsForExperience')}</h2>
          <button
            className="btn btn-ghost btn-sm"
            onClick={onClose}
            aria-label={t('close')}
          >
            <Icon name="action.close" />
          </button>
        </div>
        <form className="form-grid" onSubmit={handleSubmit}>
          <p>{t('experienceConversion')}</p>
          <div className="field">
            <label htmlFor="points-for-experience">{t('pointsToSpend')}</label>
            <input
              id="points-for-experience"
              type="number"
              min={1}
              max={availablePoints}
              step={1}
              value={points}
              onChange={(e) => setPoints(e.target.value)}
              required
            />
            <small>
              {t('availablePointsAmount', { points: availablePoints })}
            </small>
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
            <button
              type="submit"
              className="btn btn-warning"
              disabled={saving || availablePoints < 1}
            >
              {saving ? t('adding') : t('convertToExperience')}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
