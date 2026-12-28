/**
 * Player & Family Stats Banner.
 * Displays the child's avatar, level badge, XP progress bar (with child help tooltip),
 * family parents list, and live counters for points, today's completions, and pending approvals.
 */

import type {
  ChildProfile,
  FamilySummary,
  MemberRole,
} from '../../../../shared/types';
import { useI18n } from '../../../i18n';
import { Emoji, Icon } from '../../../icons/Icon';

interface StatsBannerProps {
  family: FamilySummary;
  child: ChildProfile;
  role: MemberRole;
  completedTodayCount: number;
  waitingApprovalCount: number;
  onManageChildren?: () => void;
}

const XP_THRESHOLDS = [0, 500, 1500, 10000] as const;

export function StatsBanner({
  family,
  child,
  role,
  completedTodayCount,
  waitingApprovalCount,
  onManageChildren,
}: StatsBannerProps) {
  const { t } = useI18n();

  // Compute progress percentage within the current XP level bracket
  const childLevel = child.level;
  const experiencePoints = child.experiencePoints;
  const xpLevelStart = XP_THRESHOLDS[childLevel - 1] ?? 10000;
  const xpLevelTarget = XP_THRESHOLDS[childLevel] ?? 10000;
  const xpProgress =
    childLevel >= 4
      ? 100
      : Math.min(
          100,
          Math.max(
            0,
            ((experiencePoints - xpLevelStart) / (xpLevelTarget - xpLevelStart)) *
              100
          )
        );

  return (
    <section className="stats-banner">
      <div className="player-info">
        <div className="avatar-circle">
          <Emoji char={child.avatar} size={30} />
        </div>
        <div>
          <h2 className="player-name">
            {child.name}
            <span className="level-badge">
              <Icon name="action.trophy" size={13} /> {t('level')} {childLevel}
            </span>
            <span className="xp-help-wrap">
              <span
                className="xp-progress"
                aria-label={t('xpProgressLabel', {
                  current: experiencePoints,
                  target: childLevel >= 4 ? 10000 : xpLevelTarget,
                })}
              >
                <span className="xp-progress-label">
                  {childLevel < 4 && (
                    <span>
                      {experiencePoints} / {xpLevelTarget}
                    </span>
                  )}
                </span>
                <span className="xp-progress-track" aria-hidden="true">
                  <span
                    className="xp-progress-fill"
                    style={{ width: `${xpProgress}%` }}
                  />
                </span>
              </span>
              {role === 'child' && (
                <span className="xp-help">
                  <button
                    className="xp-help-trigger"
                    type="button"
                    aria-label={t('xpHelpLabel')}
                    aria-describedby="xp-level-help"
                  >
                    <Icon name="action.help" size={15} />
                  </button>
                  <span
                    className="xp-help-tooltip"
                    id="xp-level-help"
                    role="tooltip"
                  >
                    <strong>{t('xpHelpLabel')}</strong>
                    <span>{t('xpHelpTaskXp')}</span>
                    <span>{t('xpHelpSpend')}</span>
                    <span>{t('xpHelpLevel2')}</span>
                    <span>{t('xpHelpLevel3')}</span>
                    <span>{t('xpHelpLevel4')}</span>
                  </span>
                </span>
              )}
            </span>
          </h2>
          <div style={{ fontSize: '0.82rem', color: 'var(--color-text-muted)' }}>
            {family.name} • {t('parentsLabel')}:{' '}
            {family.parents.map((p, index) => (
              <span key={p._id}>
                {index > 0 && ', '}
                <Emoji char={p.avatar} /> {p.name}
              </span>
            ))}
            {role === 'parent' && onManageChildren && (
              <>
                {' • '}
                <button
                  type="button"
                  className="link-button"
                  onClick={onManageChildren}
                >
                  {t('manageChildren')}
                </button>
              </>
            )}
          </div>
        </div>
      </div>

      <div className="stats-pills">
        <div className="stat-pill gold">
          <div className="stat-pill-label">{t('availablePoints')}</div>
          <div className="stat-pill-value">
            <Icon name="meta.points" /> {child.childPoints}
          </div>
        </div>
        <div className="stat-pill">
          <div className="stat-pill-label">{t('completedToday')}</div>
          <div className="stat-pill-value">
            <Icon name="action.done" /> {completedTodayCount}
          </div>
        </div>
        <div className="stat-pill">
          <div className="stat-pill-label">{t('waitingApproval')}</div>
          <div className="stat-pill-value">
            <Icon name="status.pending" /> {waitingApprovalCount}
          </div>
        </div>
      </div>
    </section>
  );
}
