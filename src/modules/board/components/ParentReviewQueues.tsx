/**
 * Parent Review Queues panel.
 * Renders up to three actionable approval queues on the Parent Dashboard:
 * 1. Completed tasks waiting for parent confirmation
 * 2. Extra tasks suggested by the child waiting for estimation/approval
 * 3. Reward claim requests waiting for parent approval/rejection
 */

import { CheckCircle2, Lightbulb } from 'lucide-react';
import type { RewardClaim, Task } from '../../../../shared/types';
import { useI18n } from '../../../i18n';

interface ParentReviewQueuesProps {
  childPoints: number;
  pendingConfirmations: Task[];
  suggestions: Task[];
  pendingRewardClaims: RewardClaim[];
  onConfirmTask: (taskId: string, action: 'confirm' | 'reject') => void;
  onOpenApproveSuggestion: (suggestion: Task) => void;
  onDeclineSuggestion: (taskId: string) => void;
  onDecideRewardClaim: (claimId: string, action: 'approve' | 'reject') => void;
}

export function ParentReviewQueues({
  childPoints,
  pendingConfirmations,
  suggestions,
  pendingRewardClaims,
  onConfirmTask,
  onOpenApproveSuggestion,
  onDeclineSuggestion,
  onDecideRewardClaim,
}: ParentReviewQueuesProps) {
  const { t } = useI18n();

  if (
    pendingConfirmations.length === 0 &&
    suggestions.length === 0 &&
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
            <CheckCircle2 size={17} color="#d97706" />{' '}
            {t('tasksWaitingConfirmation')} ({pendingConfirmations.length})
          </h3>
          {pendingConfirmations.map((task) => (
            <div key={task._id} className="review-item">
              <div>
                <div style={{ fontWeight: 700, fontSize: '0.88rem' }}>
                  {task.title}
                </div>
                <div style={{ fontSize: '0.76rem', color: 'var(--text-muted)' }}>
                  ⭐ {task.points} {t('pts')}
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
            <Lightbulb size={17} color="#7c3aed" /> {t('childSuggestions')} (
            {suggestions.length})
          </h3>
          {suggestions.map((sug) => (
            <div key={sug._id} className="review-item">
              <div>
                <div style={{ fontWeight: 700, fontSize: '0.88rem' }}>
                  {sug.title}
                </div>
                {sug.description && (
                  <div style={{ fontSize: '0.76rem', color: 'var(--text-muted)' }}>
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
      {pendingRewardClaims.length > 0 && (
        <div className="review-card">
          <h3>
            <CheckCircle2 size={17} color="#d97706" /> {t('rewardRequests')} (
            {pendingRewardClaims.length})
          </h3>
          {pendingRewardClaims.map((claim) => {
            const canAfford = childPoints >= claim.costPoints;
            return (
              <div key={claim._id} className="review-item">
                <div>
                  <div style={{ fontWeight: 700, fontSize: '0.88rem' }}>
                    {claim.icon} {claim.title}
                  </div>
                  <div style={{ fontSize: '0.76rem', color: 'var(--text-muted)' }}>
                    {claim.costPoints} {t('pts')}
                    {!canAfford &&
                      ` • ${t('needMorePts', {
                        n: claim.costPoints - childPoints,
                      })}`}
                  </div>
                </div>
                <div style={{ display: 'flex', gap: 6 }}>
                  <button
                    className="btn btn-success btn-sm"
                    disabled={!canAfford}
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
