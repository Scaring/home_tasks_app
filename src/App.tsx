import { useCallback, useEffect, useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import {
  Award,
  CheckCircle2,
  ClipboardList,
  CircleHelp,
  History,
  LayoutGrid,
  Lightbulb,
  Plus,
  Shield,
  Sparkles,
  Tag,
  Trophy,
  Users,
} from 'lucide-react';
import { api, type FamilySummary } from './api';
import type { DashboardData, MemberRole, Task, TaskStatus } from '../shared/types';
import { useI18n } from './i18n';
import { FamilyModal } from './components/FamilyModal';
import { PinModal } from './components/PinModal';
import { TaskCard } from './components/TaskCard';
import { RewardColumn } from './components/RewardColumn';
import { HistoryPanel } from './components/HistoryPanel';
import {
  AddPointsModal,
  ApproveSuggestionModal,
  CreateCategoryModal,
  CreateRewardModal,
  CreateTaskModal,
  SpendPointsForExperienceModal,
} from './components/ParentModals';
import { SuggestTaskModal } from './components/SuggestTaskModal';

export function App() {
  const { lang, setLang, t } = useI18n();
  const { familyId = '', parentId } = useParams();
  const location = useLocation();
  const navigate = useNavigate();
  const [families, setFamilies] = useState<FamilySummary[]>([]);
  const [dashboard, setDashboard] = useState<DashboardData | null>(null);
  const [unlockedParentFamilies, setUnlockedParentFamilies] = useState<Record<string, boolean>>({});
  const role: MemberRole = parentId ? 'parent' : 'child';
  const activeTab = location.pathname.endsWith('/history') ? 'history' : 'board';
  const parentAuthenticated = Boolean(
    (location.state as { parentAuthenticated?: boolean } | null)?.parentAuthenticated
  );
  const requiresParentPin = Boolean(
    parentId && dashboard?.family.hasParentPin && !parentAuthenticated &&
    !unlockedParentFamilies[familyId]
  );

  // Modals
  const [showFamilyModal, setShowFamilyModal] = useState(false);
  const [showCreateTask, setShowCreateTask] = useState(false);
  const [showCreateCategory, setShowCreateCategory] = useState(false);
  const [showCreateReward, setShowCreateReward] = useState(false);
  const [showAddPoints, setShowAddPoints] = useState(false);
  const [showSpendExperience, setShowSpendExperience] = useState(false);
  const [showSuggestTask, setShowSuggestTask] = useState(false);
  const [approvingSuggestion, setApprovingSuggestion] = useState<Task | null>(null);

  const [toast, setToast] = useState<string | null>(null);

  const notify = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3000);
  };

  const loadFamilies = useCallback(async () => {
    const list = await api.getFamilies();
    setFamilies(list);
  }, []);

  const loadDashboard = useCallback(async (familyId: string) => {
    if (!familyId) return;
    const data = await api.getDashboard(familyId);
    setDashboard(data);
  }, []);

  useEffect(() => {
    loadFamilies();
  }, [loadFamilies]);

  useEffect(() => {
    setDashboard(null);
    if (familyId) {
      loadDashboard(familyId);
    }
  }, [familyId, parentId, loadDashboard]);

  useEffect(() => {
    if (!familyId) return;

    const now = new Date();
    const midnight = new Date(now);
    midnight.setHours(24, 0, 0, 0);
    const timeout = window.setTimeout(
      () => loadDashboard(familyId),
      midnight.getTime() - now.getTime() + 1000
    );

    return () => window.clearTimeout(timeout);
  }, [familyId, dashboard?.todayDateKey, loadDashboard]);

  useEffect(() => {
    if (parentId && dashboard && !dashboard.family.parents.some((parent) => parent._id === parentId)) {
      navigate('/login', { replace: true });
    }
  }, [dashboard, navigate, parentId]);

  const handleVerifyPin = async (pin: string) => {
    if (!dashboard) return false;
    const { valid } = await api.verifyPin(dashboard.family._id, pin);
    if (valid) {
      setUnlockedParentFamilies((prev) => ({
        ...prev,
        [dashboard.family._id]: true,
      }));
      notify(t('toastParentUnlocked'));
    }
    return valid;
  };

  const handleCreateFamily = async (payload: {
    name: string;
    parents: Array<{ name: string; avatar: string }>;
    child: { name: string; avatar: string };
    parentPin?: string;
  }) => {
    const created = await api.createFamily(payload);
    const list = await api.getFamilies();
    setFamilies(list);
    setUnlockedParentFamilies((prev) => ({ ...prev, [created._id]: true }));
    navigate(`/${created._id}/parent-board/${created.parents[0]._id}`);
    notify(t('toastWelcome', { name: created.name }));
  };

  const handleMoveTask = async (taskId: string, status: TaskStatus) => {
    if (!dashboard) return;
    await api.updateTaskStatus(dashboard.family._id, taskId, status);
    await loadDashboard(dashboard.family._id);
    if (status === 'done') {
      notify(t('toastMovedDone'));
    }
  };

  const handleConfirmTask = async (taskId: string, action: 'confirm' | 'reject') => {
    if (!dashboard) return;
    const res = await api.confirmTask(dashboard.family._id, taskId, action);
    await loadDashboard(dashboard.family._id);
    if (action === 'confirm') {
      const totalBonus = (res.earnedBonus ?? 0) + (res.levelBonus ?? 0);
      const earnedExperience = res.earnedExperience ?? 0;
      if (totalBonus) {
        notify(
          t('toastAwardedBonus', {
            total: res.totalEarned ?? 0,
            bonus: totalBonus,
            xp: earnedExperience,
          })
        );
      } else if (earnedExperience) {
        notify(
          t('toastAwardedWithXp', {
            total: res.totalEarned ?? 0,
            xp: earnedExperience,
          })
        );
      } else {
        notify(t('toastAwarded', { total: res.totalEarned ?? 0 }));
      }
    } else {
      notify(t('toastSentBack'));
    }
  };

  const handleSpendExperience = async (points: number) => {
    if (!dashboard) return;
    try {
      const result = await api.levelUp(dashboard.family._id, points);
      await loadDashboard(dashboard.family._id);
      notify(
        result.levelsGained > 0
          ? t('toastExperienceLevelUp', {
              points: result.spentPoints,
              level: result.level,
            })
          : t('toastExperiencePurchased', { points: result.spentPoints })
      );
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Could not buy experience');
    }
  };

  const handleAwardPoints = async (points: number) => {
    if (!dashboard) return;
    await api.awardPoints(dashboard.family._id, points);
    await loadDashboard(dashboard.family._id);
    notify(t('toastPointsAdded', { points }));
  };

  const handleDeleteTask = async (taskId: string) => {
    if (!dashboard) return;
    await api.deleteTask(dashboard.family._id, taskId);
    await loadDashboard(dashboard.family._id);
    notify(t('toastTaskRemoved'));
  };

  const handleClaimReward = async (rewardId: string) => {
    if (!dashboard) return;
    try {
      await api.claimReward(dashboard.family._id, rewardId);
      await loadDashboard(dashboard.family._id);
      notify(t('toastRewardRequested'));
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Could not claim reward');
    }
  };

  const handleDecideRewardClaim = async (
    claimId: string,
    action: 'approve' | 'reject'
  ) => {
    if (!dashboard) return;
    try {
      await api.decideRewardClaim(dashboard.family._id, claimId, action);
      await loadDashboard(dashboard.family._id);
      notify(t(action === 'approve' ? 'toastRewardApproved' : 'toastRewardRejected'));
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Could not update reward request');
    }
  };

  const handleDeleteReward = async (rewardId: string) => {
    if (!dashboard) return;
    await api.deleteReward(dashboard.family._id, rewardId);
    await loadDashboard(dashboard.family._id);
    notify(t('toastRewardRemoved'));
  };

  const categoryMap = new Map(
    (dashboard?.categories || []).map((c) => [c._id, c])
  );

  const backlogTasks = (dashboard?.tasks || []).filter((t) => t.status === 'backlog');
  const inProgressTasks = (dashboard?.tasks || []).filter((t) => t.status === 'in_progress');
  const doneTasks = (dashboard?.tasks || []).filter((t) => t.status === 'done');
  const pendingConfirmations = doneTasks.filter((t) => t.verificationStatus === 'pending');
  const pendingRewardClaims = dashboard?.rewardClaims ?? [];

  const completedTodayCount = (dashboard?.history || []).filter(
    (h) => h.type === 'task_completed' && h.dateKey === dashboard?.todayDateKey
  ).length;

  const childLevel = dashboard?.family.level ?? 1;
  const experiencePoints = dashboard?.family.experiencePoints ?? 0;
  const xpThresholds = [0, 500, 1500, 10000];
  const xpLevelStart = xpThresholds[childLevel - 1] ?? 10000;
  const xpLevelTarget = xpThresholds[childLevel] ?? 10000;
  const xpProgress = childLevel >= 4
    ? 100
    : Math.min(100, Math.max(0, ((experiencePoints - xpLevelStart) / (xpLevelTarget - xpLevelStart)) * 100));

  return (
    <div className="app-shell">
      {/* Top Bar */}
      <header className="topbar">
        <div className="brand">
          <div className="brand-logo">🏆</div>
          <div>
            <h1>QuestBoard</h1>
            <div className="brand-sub">{t('appSubtitle')}</div>
          </div>
        </div>

        <div className="topbar-controls">
          <select
            className="family-select"
            value={familyId}
            onChange={(e) => {
              navigate(`/${e.target.value}/child-board`);
            }}
          >
            {families.map((f) => (
              <option key={f._id} value={f._id}>
                👨‍👩‍👧 {f.name}
              </option>
            ))}
          </select>

          <button
            className="btn btn-topbar"
            onClick={() => setShowFamilyModal(true)}
          >
            <Users size={15} /> {t('newFamily')}
          </button>

          {/* Language Switcher */}
          <div className="role-switcher" aria-label="Language switcher">
            <button
              className={`role-btn ${lang === 'en' ? 'active' : ''}`}
              onClick={() => setLang('en')}
            >
              EN
            </button>
            <button
              className={`role-btn ${lang === 'uk' ? 'active' : ''}`}
              onClick={() => setLang('uk')}
            >
              UA
            </button>
          </div>

          <div className="role-switcher">
            <Link
              className={`role-btn ${role === 'child' ? 'active' : ''}`}
              to={`/${familyId}/child-board`}
            >
              {dashboard?.family.child.avatar || '🦊'} {t('child')}
            </Link>
            {dashboard?.family.parents.map((parent) => (
              <Link
                key={parent._id}
                className={`role-btn ${parentId === parent._id ? 'active' : ''}`}
                to={`/${familyId}/parent-board/${parent._id}`}
                title={parent.name}
              >
                <Shield size={14} /> {parent.name}
              </Link>
            ))}
          </div>
        </div>
      </header>

      {/* Main Content */}
      {dashboard ? (
        <main className="main-content">
          {/* Player & Family Stats Banner */}
          <section className="stats-banner">
            <div className="player-info">
              <div className="avatar-circle">{dashboard.family.child.avatar}</div>
              <div>
                <h2 className="player-name">
                  {dashboard.family.child.name}
                  <span className="level-badge">
                    <Trophy size={12} /> {t('level')} {childLevel}
                  </span>
                  <span className="xp-help-wrap">
                    <span className="xp-progress" aria-label={t('xpProgressLabel', { current: experiencePoints, target: childLevel >= 4 ? 10000 : xpLevelTarget })}>
                      <span className="xp-progress-label">
                        {childLevel < 4 && (
                          <span>{experiencePoints} / {xpLevelTarget}</span>
                        )}
                      </span>
                      <span className="xp-progress-track" aria-hidden="true">
                        <span className="xp-progress-fill" style={{ width: `${xpProgress}%` }} />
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
                          <CircleHelp size={15} />
                        </button>
                        <span className="xp-help-tooltip" id="xp-level-help" role="tooltip">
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
                <div style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>
                  {dashboard.family.name} • {t('parentsLabel')}:{' '}
                  {dashboard.family.parents.map((p) => `${p.avatar} ${p.name}`).join(', ')}
                </div>
              </div>
            </div>

            <div className="stats-pills">
              <div className="stat-pill gold">
                <div className="stat-pill-label">{t('availablePoints')}</div>
                <div className="stat-pill-value">⭐ {dashboard.family.childPoints}</div>
              </div>
              <div className="stat-pill">
                <div className="stat-pill-label">{t('completedToday')}</div>
                <div className="stat-pill-value">✅ {completedTodayCount}</div>
              </div>
              <div className="stat-pill">
                <div className="stat-pill-label">{t('waitingApproval')}</div>
                <div className="stat-pill-value">
                  ⏳{' '}
                  {pendingConfirmations.length +
                    dashboard.suggestions.length +
                    pendingRewardClaims.length}
                </div>
              </div>
            </div>
          </section>

          {/* Action Bar */}
          <section className="action-bar">
            <div className="tab-group">
              <Link
                className={`tab-btn ${activeTab === 'board' ? 'active' : ''}`}
                to={role === 'parent' ? `/${familyId}/parent-board/${parentId}` : `/${familyId}/child-board`}
              >
                <LayoutGrid size={15} /> {t('questBoard')}
              </Link>
              <Link
                className={`tab-btn ${activeTab === 'history' ? 'active' : ''}`}
                to={`/${familyId}/history`}
              >
                <History size={15} /> {t('completedHistory')} ({dashboard.history.length})
              </Link>
            </div>

            {activeTab === 'board' && <div className="btn-group">
              {role === 'child' ? (
                <>
                  <button
                    className="btn btn-primary"
                    onClick={() => setShowSuggestTask(true)}
                  >
                    <Lightbulb size={15} /> {t('suggestExtraTask')}
                  </button>
                  <button
                    className="btn btn-warning"
                    disabled={dashboard.family.childPoints < 1}
                    onClick={() => setShowSpendExperience(true)}
                  >
                    {t('spendPointsForExperience')}
                  </button>
                </>
              ) : (
                <>
                  <button
                    className="btn btn-primary"
                    onClick={() => setShowCreateTask(true)}
                  >
                    <Plus size={15} /> {t('newTask')}
                  </button>
                  <button
                    className="btn btn-ghost"
                    onClick={() => setShowCreateCategory(true)}
                  >
                    <Tag size={15} /> {t('newCategory')}
                  </button>
                  <button
                    className="btn btn-warning"
                    onClick={() => setShowCreateReward(true)}
                  >
                    <Plus size={15} /> {t('newReward')}
                  </button>
                  <button
                    className="btn btn-success"
                    onClick={() => setShowAddPoints(true)}
                  >
                    <Award size={15} /> {t('addPoints')}
                  </button>
                </>
              )}
            </div>}
          </section>

          {/* Parent Review Queues */}
          {role === 'parent' &&
            (pendingConfirmations.length > 0 ||
              dashboard.suggestions.length > 0 ||
              pendingRewardClaims.length > 0) && (
              <section className="review-grid">
                {pendingConfirmations.length > 0 && (
                  <div className="review-card">
                    <h3>
                      <CheckCircle2 size={17} color="#d97706" /> {t('tasksWaitingConfirmation')} (
                      {pendingConfirmations.length})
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
                            onClick={() => handleConfirmTask(task._id, 'confirm')}
                          >
                            {t('confirm')}
                          </button>
                          <button
                            className="btn btn-ghost btn-sm"
                            onClick={() => handleConfirmTask(task._id, 'reject')}
                          >
                            {t('returnBtn')}
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                {dashboard.suggestions.length > 0 && (
                  <div className="review-card suggestions">
                    <h3>
                      <Lightbulb size={17} color="#7c3aed" /> {t('childSuggestions')} (
                      {dashboard.suggestions.length})
                    </h3>
                    {dashboard.suggestions.map((sug) => (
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
                            onClick={() => setApprovingSuggestion(sug)}
                          >
                            {t('estimateApprove')}
                          </button>
                          <button
                            className="btn btn-danger btn-sm"
                            onClick={() => handleDeleteTask(sug._id)}
                          >
                            {t('decline')}
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                {pendingRewardClaims.length > 0 && (
                  <div className="review-card">
                    <h3>
                      <CheckCircle2 size={17} color="#d97706" /> {t('rewardRequests')} (
                      {pendingRewardClaims.length})
                    </h3>
                    {pendingRewardClaims.map((claim) => {
                      const canAfford = dashboard.family.childPoints >= claim.costPoints;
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
                                  n: claim.costPoints - dashboard.family.childPoints,
                                })}`}
                            </div>
                          </div>
                          <div style={{ display: 'flex', gap: 6 }}>
                            <button
                              className="btn btn-success btn-sm"
                              disabled={!canAfford}
                              onClick={() => handleDecideRewardClaim(claim._id, 'approve')}
                            >
                              {t('approveReward')}
                            </button>
                            <button
                              className="btn btn-ghost btn-sm"
                              onClick={() => handleDecideRewardClaim(claim._id, 'reject')}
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
            )}

          {/* Child's pending suggestions notice */}
          {role === 'child' && dashboard.suggestions.length > 0 && (
            <div className="review-card suggestions">
              <h3>
                <Lightbulb size={16} color="#7c3aed" /> {t('yourSuggestionsWaiting')} (
                {dashboard.suggestions.length})
              </h3>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                {dashboard.suggestions.map((s) => (
                  <span
                    key={s._id}
                    className="meta-chip"
                    style={{ fontSize: '0.82rem', padding: '4px 10px' }}
                  >
                    💡 {s.title}
                  </span>
                ))}
              </div>
            </div>
          )}

          {/* Main Tab View: 4-Column Board OR History */}
          {activeTab === 'board' ? (
            <section className="board-grid">
              {/* Column 1: Backlog */}
              <div className="board-column">
                <div className="col-header">
                  <h3 className="col-title">
                    <ClipboardList size={18} color="#4f46e5" /> {t('backlog')}
                  </h3>
                  <span className="col-count">{backlogTasks.length}</span>
                </div>
                {backlogTasks.length === 0 ? (
                  <div className="col-empty">{t('emptyBacklog')}</div>
                ) : (
                  backlogTasks.map((task) => (
                    <TaskCard
                      key={task._id}
                      task={task}
                      category={categoryMap.get(task.categoryId)}
                      role={role}
                      onMove={handleMoveTask}
                      onConfirm={handleConfirmTask}
                      onDelete={handleDeleteTask}
                    />
                  ))
                )}
              </div>

              {/* Column 2: In Progress */}
              <div className="board-column">
                <div className="col-header">
                  <h3 className="col-title">
                    <Sparkles size={18} color="#0ea5e9" /> {t('inProgress')}
                  </h3>
                  <span className="col-count">{inProgressTasks.length}</span>
                </div>
                {inProgressTasks.length === 0 ? (
                  <div className="col-empty">{t('emptyInProgress')}</div>
                ) : (
                  inProgressTasks.map((task) => (
                    <TaskCard
                      key={task._id}
                      task={task}
                      category={categoryMap.get(task.categoryId)}
                      role={role}
                      onMove={handleMoveTask}
                      onConfirm={handleConfirmTask}
                      onDelete={handleDeleteTask}
                    />
                  ))
                )}
              </div>

              {/* Column 3: Done */}
              <div className="board-column">
                <div className="col-header">
                  <h3 className="col-title">
                    <CheckCircle2 size={18} color="#10b981" /> {t('done')}
                  </h3>
                  <span className="col-count">{doneTasks.length}</span>
                </div>
                {doneTasks.length === 0 ? (
                  <div className="col-empty">{t('emptyDone')}</div>
                ) : (
                  doneTasks.map((task) => (
                    <TaskCard
                      key={task._id}
                      task={task}
                      category={categoryMap.get(task.categoryId)}
                      role={role}
                      onMove={handleMoveTask}
                      onConfirm={handleConfirmTask}
                      onDelete={handleDeleteTask}
                    />
                  ))
                )}
              </div>

              {/* Column 4: Rewards */}
              <RewardColumn
                rewards={dashboard.rewards}
                childPoints={dashboard.family.childPoints}
                pendingRewardIds={pendingRewardClaims.map((claim) => claim.rewardId)}
                role={role}
                onClaim={handleClaimReward}
                onDelete={handleDeleteReward}
                onOpenCreate={() => setShowCreateReward(true)}
              />
            </section>
          ) : (
            <HistoryPanel
              history={dashboard.history}
              todayDateKey={dashboard.todayDateKey}
            />
          )}
        </main>
      ) : (
        <main className="main-content">
          <div className="col-empty">{t('loading')}</div>
        </main>
      )}

      {/* Modals */}
      {showFamilyModal && (
        <FamilyModal
          onClose={() => setShowFamilyModal(false)}
          onCreate={handleCreateFamily}
        />
      )}

      {requiresParentPin && dashboard && (
        <PinModal
          familyName={dashboard.family.name}
          onClose={() => {
            navigate('/login');
          }}
          onVerify={handleVerifyPin}
        />
      )}

      {showCreateTask && dashboard && (
        <CreateTaskModal
          categories={dashboard.categories}
          onClose={() => setShowCreateTask(false)}
          onCreate={async (payload) => {
            await api.createTask(dashboard.family._id, payload);
            await loadDashboard(dashboard.family._id);
            notify(t('toastTaskAdded'));
          }}
        />
      )}

      {showCreateCategory && dashboard && (
        <CreateCategoryModal
          onClose={() => setShowCreateCategory(false)}
          onCreate={async (payload) => {
            await api.createCategory(dashboard.family._id, payload);
            await loadDashboard(dashboard.family._id);
            notify(t('toastCategoryAdded', { name: payload.name }));
          }}
        />
      )}

      {showCreateReward && dashboard && (
        <CreateRewardModal
          onClose={() => setShowCreateReward(false)}
          onCreate={async (payload) => {
            await api.createReward(dashboard.family._id, payload);
            await loadDashboard(dashboard.family._id);
            notify(t('toastRewardAdded', { name: payload.title }));
          }}
        />
      )}

      {showAddPoints && dashboard && (
        <AddPointsModal
          onClose={() => setShowAddPoints(false)}
          onAward={handleAwardPoints}
        />
      )}

      {showSpendExperience && dashboard && (
        <SpendPointsForExperienceModal
          availablePoints={dashboard.family.childPoints}
          onClose={() => setShowSpendExperience(false)}
          onSpend={handleSpendExperience}
        />
      )}

      {showSuggestTask && dashboard && (
        <SuggestTaskModal
          categories={dashboard.categories}
          onClose={() => setShowSuggestTask(false)}
          onSubmit={async (payload) => {
            await api.suggestTask(dashboard.family._id, payload);
            await loadDashboard(dashboard.family._id);
            notify(t('toastSuggestionSent'));
          }}
        />
      )}

      {approvingSuggestion && dashboard && (
        <ApproveSuggestionModal
          suggestion={approvingSuggestion}
          categories={dashboard.categories}
          onClose={() => setApprovingSuggestion(null)}
          onApprove={async (taskId, payload) => {
            await api.approveSuggestion(dashboard.family._id, taskId, payload);
            await loadDashboard(dashboard.family._id);
            notify(t('toastSuggestionApproved'));
          }}
        />
      )}

      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}
