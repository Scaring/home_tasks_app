import { useState, type FormEvent } from 'react';
import { X } from 'lucide-react';
import type { Category, Task, TaskRecurrence } from '../../shared/types';
import { useI18n } from '../i18n';

/* 1. Create Task Modal */
export function CreateTaskModal({
  categories,
  onClose,
  onCreate,
}: {
  categories: Category[];
  onClose: () => void;
  onCreate: (payload: {
    title: string;
    description: string;
    categoryId: string;
    points: number;
    bonusPoints: number;
    deadline?: string;
    recurrence: TaskRecurrence;
  }) => Promise<void>;
}) {
  const { t, translateCategoryName } = useI18n();
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [categoryId, setCategoryId] = useState(categories[0]?._id || '');
  const [points, setPoints] = useState(15);
  const [bonusPoints, setBonusPoints] = useState(5);
  const [deadline, setDeadline] = useState('');
  const [recurrence, setRecurrence] = useState<TaskRecurrence>('one-time');
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await onCreate({
        title,
        description,
        categoryId,
        points,
        bonusPoints,
        deadline: deadline ? new Date(deadline).toISOString() : undefined,
        recurrence,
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
          <button className="btn btn-ghost btn-sm" onClick={onClose}>
            <X size={16} />
          </button>
        </div>
        <form className="form-grid" onSubmit={handleSubmit}>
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
                onChange={(e) => setRecurrence(e.target.value as TaskRecurrence)}
              >
                <option value="one-time">{t('oneTimeTask')}</option>
                <option value="daily">{t('dailyTask')}</option>
              </select>
            </div>
          </div>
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
            <div className="field">
              <label>{t('earlyBirdBonus')}</label>
              <input
                type="number"
                min={0}
                value={bonusPoints}
                onChange={(e) => setBonusPoints(Number(e.target.value))}
              />
            </div>
          </div>
          <div className="field">
            <label>{t('deadlineOptional')}</label>
            <input
              type="datetime-local"
              value={deadline}
              onChange={(e) => setDeadline(e.target.value)}
            />
          </div>
          <div className="modal-footer">
            <button type="button" className="btn btn-ghost" onClick={onClose}>
              {t('cancel')}
            </button>
            <button type="submit" className="btn btn-primary" disabled={saving}>
              {saving ? t('creating') : t('createQuestBtn')}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

/* 2. Create Category Modal */
export function CreateCategoryModal({
  onClose,
  onCreate,
}: {
  onClose: () => void;
  onCreate: (payload: { name: string; icon: string; color: string }) => Promise<void>;
}) {
  const { t } = useI18n();
  const [name, setName] = useState('');
  const [icon, setIcon] = useState('🎨');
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
      <div className="modal-card" style={{ maxWidth: 400 }} onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2>{t('newCategoryTitle')}</h2>
          <button className="btn btn-ghost btn-sm" onClick={onClose}>
            <X size={16} />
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
              <input value={icon} onChange={(e) => setIcon(e.target.value)} maxLength={4} />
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

/* 3. Create Reward Modal */
export function CreateRewardModal({
  onClose,
  onCreate,
}: {
  onClose: () => void;
  onCreate: (payload: {
    title: string;
    description: string;
    costPoints: number;
    icon: string;
  }) => Promise<void>;
}) {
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
      <div className="modal-card" style={{ maxWidth: 420 }} onClick={(e) => e.stopPropagation()}>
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
              <input value={icon} onChange={(e) => setIcon(e.target.value)} maxLength={4} />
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

/* 4. Approve & Estimate Child Suggestion Modal */
export function ApproveSuggestionModal({
  suggestion,
  categories,
  onClose,
  onApprove,
}: {
  suggestion: Task;
  categories: Category[];
  onClose: () => void;
  onApprove: (
    taskId: string,
    payload: {
      points: number;
      bonusPoints: number;
      deadline?: string;
      recurrence: TaskRecurrence;
      categoryId: string;
    }
  ) => Promise<void>;
}) {
  const { t, translateCategoryName } = useI18n();
  const [points, setPoints] = useState(15);
  const [bonusPoints, setBonusPoints] = useState(5);
  const [deadline, setDeadline] = useState('');
  const [recurrence, setRecurrence] = useState<TaskRecurrence>('one-time');
  const [categoryId, setCategoryId] = useState(
    suggestion.categoryId || categories[0]?._id || ''
  );
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await onApprove(suggestion._id, {
        points,
        bonusPoints,
        deadline: deadline ? new Date(deadline).toISOString() : undefined,
        recurrence,
        categoryId,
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
          <button className="btn btn-ghost btn-sm" onClick={onClose}>
            <X size={16} />
          </button>
        </div>

        <div
          style={{
            background: '#f5f3ff',
            border: '1px solid #ddd6fe',
            borderRadius: 10,
            padding: 12,
            marginBottom: 14,
          }}
        >
          <div style={{ fontWeight: 800 }}>{suggestion.title}</div>
          {suggestion.description && (
            <div style={{ fontSize: '0.84rem', color: 'var(--text-muted)', marginTop: 4 }}>
              {suggestion.description}
            </div>
          )}
        </div>

        <form className="form-grid" onSubmit={handleSubmit}>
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
            <div className="field">
              <label>{t('earlyBirdShort')}</label>
              <input
                type="number"
                min={0}
                value={bonusPoints}
                onChange={(e) => setBonusPoints(Number(e.target.value))}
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
                onChange={(e) => setRecurrence(e.target.value as TaskRecurrence)}
              >
                <option value="one-time">{t('oneTimeTask')}</option>
                <option value="daily">{t('dailyTask')}</option>
              </select>
            </div>
          </div>

          <div className="field">
            <label>{t('deadlineShort')}</label>
            <input
              type="datetime-local"
              value={deadline}
              onChange={(e) => setDeadline(e.target.value)}
            />
          </div>

          <div className="modal-footer">
            <button type="button" className="btn btn-ghost" onClick={onClose}>
              {t('cancel')}
            </button>
            <button type="submit" className="btn btn-success" disabled={saving}>
              {saving ? t('approving') : t('approveToBacklog')}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
