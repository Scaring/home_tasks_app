/**
 * History timeline panel.
 * Groups all completed tasks, claimed rewards, parent point awards, XP purchases,
 * and level-ups by calendar date (`todayDateKey` first, then previous days descending).
 */

import { useState } from 'react';
import type { ChildProfile, HistoryEntry } from '../../../../shared/types';
import { useI18n } from '../../../i18n';
import { Emoji, Icon } from '../../../icons/Icon';
import type { IconName } from '../../../icons/iconMap';

interface HistoryPanelProps {
  history: HistoryEntry[];
  todayDateKey: string;
  children: ChildProfile[];
  parentView: boolean;
}

const HISTORY_ICONS: Record<HistoryEntry['type'], IconName> = {
  task_completed: 'action.done',
  reward_claimed: 'action.gift',
  points_awarded: 'meta.points',
  experience_purchased: 'status.in-progress',
  level_up: 'action.trophy',
};

export function HistoryPanel({
  history,
  todayDateKey,
  children,
  parentView,
}: HistoryPanelProps) {
  const { t, locale, translateCategoryName } = useI18n();
  const [filterChildId, setFilterChildId] = useState('all');
  const visibleHistory =
    parentView && filterChildId !== 'all'
      ? history.filter((entry) => entry.childId === filterChildId)
      : history;

  // Group history entries by YYYY-MM-DD date key
  const grouped = visibleHistory.reduce<Record<string, HistoryEntry[]>>((acc, item) => {
    if (!acc[item.dateKey]) acc[item.dateKey] = [];
    acc[item.dateKey].push(item);
    return acc;
  }, {});

  const sortedDates = Object.keys(grouped).sort((a, b) => b.localeCompare(a));

  if (sortedDates.length === 0) {
    return (
      <div className="history-panel">
        {parentView && (
          <div className="history-filter child-selector">
            <button
              type="button"
              className={`child-chip ${filterChildId === 'all' ? 'active' : ''}`}
              onClick={() => setFilterChildId('all')}
            >
              {t('allChildren')}
            </button>
            {children.map((child) => (
              <button
                key={child._id}
                type="button"
                className={`child-chip ${filterChildId === child._id ? 'active' : ''}`}
                onClick={() => setFilterChildId(child._id)}
              >
                <Emoji char={child.avatar} /> {child.name}
              </button>
            ))}
          </div>
        )}
        <div className="col-empty">{t('emptyHistory')}</div>
      </div>
    );
  }

  return (
    <div className="history-panel">
      {parentView && (
        <div className="history-filter child-selector">
          <button
            type="button"
            className={`child-chip ${filterChildId === 'all' ? 'active' : ''}`}
            onClick={() => setFilterChildId('all')}
          >
            {t('allChildren')}
          </button>
          {children.map((child) => (
            <button
              key={child._id}
              type="button"
              className={`child-chip ${filterChildId === child._id ? 'active' : ''}`}
              onClick={() => setFilterChildId(child._id)}
            >
              <Emoji char={child.avatar} /> {child.name}
            </button>
          ))}
        </div>
      )}
      {sortedDates.map((dateKey) => {
        const isToday = dateKey === todayDateKey;
        const label = isToday
          ? `${t('today')} (${dateKey})`
          : new Date(`${dateKey}T12:00:00`).toLocaleDateString(locale, {
              weekday: 'long',
              month: 'short',
              day: 'numeric',
            });

        return (
          <div key={dateKey} className="history-day">
            <h4 style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              <Icon name="nav.calendar" size={16} /> {label}
            </h4>
            {grouped[dateKey].map((entry) => (
              <div key={entry._id} className="history-row">
                <div>
                  {parentView && entry.childId && (
                    <div className="history-child-name">
                      <Emoji
                        char={children.find((child) => child._id === entry.childId)?.avatar ?? ''}
                      />{' '}
                      {children.find((child) => child._id === entry.childId)?.name}
                    </div>
                  )}
                  <div style={{ fontWeight: 700, fontSize: '0.9rem' }}>
                    <Icon name={HISTORY_ICONS[entry.type] ?? 'action.done'} />{' '}
                    {entry.type === 'task_completed' || entry.type === 'reward_claimed'
                      ? entry.title
                      : entry.type === 'points_awarded'
                        ? t('pointsAddedByParent')
                        : entry.type === 'experience_purchased'
                          ? t('experiencePurchased')
                          : `${t('level')} ${entry.level}`}
                  </div>
                  <div style={{ fontSize: '0.76rem', color: 'var(--color-text-muted)' }}>
                    {entry.categoryIcon && entry.categoryName && (
                      <>
                        <Emoji char={entry.categoryIcon} />{' '}
                        {translateCategoryName(entry.categoryName)} •{' '}
                      </>
                    )}
                    {new Date(entry.timestamp).toLocaleTimeString(locale, {
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                    {entry.bonusPoints
                      ? ` • ${t('includesBonus', { n: entry.bonusPoints })}`
                      : ''}
                    {entry.levelBonusPoints
                      ? ` • ${t('includesLevelBonus', {
                          n: entry.levelBonusPoints,
                        })}`
                      : ''}
                    {entry.experienceDelta
                      ? ` • ${t('experiencePoints', {
                          points: entry.experienceDelta,
                        })}`
                      : ''}
                  </div>
                </div>
                <span
                  className={entry.pointsDelta >= 0 ? 'delta-pos' : 'delta-neg'}
                >
                  {entry.pointsDelta >= 0
                    ? `+${entry.pointsDelta}`
                    : entry.pointsDelta}{' '}
                  {t('pts')}
                </span>
              </div>
            ))}
          </div>
        );
      })}
    </div>
  );
}
