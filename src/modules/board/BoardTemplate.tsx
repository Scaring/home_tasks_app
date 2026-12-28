/**
 * Presentational template for the QuestBoard main application view.
 * Extracted out of `src/App.tsx` so layout markup stays cleanly separated from
 * state management (`useBoardController.ts`) and domain sub-components.
 */

import { Link } from 'react-router-dom';
import { useI18n } from '../../i18n';
import { Emoji, Icon } from '../../icons/Icon';
import { useThemeScope } from '../../theme/ThemeProvider';
import type { BoardController } from './useBoardController';
import { BoardHeader } from './components/BoardHeader';
import { ParentReviewQueues } from './components/ParentReviewQueues';
import { StatsBanner } from '../families/components/StatsBanner';
import { FamilyModal } from '../families/components/FamilyModal';
import { PinModal } from '../families/components/PinModal';
import { AddPointsModal } from '../families/components/AddPointsModal';
import { SpendPointsForExperienceModal } from '../families/components/SpendExperienceModal';
import { CreateCategoryModal } from '../categories/components/CreateCategoryModal';
import { TaskCard } from '../tasks/components/TaskCard';
import { CreateTaskModal } from '../tasks/components/CreateTaskModal';
import { SuggestTaskModal } from '../tasks/components/SuggestTaskModal';
import { ApproveSuggestionModal } from '../tasks/components/ApproveSuggestionModal';
import { RewardColumn } from '../rewards/components/RewardColumn';
import { CreateRewardModal } from '../rewards/components/CreateRewardModal';
import { SuggestRewardModal } from '../rewards/components/SuggestRewardModal';
import { HistoryPanel } from '../history/components/HistoryPanel';

interface BoardTemplateProps {
  controller: BoardController;
}

