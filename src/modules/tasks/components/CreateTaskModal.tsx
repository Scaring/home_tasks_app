/**
 * Modal dialog allowing parents to create a new quest (one-time or daily)
 * with optional deadline and early-bird bonus points.
 */

import { useState, type FormEvent } from 'react';
import type {
  Category,
  ChildProfile,
  TaskRecurrence,
} from '../../../../shared/types';
import { useI18n } from '../../../i18n';
import { Icon } from '../../../icons/Icon';

interface CreateTaskModalProps {
  categories: Category[];
  children: ChildProfile[];
  onClose: () => void;
  onCreate: (payload: {
    title: string;
    description: string;
    categoryId: string;
    points: number;
    bonusPoints: number;
    deadline?: string;
    recurrence: TaskRecurrence;
    childIds: string[];
  }) => Promise<void>;
}

export function CreateTaskModal({
  categories,
  children,
  onClose,
  onCreate,
}: CreateTaskModalProps) {
  const { t, translateCategoryName } = useI18n();
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [categoryId, setCategoryId] = useState(categories[0]?._id || '');
  const [points, setPoints] = useState(15);
  const [bonusPoints, setBonusPoints] = useState(0);
  const [deadline, setDeadline] = useState('');
  const [deadlineEnabled, setDeadlineEnabled] = useState(false);
  const [recurrence, setRecurrence] = useState<TaskRecurrence>('one-time');
  const [saving, setSaving] = useState(false);
  const [childIds, setChildIds] = useState(children.map((child) => child._id));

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
      await onCreate({
        title,
        description,
        categoryId,
        points,
        bonusPoints: deadline ? bonusPoints : 0,
        deadline: deadline
          ? recurrence === 'daily'
            ? deadline
            : new Date(deadline).toISOString()
          : undefined,
        recurrence,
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
          <h2>{t('createQuestTitle')}</h2>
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
          <div className="field">
            <label>{t('questTitle')}</label>
            <input
              placeholder={t('questTitlePlaceholder')}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              required
            />
          </div>
          <div className="field">
            <label>{t('description')}</label>
            <textarea
              placeholder={t('questDescPlaceholder')}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
            />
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
          <div className="form-row">
            <div className="field">
              <label>{t('rewardPoints')}</label>
              <input
                type="number"
                min={1}
                value={points}
                onChange={(e) => setPoints(Number(e.target.value))}
                required
              />
            </div>
          </div>
          {deadlineEnabled && (
            <>
              <div className="field">
                <label>
                  {t(
                    recurrence === 'daily'
                      ? 'dailyDeadlineOptional'
                      : 'deadlineOptional'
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
                <label>{t('earlyBirdBonus')}</label>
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
              className="btn btn-primary"
              disabled={saving || childIds.length === 0}
            >
              {saving ? t('creating') : t('createQuestBtn')}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
