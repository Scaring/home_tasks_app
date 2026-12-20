/**
 * Kanban ticket card representing an active quest in Backlog, In Progress, or Done.
 * Adapts available action buttons based on the task's current column,
 * verification status, and the viewer's role (`child` vs `parent`).
 */

import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Clock,
  Repeat,
  Sparkles,
  Trash2,
} from 'lucide-react';
import type {
  Category,
  ChildProfile,
  MemberRole,
  Task,
  TaskStatus,
} from '../../../../shared/types';
import { useI18n } from '../../../i18n';

interface TaskCardProps {
  task: Task;
  category?: Category;
  role: MemberRole;
  child?: ChildProfile;
  onMove: (taskId: string, status: TaskStatus) => void;
  onConfirm: (taskId: string, action: 'confirm' | 'reject') => void;
  onDelete: (taskId: string) => void;
}

/** Formats daily `HH:mm` deadlines directly and one-time ISO deadlines using the active locale. */
function formatDeadline(
  deadline: string | undefined,
  recurrence: Task['recurrence'],
  locale: string
): string | null {
  if (!deadline) return null;
  if (recurrence === 'daily' && /^\d{2}:\d{2}$/.test(deadline)) return deadline;
  const d = new Date(deadline);
  if (Number.isNaN(d.getTime())) return null;
  return d.toLocaleString(locale, {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function TaskCard({
  task,
  category,
  role,
  child,
  onMove,
  onConfirm,
  onDelete,
}: TaskCardProps) {
  const { t, locale, translateCategoryName } = useI18n();
  const deadlineStr = formatDeadline(task.deadline, task.recurrence, locale);
  const isConfirmed = task.verificationStatus === 'confirmed';
  const isPending = task.verificationStatus === 'pending';

  const cardClass = [
    'task-card',
    isConfirmed ? 'confirmed' : '',
    isPending ? 'pending' : '',
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <div className={cardClass}>
      <div className="task-top">
        <span
          className="cat-pill"
          style={{ background: category?.color || '#64748b' }}
        >
          {category?.icon || '📌'}{' '}
          {category ? translateCategoryName(category.name) : t('general')}
        </span>
        <div style={{ display: 'flex', gap: 4, alignItems: 'center' }}>
          <span className="points-badge">
            ⭐ {task.points} {t('pts')}
          </span>
          {task.bonusPoints > 0 && (
            <span className="bonus-badge" title={t('bonusTooltip')}>
              +{task.bonusPoints} {t('bonus')}
            </span>
          )}
        </div>
      </div>

      <h4 className="task-title">{task.title}</h4>
      {task.description && <p className="task-desc">{task.description}</p>}

      <div className="task-meta">
        {role === 'parent' && child && (
          <span className="meta-chip child-task-chip">
            {child.avatar} {child.name}
          </span>
        )}
        <span className="meta-chip">
          <Repeat size={12} />
          {task.recurrence === 'daily' ? t('daily') : t('oneTime')}
        </span>
        {deadlineStr && (
          <span className="meta-chip">
            <Clock size={12} />
            {t('due')} {deadlineStr}
          </span>
        )}
        {isPending && (
          <span
            className="meta-chip"
            style={{ color: '#b45309', borderColor: '#fcd34d' }}
          >
            ⏳ {t('waitingParent')}
          </span>
        )}
        {isConfirmed && (
          <span
            className="meta-chip"
            style={{ color: '#047857', borderColor: '#6ee7b7' }}
          >
            <CheckCircle2 size={12} /> {t('confirmed')}
            {task.bonusAwarded ? ` ${t('bonusAwarded')}` : ''}
          </span>
        )}
      </div>

      <div className="task-actions">
        {task.status === 'backlog' && (
          <button
            className="btn btn-primary btn-sm"
            onClick={() => onMove(task._id, 'in_progress')}
          >
            {t('startQuest')} <ArrowRight size={13} />
          </button>
        )}

        {task.status === 'in_progress' && (
          <>
            <button
              className="btn btn-ghost btn-sm"
              onClick={() => onMove(task._id, 'backlog')}
            >
              <ArrowLeft size={13} /> {t('backlog')}
            </button>
            <button
              className="btn btn-success btn-sm"
              onClick={() => onMove(task._id, 'done')}
            >
              {t('markDone')} <Sparkles size={13} />
            </button>
          </>
        )}

        {task.status === 'done' && isPending && role === 'parent' && (
          <>
            <button
              className="btn btn-success btn-sm"
              onClick={() => onConfirm(task._id, 'confirm')}
            >
              <CheckCircle2 size={13} /> {t('confirmAward')}
            </button>
            <button
              className="btn btn-ghost btn-sm"
              onClick={() => onConfirm(task._id, 'reject')}
            >
              {t('sendBack')}
            </button>
          </>
        )}

        {task.status === 'done' && isPending && role === 'child' && (
          <button
            className="btn btn-ghost btn-sm"
            onClick={() => onMove(task._id, 'in_progress')}
          >
            <ArrowLeft size={13} /> {t('backToInProgress')}
          </button>
        )}

        {role === 'parent' && (
          <button
            className="btn btn-danger btn-sm"
            style={{ marginLeft: 'auto' }}
            title={t('deleteTask')}
            onClick={() => onDelete(task._id)}
          >
            <Trash2 size={13} />
          </button>
        )}
      </div>
    </div>
  );
}