export function BoardTemplate({ controller }: BoardTemplateProps) {
  const { t } = useI18n();
  const {
    familyId,
    parentId,
    role,
    activeTab,
    activeChildId,
    setActiveChildId,
    families,
    dashboard,
    requiresParentPin,
    toast,
    modals,
    actions,
  } = controller;

  // Derived column lists & counters from dashboard data
  const categoryMap = new Map(
    (dashboard?.categories || []).map((c) => [c._id, c])
  );
  const activeChild =
    dashboard?.children.find((child) => child._id === activeChildId) ??
    dashboard?.children[0];
  useThemeScope(
    role === 'parent'
      ? { theme: 'calm', surface: 'parent' }
      : { theme: activeChild?.theme ?? 'calm', surface: 'child', ageMode: activeChild?.ageMode }
  );
  const backlogTasks = (dashboard?.tasks || []).filter(
    (task) => task.status === 'backlog'
  );
  const inProgressTasks = (dashboard?.tasks || []).filter(
    (task) => task.status === 'in_progress'
  );
  const doneTasks = (dashboard?.tasks || []).filter(
    (task) => task.status === 'done'
  );
  const pendingConfirmations = doneTasks.filter(
    (task) => task.verificationStatus === 'pending'
  );
  const pendingRewardClaims = dashboard?.rewardClaims ?? [];
  const completedTodayCount = (dashboard?.history || []).filter(
    (entry) =>
      entry.type === 'task_completed' &&
      entry.dateKey === dashboard?.todayDateKey &&
      (!activeChild || entry.childId === activeChild._id)
  ).length;
  const waitingApprovalCount =
    pendingConfirmations.filter(
      (task) => !activeChild || task.childId === activeChild._id
    ).length +
    (dashboard?.suggestions.filter(
      (suggestion) => !activeChild || suggestion.childId === activeChild._id
    ).length ?? 0) +
    pendingRewardClaims.filter(
      (claim) => !activeChild || claim.childId === activeChild._id
    ).length +
    (dashboard?.rewardSuggestions.length ?? 0);

  return (
    <div className="app-shell">
      {/* Top Navigation Bar */}
      <BoardHeader
        familyId={familyId}
        parentId={parentId}
        role={role}
        families={families}
        dashboard={dashboard}
        sessionRole={controller.sessionRole}
        activeChildId={activeChildId}
        onSelectChild={setActiveChildId}
        onOpenSettings={() => modals.setShowFamilyModal(true)}
        onLogout={actions.handleLogout}
      />

      {/* Main Workspace */}
      {dashboard && activeChild ? (
        <main className="main-content">
          {/* Player & Family Stats Banner */}
          <StatsBanner
            family={dashboard.family}
            child={activeChild}
            role={role}
            completedTodayCount={completedTodayCount}
            waitingApprovalCount={waitingApprovalCount}
            onManageChildren={() => modals.setShowFamilyModal(true)}
          />

          {/* View Tabs & Role-Specific Primary Actions */}
          <section className="action-bar">
            <div className="tab-group">
              <Link
                className={`tab-btn ${activeTab === 'board' ? 'active' : ''}`}
                to={
                  role === 'parent'
                    ? `/${familyId}/parent-board/${parentId}`
                    : `/${familyId}/child-board/${activeChild._id}`
                }
              >
                <Icon name="nav.board" /> {t('questBoard')}
              </Link>
              <Link
                className={`tab-btn ${activeTab === 'history' ? 'active' : ''}`}
                to={
                  role === 'parent'
                    ? `/${familyId}/parent-board/${parentId}/history`
                    : `/${familyId}/child-board/${activeChild._id}/history`
                }
              >
                <Icon name="nav.history" /> {t('completedHistory')} (
                {dashboard.history.length})
              </Link>
            </div>

            {activeTab === 'board' && (
              <div className="btn-group">
                {role === 'child' ? (
                  <>
                    <button
                      className="btn btn-primary"
                      onClick={() => modals.setShowSuggestTask(true)}
                    >
                      <Icon name="action.suggest" /> {t('suggestExtraTask')}
                    </button>
                    <button
                      className="btn btn-warning"
                      onClick={() => modals.setShowSuggestReward(true)}
                    >
                      <Icon name="action.gift" /> {t('suggestReward')}
                    </button>
                    <button
                      className="btn btn-warning"
                      disabled={activeChild.childPoints < 1}
                      onClick={() => modals.setShowSpendExperience(true)}
                    >
                      {t('spendPointsForExperience')}
                    </button>
                  </>
                ) : (
                  <>
                    <button
                      className="btn btn-primary"
                      onClick={() => modals.setShowCreateTask(true)}
                    >
                      <Icon name="action.add" /> {t('newTask')}
                    </button>
                    <button
                      className="btn btn-ghost"
                      onClick={() => modals.setShowCreateCategory(true)}
                    >
                      <Icon name="action.category" /> {t('newCategory')}
                    </button>
                    <button
                      className="btn btn-warning"
                      onClick={() => modals.setShowCreateReward(true)}
                    >
                      <Icon name="action.gift" /> {t('newReward')}
                    </button>
                    <button
                      className="btn btn-success"
                      onClick={() => modals.setShowAddPoints(true)}
                    >
                      <Icon name="action.award" /> {t('addPoints')}
                    </button>
                  </>
                )}
              </div>
            )}
          </section>

          {/* Parent Approval Queues (confirmations, suggestions, reward claims) */}
          {role === 'parent' && (
            <ParentReviewQueues
              children={dashboard.children}
              pendingConfirmations={pendingConfirmations}
              suggestions={dashboard.suggestions}
              pendingRewardClaims={pendingRewardClaims}
              rewardSuggestions={dashboard.rewardSuggestions}
              onConfirmTask={actions.handleConfirmTask}
              onOpenApproveSuggestion={modals.setApprovingSuggestion}
              onDeclineSuggestion={actions.handleDeleteTask}
              onOpenApproveRewardSuggestion={
                modals.setApprovingRewardSuggestion
              }
              onDeclineRewardSuggestion={actions.handleDeleteReward}
              onDecideRewardClaim={actions.handleDecideRewardClaim}
            />
          )}

          {/* Child's Pending Suggestions Notice */}
          {role === 'child' && dashboard.suggestions.length > 0 && (
            <div className="review-card suggestions">
              <h3>
                <Icon name="action.suggest" size={18} />{' '}
                {t('yourSuggestionsWaiting')} ({dashboard.suggestions.length})
              </h3>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                {dashboard.suggestions.map((suggestion) => (
                  <span
                    key={suggestion._id}
                    className="meta-chip"
                    style={{ fontSize: '0.82rem', padding: '4px 10px' }}
                  >
                    <Icon name="action.suggest" /> {suggestion.title}
                  </span>
                ))}
              </div>
            </div>
          )}
          {role === 'child' && dashboard.rewardSuggestions.length > 0 && (
            <div className="review-card suggestions">
              <h3>
                <Icon name="action.gift" size={18} />{' '}
                {t('yourRewardSuggestionsWaiting')} (
                {dashboard.rewardSuggestions.length})
              </h3>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                {dashboard.rewardSuggestions.map((suggestion) => (
                  <span
                    key={suggestion._id}
                    className="meta-chip"
                    style={{ fontSize: '0.82rem', padding: '4px 10px' }}
                  >
                    <Emoji char={suggestion.icon} /> {suggestion.title}
                  </span>
                ))}
              </div>
            </div>
          )}

          {/* Active View: 4-Column Quest Board OR History Timeline */}
          {activeTab === 'board' ? (
            <section className="board-grid">
              {/* Column 1: Backlog */}
              <div className="board-column">
                <div className="col-header">
                  <h3 className="col-title">
                    <Icon name="nav.backlog" size={20} /> {t('backlog')}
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
                      child={dashboard.children.find(
                        (child) => child._id === task.childId
                      )}
                      onMove={actions.handleMoveTask}
                      onConfirm={actions.handleConfirmTask}
                      onDelete={actions.handleDeleteTask}
                    />
                  ))
                )}
              </div>

              {/* Column 2: In Progress */}
              <div className="board-column">
                <div className="col-header">
                  <h3 className="col-title">
                    <Icon name="status.in-progress" size={20} /> {t('inProgress')}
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
                      child={dashboard.children.find(
                        (child) => child._id === task.childId
                      )}
                      onMove={actions.handleMoveTask}
                      onConfirm={actions.handleConfirmTask}
                      onDelete={actions.handleDeleteTask}
                    />
                  ))
                )}
              </div>

              {/* Column 3: Done */}
              <div className="board-column">
                <div className="col-header">
                  <h3 className="col-title">
                    <Icon name="action.done" size={20} /> {t('done')}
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
                      child={dashboard.children.find(
                        (child) => child._id === task.childId
                      )}
                      onMove={actions.handleMoveTask}
                      onConfirm={actions.handleConfirmTask}
                      onDelete={actions.handleDeleteTask}
                    />
                  ))
                )}
              </div>

              {/* Column 4: Rewards */}
              <RewardColumn
                rewards={dashboard.rewards}
                children={dashboard.children}
                activeChildId={activeChild._id}
                childPoints={activeChild.childPoints}
                pendingClaims={pendingRewardClaims}
                role={role}
                onClaim={actions.handleClaimReward}
                onDelete={actions.handleDeleteReward}
                onOpenCreate={() => modals.setShowCreateReward(true)}
              />
            </section>
          ) : (
            <HistoryPanel
              history={dashboard.history}
              todayDateKey={dashboard.todayDateKey}
              children={dashboard.children}
              parentView={role === 'parent'}
            />
          )}
        </main>
      ) : (
        <main className="main-content">
          <div className="col-empty">{t('loading')}</div>
        </main>
      )}

      {/* Domain Modals */}
      {modals.showFamilyModal && dashboard && (
        <FamilyModal
          family={dashboard.family}
          role={role}
          activeChild={activeChild}
          hasParentAuth={controller.hasParentAuth}
          onClose={() => modals.setShowFamilyModal(false)}
          onAddChild={actions.handleAddChild}
          onUpdateChild={actions.handleUpdateChild}
          onRemoveChild={actions.handleRemoveChild}
          onUnlockParent={actions.handleUnlockParentSettings}
          onChangeOwnTheme={actions.handleChangeOwnTheme}
          onUpdateChildSettings={actions.handleUpdateChildSettings}
        />
      )}

      {requiresParentPin && dashboard && (
        <PinModal
          familyName={dashboard.family.name}
          onClose={actions.handleClosePinModal}
          onVerify={actions.handleVerifyPin}
        />
      )}

      {modals.showCreateTask && dashboard && (
        <CreateTaskModal
          categories={dashboard.categories}
          children={dashboard.children}
          onClose={() => modals.setShowCreateTask(false)}
          onCreate={actions.handleCreateTask}
        />
      )}

      {modals.showCreateCategory && dashboard && (
        <CreateCategoryModal
          onClose={() => modals.setShowCreateCategory(false)}
          onCreate={actions.handleCreateCategory}
        />
      )}

      {modals.showCreateReward && dashboard && (
        <CreateRewardModal
          children={dashboard.children}
          onClose={() => modals.setShowCreateReward(false)}
          onCreate={actions.handleCreateReward}
        />
      )}

      {modals.showAddPoints && dashboard && (
        <AddPointsModal
          onClose={() => modals.setShowAddPoints(false)}
          onAward={actions.handleAwardPoints}
        />
      )}

      {modals.showSpendExperience && dashboard && activeChild && (
        <SpendPointsForExperienceModal
          availablePoints={activeChild.childPoints}
          onClose={() => modals.setShowSpendExperience(false)}
          onSpend={actions.handleSpendExperience}
        />
      )}

      {modals.showSuggestTask && dashboard && (
        <SuggestTaskModal
          categories={dashboard.categories}
          onClose={() => modals.setShowSuggestTask(false)}
          onSubmit={actions.handleSuggestTask}
        />
      )}

      {modals.showSuggestReward && dashboard && (
        <SuggestRewardModal
          onClose={() => modals.setShowSuggestReward(false)}
          onSubmit={actions.handleSuggestReward}
        />
      )}

      {modals.approvingSuggestion && dashboard && (
        <ApproveSuggestionModal
          suggestion={modals.approvingSuggestion}
          categories={dashboard.categories}
          children={dashboard.children}
          onClose={() => modals.setApprovingSuggestion(null)}
          onApprove={actions.handleApproveSuggestion}
        />
      )}

      {modals.approvingRewardSuggestion && dashboard && (
        <CreateRewardModal
          children={dashboard.children}
          suggestion={modals.approvingRewardSuggestion}
          onClose={() => modals.setApprovingRewardSuggestion(null)}
          onCreate={(payload) =>
            actions.handleApproveRewardSuggestion(
              modals.approvingRewardSuggestion!._id,
              payload
            )
          }
        />
      )}

      {/* Toast Feedback Banner */}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}
