/**
 * Presentational template for the QuestBoard main application view.
 * Extracted out of `src/App.tsx` so layout markup stays cleanly separated from
 * state management (`useBoardController.ts`) and domain sub-components.
 */

import { Link } from 'react-router-dom';
import {
  Award,
  CheckCircle2,
  ClipboardList,
  History,
  LayoutGrid,
  Lightbulb,
  Plus,
  Sparkles,
  Tag,
} from 'lucide-react';
import { useI18n } from '../../i18n';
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
      entry.dateKey === dashboard?.todayDateKey
  ).length;
  const waitingApprovalCount =
    pendingConfirmations.length +
    (dashboard?.suggestions.length ?? 0) +
    pendingRewardClaims.length;

  return (
    <div className="app-shell">
      {/* Top Navigation Bar */}
      <BoardHeader
        familyId={familyId}
        parentId={parentId}
        role={role}
        families={families}
        dashboard={dashboard}
        onSelectFamily={actions.handleSelectFamily}
        onOpenNewFamily={() => modals.setShowFamilyModal(true)}
      />

      {/* Main Workspace */}
      {dashboard ? (
        <main className="main-content">
          {/* Player & Family Stats Banner */}
          <StatsBanner
            family={dashboard.family}
            role={role}
            completedTodayCount={completedTodayCount}
            waitingApprovalCount={waitingApprovalCount}
          />

          {/* View Tabs & Role-Specific Primary Actions */}
          <section className="action-bar">
            <div className="tab-group">
              <Link
                className={`tab-btn ${activeTab === 'board' ? 'active' : ''}`}
                to={
                  role === 'parent'
                    ? `/${familyId}/parent-board/${parentId}`
                    : `/${familyId}/child-board`
                }
              >
                <LayoutGrid size={15} /> {t('questBoard')}
              </Link>
              <Link
                className={`tab-btn ${activeTab === 'history' ? 'active' : ''}`}
                to={`/${familyId}/history`}
              >
                <History size={15} /> {t('completedHistory')} (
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
                      <Lightbulb size={15} /> {t('suggestExtraTask')}
                    </button>
                    <button
                      className="btn btn-warning"
                      disabled={dashboard.family.childPoints < 1}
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
                      <Plus size={15} /> {t('newTask')}
                    </button>
                    <button
                      className="btn btn-ghost"
                      onClick={() => modals.setShowCreateCategory(true)}
                    >
                      <Tag size={15} /> {t('newCategory')}
                    </button>
                    <button
                      className="btn btn-warning"
                      onClick={() => modals.setShowCreateReward(true)}
                    >
                      <Plus size={15} /> {t('newReward')}
                    </button>
                    <button
                      className="btn btn-success"
                      onClick={() => modals.setShowAddPoints(true)}
                    >
                      <Award size={15} /> {t('addPoints')}
                    </button>
                  </>
                )}
              </div>
            )}
          </section>

          {/* Parent Approval Queues (confirmations, suggestions, reward claims) */}
          {role === 'parent' && (
            <ParentReviewQueues
              childPoints={dashboard.family.childPoints}
              pendingConfirmations={pendingConfirmations}
              suggestions={dashboard.suggestions}
              pendingRewardClaims={pendingRewardClaims}
              onConfirmTask={actions.handleConfirmTask}
              onOpenApproveSuggestion={modals.setApprovingSuggestion}
              onDeclineSuggestion={actions.handleDeleteTask}
              onDecideRewardClaim={actions.handleDecideRewardClaim}
            />
          )}

          {/* Child's Pending Suggestions Notice */}
          {role === 'child' && dashboard.suggestions.length > 0 && (
            <div className="review-card suggestions">
              <h3>
                <Lightbulb size={16} color="#7c3aed" />{' '}
                {t('yourSuggestionsWaiting')} ({dashboard.suggestions.length})
              </h3>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                {dashboard.suggestions.map((suggestion) => (
                  <span
                    key={suggestion._id}
                    className="meta-chip"
                    style={{ fontSize: '0.82rem', padding: '4px 10px' }}
                  >
                    💡 {suggestion.title}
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
                childPoints={dashboard.family.childPoints}
                pendingRewardIds={pendingRewardClaims.map((c) => c.rewardId)}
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
            />
          )}
        </main>
      ) : (
        <main className="main-content">
          <div className="col-empty">{t('loading')}</div>
        </main>
      )}

      {/* Domain Modals */}
      {modals.showFamilyModal && (
        <FamilyModal
          onClose={() => modals.setShowFamilyModal(false)}
          onCreate={actions.handleCreateFamily}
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

      {modals.showSpendExperience && dashboard && (
        <SpendPointsForExperienceModal
          availablePoints={dashboard.family.childPoints}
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

      {modals.approvingSuggestion && dashboard && (
        <ApproveSuggestionModal
          suggestion={modals.approvingSuggestion}
          categories={dashboard.categories}
          onClose={() => modals.setApprovingSuggestion(null)}
          onApprove={actions.handleApproveSuggestion}
        />
      )}

      {/* Toast Feedback Banner */}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}
