/**
 * Modal dialog prompting for the optional Parent PIN before unlocking
 * parent management controls on a family's board.
 */

import { useState, type FormEvent } from 'react';
import { useI18n } from '../../../i18n';
import { Icon } from '../../../icons/Icon';

interface PinModalProps {
  familyName: string;
  onClose: () => void;
  onVerify: (pin: string) => Promise<boolean>;
}

export function PinModal({ familyName, onClose, onVerify }: PinModalProps) {
  const { t } = useI18n();
  const [pin, setPin] = useState('');
  const [error, setError] = useState('');
  const [checking, setChecking] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setChecking(true);
    try {
      const ok = await onVerify(pin);
      if (!ok) {
        setError(t('pinIncorrect'));
      }
    } catch {
      setError(t('pinError'));
    } finally {
      setChecking(false);
    }
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div
        className="modal-card"
        style={{ maxWidth: 360 }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="modal-header">
          <h2 style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <Icon name="status.lock" size={20} /> {t('parentAccess')}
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
          <p style={{ margin: 0, fontSize: '0.88rem', color: 'var(--text-muted)' }}>
            {t('pinPrompt', { name: familyName })}
          </p>
          {error && <div className="error-banner">{error}</div>}
          <div className="field">
            <label>{t('pinLabel')}</label>
            <input
              type="password"
              autoFocus
              value={pin}
              onChange={(e) => setPin(e.target.value)}
              placeholder={t('pinPlaceholder')}
              required
            />
          </div>
          <div className="modal-footer">
            <button type="button" className="btn btn-ghost" onClick={onClose}>
              {t('cancel')}
            </button>
            <button type="submit" className="btn btn-primary" disabled={checking}>
              {checking ? t('checking') : t('unlock')}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
