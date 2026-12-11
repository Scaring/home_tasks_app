/**
 * Fourth board column: Rewards.
 * Displays prizes the child is working toward, live progress bars relative to
 * their current point balance, child claim buttons, and parent add/delete actions.
 */

import { Gift, Plus, Trash2 } from 'lucide-react';
import type { MemberRole, Reward } from '../../../../shared/types';
import { useI18n } from '../../../i18n';

interface RewardColumnProps {
  rewards: Reward[];
  childPoints: number;
  pendingRewardIds: string[];
  role: MemberRole;
  onClaim: (rewardId: string) => void;
  onDelete: (rewardId: string) => void;
  onOpenCreate: () => void;
}

export function RewardColumn({
  rewards,
  childPoints,
  pendingRewardIds,
  role,
  onClaim,
  onDelete,
  onOpenCreate,
}: RewardColumnProps) {
  const { t } = useI18n();

  return (
    <div className="board-column rewards-col">
      <div className="col-header">
        <h3 className="col-title">
          <Gift size={18} color="#d97706" /> {t('rewards')}
        </h3>
        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          <span className="col-count">{rewards.length}</span>
          {role === 'parent' && (
            <button className="btn btn-warning btn-sm" onClick={onOpenCreate}>
              <Plus size={14} /> {t('add')}
            </button>
          )}
        </div>
      </div>

      {rewards.length === 0 ? (
        <div className="col-empty">
          {role === 'parent' ? t('noRewardsParent') : t('noRewardsChild')}
        </div>
      ) : (
        rewards.map((reward) => {
          const pct = Math.min(
            100,
            Math.round((childPoints / reward.costPoints) * 100)
          );
          const canAfford = childPoints >= reward.costPoints;
          const isPending = pendingRewardIds.includes(reward._id);

          return (
            <div key={reward._id} className="reward-card">
              <div className="reward-header">
                <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
                  <span className="reward-icon">{reward.icon}</span>
                  <div>
                    <h4 className="task-title">{reward.title}</h4>
                    <span className="points-badge">
                      ⭐ {reward.costPoints} {t('pts')}
                    </span>
                  </div>
                </div>
                {role === 'parent' && (
                  <button
                    className="btn btn-danger btn-sm"
                    onClick={() => onDelete(reward._id)}
                    title={t('deleteReward')}
                  >
                    <Trash2 size={13} />
                  </button>
                )}
              </div>

              {reward.description && (
                <p className="task-desc">{reward.description}</p>
              )}

              <div>
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    fontSize: '0.74rem',
                    fontWeight: 700,
                    color: 'var(--text-muted)',
                    marginBottom: 4,
                  }}
                >
                  <span>{t('progress')}</span>
                  <span>
                    {Math.min(childPoints, reward.costPoints)} /{' '}
                    {reward.costPoints} {t('pts')} ({pct}%)
                  </span>
                </div>
                <div className="progress-track">
                  <div className="progress-fill" style={{ width: `${pct}%` }} />
                </div>
              </div>

              {role === 'child' && (
                <button
                  className={`btn btn-sm ${
                    canAfford && !isPending ? 'btn-success' : 'btn-ghost'
                  }`}
                  disabled={!canAfford || isPending}
                  onClick={() => onClaim(reward._id)}
                >
                  {isPending
                    ? t('rewardPendingApproval')
                    : canAfford
                      ? t('claimReward')
                      : t('needMorePts', { n: reward.costPoints - childPoints })}
                </button>
              )}
            </div>
          );
        })
      )}
    </div>
  );
}
