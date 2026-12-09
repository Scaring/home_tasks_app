import { useCallback, useEffect, useState } from 'react';
import {
  CheckCircle2,
  ClipboardList,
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
  ApproveSuggestionModal,
  CreateCategoryModal,
  CreateRewardModal,
  CreateTaskModal,
} from './components/ParentModals';
import { SuggestTaskModal } from './components/SuggestTaskModal';

export function App() {
  const { lang, setLang, t } = useI18n();
  const [families, setFamilies] = useState<FamilySummary[]>([]);
  const [selectedFamilyId, setSelectedFamilyId] = useState<string>('');
  const [dashboard, setDashboard] = useState<DashboardData | null>(null);
  const [role, setRole] = useState<MemberRole>('child');
  const [activeTab, setActiveTab] = useState<'board' | 'history'>('board');
  const [unlockedParentFamilies, setUnlockedParentFamilies] = useState<Record<string, boolean>>({});

  // Modals
  const [showFamilyModal, setShowFamilyModal] = useState(false);
  const [showPinModal, setShowPinModal] = useState(false);
  const [showCreateTask, setShowCreateTask] = useState(false);
  const [showCreateCategory, setShowCreateCategory] = useState(false);
  const [showCreateReward, setShowCreateReward] = useState(false);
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
    if (list.length > 0 && !selectedFamilyId) {
      setSelectedFamilyId(list[0]._id);
    }
  }, [selectedFamilyId]);

  const loadDashboard = useCallback(async (familyId: string) => {
    if (!familyId) return;
    const data = await api.getDashboard(familyId);
    setDashboard(data);
  }, []);

  useEffect(() => {
    loadFamilies();
  }, [loadFamilies]);

  useEffect(() => {
    if (selectedFamilyId) {
      loadDashboard(selectedFamilyId);
    }
  }, [selectedFamilyId, loadDashboard]);

  const handleSwitchRole = (targetRole: MemberRole) => {
    if (targetRole === 'child') {
      setRole('child');
      return;
    }
    if (
      dashboard?.family.hasParentPin &&
      !unlockedParentFamilies[dashboard.family._id]
    ) {
      setShowPinModal(true);
      return;
    }
    setRole('parent');
  };

  const handleVerifyPin = async (pin: string) => {
    if (!dashboard) return false;
    const { valid } = await api.verifyPin(dashboard.family._id, pin);
    if (valid) {
      setUnlockedParentFamilies((prev) => ({
        ...prev,
        [dashboard.family._id]: true,
      }));
      setShowPinModal(false);
      setRole('parent');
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
    setSelectedFamilyId(created._id);
    setRole('parent');
    setUnlockedParentFamilies((prev) => ({ ...prev, [created._id]: true }));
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
      if (res.earnedBonus) {
        notify(
          t('toastAwardedBonus', {
            total: res.totalEarned ?? 0,
            bonus: res.earnedBonus,
          })
        );
      } else {
        notify(t('toastAwarded', { total: res.totalEarned ?? 0 }));
      }
    } else {
      notify(t('toastSentBack'));
    }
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
      notify(t('toastRewardClaimed'));
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Could not claim reward');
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

  const completedTodayCount = (dashboard?.history || []).filter(
    (h) => h.type === 'task_completed' && h.dateKey === dashboard?.todayDateKey
  ).length;

  const childLevel = dashboard
    ? Math.floor(dashboard.family.totalPointsEarned / 100) + 1
    : 1;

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
            value={selectedFamilyId}
            onChange={(e) => {
              setSelectedFamilyId(e.target.value);
              setRole('child');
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
            <button
              className={`role-btn ${role === 'child' ? 'active' : ''}`}
              onClick={() => handleSwitchRole('child')}
            >
              {dashboard?.family.child.avatar || '🦊'} {t('child')}
            </button>
            <button
              className={`role-btn ${role === 'parent' ? 'active' : ''}`}
              onClick={() => handleSwitchRole('parent')}
            >
              <Shield size={14} /> {t('parent')}
            </button>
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
                  ⏳ {pendingConfirmations.length + dashboard.suggestions.length}
                </div>
              </div>
            </div>
          </section>

          {/* Action Bar */}
          <section className="action-bar">
            <div className="tab-group">
              <button
                className={`tab-btn ${activeTab === 'board' ? 'active' : ''}`}
                onClick={() => setActiveTab('board')}
              >
                <LayoutGrid size={15} /> {t('questBoard')}
              </button>
              <button
                className={`tab-btn ${activeTab === 'history' ? 'active' : ''}`}
                onClick={() => setActiveTab('history')}
              >
                <History size={15} /> {t('completedHistory')} ({dashboard.history.length})
              </button>
            </div>

            <div className="btn-group">
              {role === 'child' ? (
                <button
                  className="btn btn-primary"
                  onClick={() => setShowSuggestTask(true)}
                >
                  <Lightbulb size={15} /> {t('suggestExtraTask')}
                </button>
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
                </>
              )}
            </div>
          </section>

          {/* Parent Review Queues */}
          {role === 'parent' &&
            (pendingConfirmations.length > 0 || dashboard.suggestions.length > 0) && (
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

      {showPinModal && dashboard && (
        <PinModal
          familyName={dashboard.family.name}
          onClose={() => setShowPinModal(false)}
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
