/**
 * Modal dialog allowing parents to review a child's suggested task,
 * estimate its point value, optionally configure recurrence/deadline/bonus,
 * and promote it to the active Backlog column.
 */

import { useState, type FormEvent } from 'react';
import type {
  Category,
  ChildProfile,
  Task,
  TaskRecurrence,
} from '../../../../shared/types';
import { useI18n } from '../../../i18n';
import { Icon } from '../../../icons/Icon';

interface ApproveSuggestionModalProps {
  suggestion: Task;
  categories: Category[];
  children: ChildProfile[];
  onClose: () => void;
  onApprove: (
    taskId: string,
    payload: {
      points: number;
      bonusPoints: number;
      deadline?: string;
      recurrence: TaskRecurrence;
      categoryId: string;
      childIds?: string[];
    }
  ) => Promise<void>;
}

export function ApproveSuggestionModal({
  suggestion,
  categories,
  children,
  onClose,
  onApprove,
}: ApproveSuggestionModalProps) {
  const { t, translateCategoryName } = useI18n();
  const [points, setPoints] = useState(15);
  const [bonusPoints, setBonusPoints] = useState(0);
  const [deadline, setDeadline] = useState('');
  const [deadlineEnabled, setDeadlineEnabled] = useState(false);
  const [recurrence, setRecurrence] = useState<TaskRecurrence>('one-time');
  const [categoryId, setCategoryId] = useState(
    suggestion.categoryId || categories[0]?._id || ''
  );
  const [saving, setSaving] = useState(false);
  const [childIds, setChildIds] = useState([suggestion.childId]);

  const handleRecurrenceChange = (nextRecurrence: TaskRecurrence) => {
    setRecurrence(nextRecurrence);
    setDeadline('');
    setBonusPoints(0);
  };

  const handleDeadlineEnabledChange = (enabled: boolean) => {
    setDeadlineEnabled(enabled);
    if (!enabled) {
      setDeadline('');
      setBonusPoints(0);
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await onApprove(suggestion._id, {
        points,
        bonusPoints: deadline ? bonusPoints : 0,
        deadline: deadline
          ? recurrence === 'daily'
            ? deadline
            : new Date(deadline).toISOString()
          : undefined,
        recurrence,
        categoryId,
        childIds,
      });
      onClose();
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-card" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2>{t('approveSuggestionTitle')}</h2>
          <button
            className="btn btn-ghost btn-sm"
            onClick={onClose}
            aria-label={t('close')}
          >
            <Icon name="action.close" />
          </button>
        </div>

        <div
          style={{
            background: 'var(--color-primary-soft)',
            border: '1px solid var(--color-primary-strong)',
            borderRadius: 'var(--radius-sm)',
            padding: 12,
            marginBottom: 14,
          }}
        >
          <div style={{ fontWeight: 800 }}>{suggestion.title}</div>
          {suggestion.description && (
            <div
              style={{
                fontSize: '0.84rem',
                color: 'var(--text-muted)',
                marginTop: 4,
              }}
            >
              {suggestion.description}
            </div>
          )}
        </div>

        <form className="form-grid" onSubmit={handleSubmit}>
          <div className="field">
            <label>{t('assignTo')}</label>
            <div className="child-checkbox-list">
              {children.map((child) => (
                <label key={child._id} className="child-checkbox">
                  <input
                    type="checkbox"
                    checked={childIds.includes(child._id)}
                    onChange={(event) =>
                      setChildIds((current) =>
                        event.target.checked
                          ? [...current, child._id]
                          : current.filter((id) => id !== child._id)
                      )
                    }
                  />
                  {child.avatar} {child.name}
                </label>
              ))}
            </div>
          </div>
          <div className="form-row">
            <div className="field">
              <label>{t('estimatedPoints')}</label>
              <input
                type="number"
                min={1}
                value={points}
                onChange={(e) => setPoints(Number(e.target.value))}
                required
              />
            </div>
          </div>

          <div className="form-row">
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
            <div className="field">
              <label>{t('frequency')}</label>
              <select
                value={recurrence}
                onChange={(e) =>
                  handleRecurrenceChange(e.target.value as TaskRecurrence)
                }
              >
                <option value="one-time">{t('oneTimeTask')}</option>
                <option value="daily">{t('dailyTask')}</option>
              </select>
            </div>
          </div>

          <label style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <input
              type="checkbox"
              checked={deadlineEnabled}
              onChange={(e) => handleDeadlineEnabledChange(e.target.checked)}
            />
            {t('setDeadline')}
          </label>
          {deadlineEnabled && (
            <>
              <div className="field">
                <label>
                  {t(
                    recurrence === 'daily'
                      ? 'dailyDeadlineOptional'
                      : 'deadlineShort'
                  )}
                </label>
                <input
                  type={recurrence === 'daily' ? 'time' : 'datetime-local'}
                  value={deadline}
                  onChange={(e) => setDeadline(e.target.value)}
                  required
                />
              </div>
              <div className="field">
                <label>{t('earlyBirdShort')}</label>
                <input
                  type="number"
                  min={0}
                  value={bonusPoints}
                  onChange={(e) => setBonusPoints(Number(e.target.value))}
                />
              </div>
            </>
          )}

          <div className="modal-footer">
            <button type="button" className="btn btn-ghost" onClick={onClose}>
              {t('cancel')}
            </button>
            <button
              type="submit"
              className="btn btn-success"
              disabled={saving || childIds.length === 0}
            >
              {saving ? t('approving') : t('approveToBacklog')}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
