/**
 * Parent Review Queues panel.
 * Renders up to three actionable approval queues on the Parent Dashboard:
 * 1. Completed tasks waiting for parent confirmation
 * 2. Extra tasks suggested by the child waiting for estimation/approval
 * 3. Reward claim requests waiting for parent approval/rejection
 */

import type {
  ChildProfile,
  Reward,
  RewardClaim,
  Task,
} from '../../../../shared/types';
import { useI18n } from '../../../i18n';
import { Emoji, Icon } from '../../../icons/Icon';

interface ParentReviewQueuesProps {
  children: ChildProfile[];
  pendingConfirmations: Task[];
  suggestions: Task[];
  pendingRewardClaims: RewardClaim[];
  rewardSuggestions: Reward[];
  onConfirmTask: (taskId: string, action: 'confirm' | 'reject') => void;
  onOpenApproveSuggestion: (suggestion: Task) => void;
  onDeclineSuggestion: (taskId: string) => void;
  onOpenApproveRewardSuggestion: (suggestion: Reward) => void;
  onDeclineRewardSuggestion: (rewardId: string) => void;
  onDecideRewardClaim: (claimId: string, action: 'approve' | 'reject') => void;
}

export function ParentReviewQueues({
  children,
  pendingConfirmations,
  suggestions,
  pendingRewardClaims,
  rewardSuggestions,
  onConfirmTask,
  onOpenApproveSuggestion,
  onDeclineSuggestion,
  onOpenApproveRewardSuggestion,
  onDeclineRewardSuggestion,
  onDecideRewardClaim,
}: ParentReviewQueuesProps) {
  const { t } = useI18n();

  if (
    pendingConfirmations.length === 0 &&
    suggestions.length === 0 &&
    rewardSuggestions.length === 0 &&
    pendingRewardClaims.length === 0
  ) {
    return null;
  }

  return (
    <section className="review-grid">
      {/* Queue 1: Tasks awaiting confirmation */}
      {pendingConfirmations.length > 0 && (
        <div className="review-card">
          <h3>
            <Icon name="status.pending" size={18} />{' '}
            {t('tasksWaitingConfirmation')} ({pendingConfirmations.length})
          </h3>
          {pendingConfirmations.map((task) => (
            <div key={task._id} className="review-item">
              <div>
                <div style={{ fontWeight: 700, fontSize: '0.88rem' }}>
                  {task.title}
                </div>
                <div className="review-child-name">
                  <Emoji char={children.find((child) => child._id === task.childId)?.avatar ?? ''} />{' '}
                  {children.find((child) => child._id === task.childId)?.name}
                </div>
                <div style={{ fontSize: '0.76rem', color: 'var(--color-text-muted)' }}>
                  <Icon name="meta.points" /> {task.points} {t('pts')}
                  {task.bonusPoints > 0
                    ? ` (${t('bonusIfOnTime', { n: task.bonusPoints })})`
                    : ''}
                </div>
              </div>
              <div style={{ display: 'flex', gap: 6 }}>
                <button
                  className="btn btn-success btn-sm"
                  onClick={() => onConfirmTask(task._id, 'confirm')}
                >
                  {t('confirm')}
                </button>
                <button
                  className="btn btn-ghost btn-sm"
                  onClick={() => onConfirmTask(task._id, 'reject')}
                >
                  {t('returnBtn')}
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Queue 2: Child's suggested extra tasks */}
      {suggestions.length > 0 && (
        <div className="review-card suggestions">
          <h3>
            <Icon name="action.suggest" size={18} /> {t('childSuggestions')} (
            {suggestions.length})
          </h3>
          {suggestions.map((sug) => (
            <div key={sug._id} className="review-item">
              <div>
                <div style={{ fontWeight: 700, fontSize: '0.88rem' }}>
                  {sug.title}
                </div>
                <div className="review-child-name">
                  <Emoji char={children.find((child) => child._id === sug.childId)?.avatar ?? ''} />{' '}
                  {children.find((child) => child._id === sug.childId)?.name}
                </div>
                {sug.description && (
                  <div style={{ fontSize: '0.76rem', color: 'var(--color-text-muted)' }}>
                    {sug.description}
                  </div>
                )}
              </div>
              <div style={{ display: 'flex', gap: 6 }}>
                <button
                  className="btn btn-primary btn-sm"
                  onClick={() => onOpenApproveSuggestion(sug)}
                >
                  {t('estimateApprove')}
                </button>
                <button
                  className="btn btn-danger btn-sm"
                  onClick={() => onDeclineSuggestion(sug._id)}
                >
                  {t('decline')}
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Queue 3: Pending reward claim requests */}
      {rewardSuggestions.length > 0 && (
        <div className="review-card suggestions">
          <h3>
            <Icon name="action.suggest" size={18} /> {t('rewardSuggestions')} (
            {rewardSuggestions.length})
          </h3>
          {rewardSuggestions.map((suggestion) => {
            const child = children.find(
              (item) => item._id === suggestion.suggestedByChildId
            );
            return (
              <div key={suggestion._id} className="review-item">
                <div>
                  <div style={{ fontWeight: 700, fontSize: '0.88rem' }}>
                    <Emoji char={suggestion.icon} /> {suggestion.title}
                  </div>
                  <div className="review-child-name">
                    <Emoji char={child?.avatar ?? ''} /> {child?.name}
                  </div>
                  {suggestion.description && (
                    <div
                      style={{
                        fontSize: '0.76rem',
                        color: 'var(--color-text-muted)',
                      }}
                    >
                      {suggestion.description}
                    </div>
                  )}
                </div>
                <div style={{ display: 'flex', gap: 6 }}>
                  <button
                    className="btn btn-warning btn-sm"
                    onClick={() => onOpenApproveRewardSuggestion(suggestion)}
                  >
                    {t('estimateApprove')}
                  </button>
                  <button
                    className="btn btn-danger btn-sm"
                    onClick={() => onDeclineRewardSuggestion(suggestion._id)}
                  >
                    {t('decline')}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {pendingRewardClaims.length > 0 && (
        <div className="review-card">
          <h3>
            <Icon name="action.gift" size={18} /> {t('rewardRequests')} (
            {pendingRewardClaims.length})
          </h3>
          {pendingRewardClaims
            .filter(
              (claim, index, claims) =>
                claim.rewardType !== 'group' ||
                claims.findIndex(
                  (item) => item.rewardId === claim.rewardId
                ) === index
            )
            .map((claim) => {
            const child = children.find((item) => item._id === claim.childId);
            const childPoints = child?.childPoints ?? 0;
            const relatedClaims =
              claim.rewardType === 'group'
                ? pendingRewardClaims.filter(
                    (item) => item.rewardId === claim.rewardId
                  )
                : [claim];
            const contributorsReady = claim.rewardType === 'group'
              ? relatedClaims.length === children.length
              : true;
            const canAfford = relatedClaims.every((item) => {
              const contributingChild = children.find(
                (candidate) => candidate._id === item.childId
              );
              return Boolean(
                contributingChild &&
                  contributingChild.childPoints >= item.costPoints
              );
            });
            return (
              <div key={claim._id} className="review-item">
                <div>
                  <div style={{ fontWeight: 700, fontSize: '0.88rem' }}>
                    <Emoji char={claim.icon} /> {claim.title}
                  </div>
                  <div style={{ fontSize: '0.76rem', color: 'var(--color-text-muted)' }}>
                    {claim.rewardType === 'group' ? (
                      t('groupContributions', {
                        current: relatedClaims.length,
                        total: children.length,
                      })
                    ) : (
                      <>
                        <Emoji char={child?.avatar ?? ''} /> {child?.name}
                      </>
                    )}
                    {' • '}
                    {claim.rewardType === 'group'
                      ? `${relatedClaims.length * claim.costPoints} ${t('pts')}`
                      : `${claim.costPoints} ${t('pts')}`}
                    {!contributorsReady && ` • ${t('waitingForContributions')}`}
                    {!canAfford && claim.rewardType !== 'group' &&
                      ` • ${t('needMorePts', {
                        n: claim.costPoints - childPoints,
                      })}`}
                  </div>
                </div>
                <div style={{ display: 'flex', gap: 6 }}>
                  <button
                    className="btn btn-success btn-sm"
                    disabled={!canAfford || !contributorsReady}
                    onClick={() => onDecideRewardClaim(claim._id, 'approve')}
                  >
                    {t('approveReward')}
                  </button>
                  <button
                    className="btn btn-ghost btn-sm"
                    onClick={() => onDecideRewardClaim(claim._id, 'reject')}
                  >
                    {t('rejectReward')}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
