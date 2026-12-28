/**
 * Fourth board column: Rewards.
 * Displays prizes the child is working toward, live progress bars relative to
 * their current point balance, child claim buttons, and parent add/delete actions.
 */

import type {
  ChildProfile,
  MemberRole,
  Reward,
  RewardClaim,
} from '../../../../shared/types';
import { useI18n } from '../../../i18n';
import { Emoji, Icon } from '../../../icons/Icon';

interface RewardColumnProps {
  rewards: Reward[];
  children: ChildProfile[];
  activeChildId: string;
  childPoints: number;
  pendingClaims: RewardClaim[];
  role: MemberRole;
  onClaim: (rewardId: string) => void;
  onDelete: (rewardId: string) => void;
  onOpenCreate: () => void;
}

export function RewardColumn({
  rewards,
  children,
  activeChildId,
  childPoints,
  pendingClaims,
  role,
  onClaim,
  onDelete,
  onOpenCreate,
}: RewardColumnProps) {
  const { t } = useI18n();
  const visibleRewards = rewards.filter(
    (reward) =>
      role === 'parent' ||
      reward.type !== 'personalized' ||
      reward.targetChildIds.includes(activeChildId)
  );

  return (
    <div className="board-column rewards-col">
      <div className="col-header">
        <h3 className="col-title">
          <Icon name="action.gift" size={20} /> {t('rewards')}
        </h3>
        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          <span className="col-count">{visibleRewards.length}</span>
          {role === 'parent' && (
            <button className="btn btn-warning btn-sm" onClick={onOpenCreate}>
              <Icon name="action.add" /> {t('add')}
            </button>
          )}
        </div>
      </div>

      {visibleRewards.length === 0 ? (
        <div className="col-empty">
          {role === 'parent' ? t('noRewardsParent') : t('noRewardsChild')}
        </div>
      ) : (
        visibleRewards.map((reward) => {
          const rewardClaims = pendingClaims.filter(
            (claim) => claim.rewardId === reward._id
          );
          const requiredPoints =
            reward.type === 'group'
              ? reward.costPoints / Math.max(1, reward.targetChildIds.length)
              : reward.costPoints;
          const pct = Math.min(
            100,
            Math.round((childPoints / requiredPoints) * 100)
          );
          const canAfford = childPoints >= requiredPoints;
          const ownClaim = rewardClaims.find(
            (claim) => claim.childId === activeChildId
          );
          const reservedByAnotherChild =
            reward.type === 'common' &&
            rewardClaims.some((claim) => claim.childId !== activeChildId);
          const groupComplete =
            reward.type === 'group' &&
            reward.targetChildIds.every((childId) =>
              rewardClaims.some((claim) => claim.childId === childId)
            );
          const typeLabel = t(`${reward.type}Reward` as
            | 'commonReward'
            | 'personalizedReward'
            | 'groupReward');
          const disabledReason = ownClaim
            ? t('rewardPendingApproval')
            : reservedByAnotherChild
              ? t('rewardReserved')
              : !canAfford
                ? t('needMorePts', { n: requiredPoints - childPoints })
                : t('claimReward');

          return (
            <div key={reward._id} className="reward-card">
              <div className="reward-header">
                <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
                  <span className="reward-icon">
                    <Emoji char={reward.icon} />
                  </span>
                  <div>
                    <h4 className="task-title">{reward.title}</h4>
                    <span className="points-badge">
                      <Icon name="meta.points" />{' '}
                      {reward.type === 'group'
                        ? `${requiredPoints} ${t('pointsEach')}`
                        : `${reward.costPoints} ${t('pts')}`}
                    </span>
                    <span className={`reward-type-badge ${reward.type}`}>
                      {typeLabel}
                    </span>
                  </div>
                </div>
                {role === 'parent' && (
                  <button
                    className="btn btn-danger btn-sm"
                    onClick={() => onDelete(reward._id)}
                    title={t('deleteReward')}
                    aria-label={t('deleteReward')}
                  >
                    <Icon name="action.delete" />
                  </button>
                )}
              </div>

              {reward.description && (
                <p className="task-desc">{reward.description}</p>
              )}

              {reward.type === 'personalized' && (
                <div className="reward-target">
                  {t('onlyFor')}:{' '}
                  {children
                    .filter((child) =>
                      reward.targetChildIds.includes(child._id)
                    )
                    .map((child, index) => (
                      <span key={child._id}>
                        {index > 0 && ', '}
                        <Emoji char={child.avatar} /> {child.name}
                      </span>
                    ))}
                </div>
              )}
              {reward.type === 'group' && (
                <div className="reward-target">
                  {t('groupContributions', {
                    current: rewardClaims.length,
                    total: reward.targetChildIds.length,
                  })}
                  {groupComplete ? ` • ${t('readyForApproval')}` : ''}
                </div>
              )}

              <div>
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    fontSize: '0.74rem',
                    fontWeight: 700,
                    color: 'var(--color-text-muted)',
                    marginBottom: 4,
                  }}
                >
                  <span>{t('progress')}</span>
                  <span>
                    {Math.min(childPoints, requiredPoints)} / {requiredPoints}{' '}
                    {t('pts')} ({pct}%)
                  </span>
                </div>
                <div className="progress-track">
                  <div className="progress-fill" style={{ width: `${pct}%` }} />
                </div>
              </div>

              {role === 'child' && (
                <button
                  className={`btn btn-sm ${
                    canAfford && !ownClaim && !reservedByAnotherChild
                      ? 'btn-success'
                      : 'btn-ghost'
                  }`}
                  disabled={!canAfford || Boolean(ownClaim) || reservedByAnotherChild}
                  onClick={() => onClaim(reward._id)}
                >
                  {disabledReason}
                </button>
              )}
            </div>
          );
        })
      )}
    </div>
  );
}
