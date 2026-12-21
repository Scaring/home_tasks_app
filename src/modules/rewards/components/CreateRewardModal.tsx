/**
 * Modal dialog allowing parents to create a new reward with a point cost and icon.
 */

import { useState, type FormEvent } from 'react';
import { useI18n } from '../../../i18n';
import { Icon } from '../../../icons/Icon';
import { emojiFor } from '../../../icons/iconMap';
import type {
  ChildProfile,
  Reward,
  RewardType,
} from '../../../../shared/types';

interface CreateRewardModalProps {
  onClose: () => void;
  children: ChildProfile[];
  suggestion?: Reward;
  onCreate: (payload: {
    title: string;
    description: string;
    costPoints: number;
    icon: string;
    type: RewardType;
    targetChildIds: string[];
  }) => Promise<void>;
}

export function CreateRewardModal({
  onClose,
  children,
  suggestion,
  onCreate,
}: CreateRewardModalProps) {
  const { t } = useI18n();
  const [title, setTitle] = useState(suggestion?.title ?? '');
  const [description, setDescription] = useState(suggestion?.description ?? '');
  const [costPoints, setCostPoints] = useState(50);
  const [icon, setIcon] = useState(suggestion?.icon ?? emojiFor('default.reward'));
  const [type, setType] = useState<RewardType>('common');
  const [targetChildId, setTargetChildId] = useState(
    suggestion?.suggestedByChildId ?? children[0]?._id ?? ''
  );
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const groupShare =
    type === 'group' && children.length > 0
      ? Math.floor(costPoints / children.length)
      : costPoints;
  const groupCostIsValid =
    type !== 'group' ||
    (children.length > 0 && costPoints % children.length === 0);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    if (!groupCostIsValid) {
      setError(t('groupRewardCostError'));
      return;
    }
    setSaving(true);
    try {
      await onCreate({
        title,
        description,
        costPoints,
        icon,
        type,
        targetChildIds:
          type === 'personalized'
            ? [targetChildId]
            : type === 'group'
              ? children.map((child) => child._id)
              : [],
      });
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : t('rewardCreateFailed'));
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
          <h2>
            {suggestion
              ? t('approveRewardSuggestionTitle')
              : t('createRewardTitle')}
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
          <div className="field">
            <label>{t('rewardType')}</label>
            <select
              value={type}
              onChange={(event) => setType(event.target.value as RewardType)}
            >
              <option value="common">{t('commonReward')}</option>
              <option value="personalized">{t('personalizedReward')}</option>
              <option value="group">{t('groupReward')}</option>
            </select>
            <small className="field-help">{t(`${type}RewardHelp`)}</small>
          </div>
          {type === 'personalized' && (
            <div className="field">
              <label>{t('availableToChild')}</label>
              <select
                value={targetChildId}
                onChange={(event) => setTargetChildId(event.target.value)}
                required
              >
                {children.map((child) => (
                  <option key={child._id} value={child._id}>
                    {child.avatar} {child.name}
                  </option>
                ))}
              </select>
            </div>
          )}
          {type === 'group' && (
            <div
              className={`group-share-note ${groupCostIsValid ? '' : 'invalid'}`}
            >
              {groupCostIsValid
                ? t('groupRewardShare', {
                    share: groupShare,
                    count: children.length,
                  })
                : t('groupRewardCostError')}
            </div>
          )}
          <div className="modal-footer">
            <button type="button" className="btn btn-ghost" onClick={onClose}>
              {t('cancel')}
            </button>
            <button
              type="submit"
              className="btn btn-warning"
              disabled={saving || !groupCostIsValid || !targetChildId}
            >
              {saving
                ? t(suggestion ? 'approving' : 'adding')
                : t(suggestion ? 'approveReward' : 'addRewardBtn')}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
