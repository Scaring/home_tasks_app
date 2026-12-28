/**
 * Board controller hook (`useBoardController`).
 * Separates all stateful business logic, API calls, route synchronization,
 * midnight rollover refresh timers, modal visibility, and toast feedback
 * from the presentational `BoardTemplate` JSX.
 */

import { useCallback, useEffect, useState } from "react";
import { useLocation, useNavigate, useParams } from "react-router-dom";
import { api, type FamilySummary } from "../../api";
import { useI18n } from "../../i18n";
import type {
  DashboardData,
  MemberRole,
  Task,
  TaskRecurrence,
  TaskStatus,
} from "../../../shared/types";

export function useBoardController() {
  const { t } = useI18n();
  const { familyId = "", parentId } = useParams();
  const location = useLocation();
  const navigate = useNavigate();

  // Core data state
  const [families, setFamilies] = useState<FamilySummary[]>([]);
  const [dashboard, setDashboard] = useState<DashboardData | null>(null);
  const [unlockedParentFamilies, setUnlockedParentFamilies] = useState<
    Record<string, boolean>
  >({});

  // Derived route & access state
  const role: MemberRole = parentId ? "parent" : "child";
  const activeTab: "board" | "history" = location.pathname.endsWith("/history")
    ? "history"
    : "board";
  const parentAuthenticated = Boolean(
    (location.state as { parentAuthenticated?: boolean } | null)
      ?.parentAuthenticated,
  );
  const requiresParentPin = Boolean(
    parentId &&
    dashboard?.family.hasParentPin &&
    !parentAuthenticated &&
    !unlockedParentFamilies[familyId],
  );

  // Modal visibility flags
  const [showFamilyModal, setShowFamilyModal] = useState(false);
  const [showCreateTask, setShowCreateTask] = useState(false);
  const [showCreateCategory, setShowCreateCategory] = useState(false);
  const [showCreateReward, setShowCreateReward] = useState(false);
  const [showAddPoints, setShowAddPoints] = useState(false);
  const [showSpendExperience, setShowSpendExperience] = useState(false);
  const [showSuggestTask, setShowSuggestTask] = useState(false);
  const [approvingSuggestion, setApprovingSuggestion] = useState<Task | null>(
    null,
  );

  // Transient toast notification state
  const [toast, setToast] = useState<string | null>(null);

  const notify = useCallback((msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3000);
  }, []);

  // Data loaders
  const loadFamilies = useCallback(async () => {
    try {
      const list = await api.getFamilies();
      setFamilies(list);
    } catch {
      navigate("/login", { replace: true });
    }
  }, [navigate]);

  const loadDashboard = useCallback(
    async (targetFamilyId: string) => {
      if (!targetFamilyId) return;
      try {
        const data = await api.getDashboard(targetFamilyId);
        setDashboard(data);
      } catch {
        navigate("/login", { replace: true });
      }
    },
    [navigate],
  );

  // Load family selector list on mount
  useEffect(() => {
    loadFamilies();
  }, [loadFamilies]);

  // Reload dashboard whenever route family or parent changes
  useEffect(() => {
    setDashboard(null);
    if (familyId) {
      loadDashboard(familyId);
    }
  }, [familyId, parentId, loadDashboard]);

  // Auto-refresh dashboard right after local midnight to reflect daily task resets
  useEffect(() => {
    if (!familyId) return;

    const now = new Date();
    const midnight = new Date(now);
    midnight.setHours(24, 0, 0, 0);
    const timeout = window.setTimeout(
      () => loadDashboard(familyId),
      midnight.getTime() - now.getTime() + 1000,
    );

    return () => window.clearTimeout(timeout);
  }, [familyId, dashboard?.todayDateKey, loadDashboard]);

  // Redirect to login if the URL specifies a parentId that does not belong to this family
  useEffect(() => {
    if (
      parentId &&
      dashboard &&
      !dashboard.family.parents.some((parent) => parent._id === parentId)
    ) {
      navigate("/login", { replace: true });
    }
  }, [dashboard, navigate, parentId]);

  // --- Domain Action Handlers ---

  const handleClosePinModal = () => {
    navigate("/login");
  };

  const handleVerifyPin = async (pin: string) => {
    if (!dashboard) return false;
    const { valid } = await api.verifyPin(dashboard.family._id, pin);
    if (valid) {
      setUnlockedParentFamilies((prev) => ({
        ...prev,
        [dashboard.family._id]: true,
      }));
      notify(t("toastParentUnlocked"));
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
    notify(t("toastWelcome", { name: created.name }));
  };

  const handleMoveTask = async (taskId: string, status: TaskStatus) => {
    if (!dashboard) return;
    await api.updateTaskStatus(dashboard.family._id, taskId, status);
    await loadDashboard(dashboard.family._id);
    if (status === "done") {
      notify(t("toastMovedDone"));
    }
  };

  const handleConfirmTask = async (
    taskId: string,
    action: "confirm" | "reject",
  ) => {
    if (!dashboard) return;
    const res = await api.confirmTask(dashboard.family._id, taskId, action);
    await loadDashboard(dashboard.family._id);
    if (action === "confirm") {
      const totalBonus = (res.earnedBonus ?? 0) + (res.levelBonus ?? 0);
      const earnedExperience = res.earnedExperience ?? 0;
      if (totalBonus) {
        notify(
          t("toastAwardedBonus", {
            total: res.totalEarned ?? 0,
            bonus: totalBonus,
            xp: earnedExperience,
          }),
        );
      } else if (earnedExperience) {
        notify(
          t("toastAwardedWithXp", {
            total: res.totalEarned ?? 0,
            xp: earnedExperience,
          }),
        );
      } else {
        notify(t("toastAwarded", { total: res.totalEarned ?? 0 }));
      }
    } else {
      notify(t("toastSentBack"));
    }
  };

  const handleCreateTask = async (payload: {
    title: string;
    description: string;
    categoryId: string;
    points: number;
    bonusPoints: number;
    deadline?: string;
    recurrence: TaskRecurrence;
  }) => {
    if (!dashboard) return;
    await api.createTask(dashboard.family._id, payload);
    await loadDashboard(dashboard.family._id);
    notify(t("toastTaskAdded"));
  };

  const handleCreateCategory = async (payload: {
    name: string;
    icon: string;
    color: string;
  }) => {
    if (!dashboard) return;
    await api.createCategory(dashboard.family._id, payload);
    await loadDashboard(dashboard.family._id);
    notify(t("toastCategoryAdded", { name: payload.name }));
  };

  const handleCreateReward = async (payload: {
    title: string;
    description: string;
    costPoints: number;
    icon: string;
  }) => {
    if (!dashboard) return;
    await api.createReward(dashboard.family._id, payload);
    await loadDashboard(dashboard.family._id);
    notify(t("toastRewardAdded", { name: payload.title }));
  };

  const handleSuggestTask = async (payload: {
    title: string;
    description: string;
    categoryId: string;
  }) => {
    if (!dashboard) return;
    await api.suggestTask(dashboard.family._id, payload);
    await loadDashboard(dashboard.family._id);
    notify(t("toastSuggestionSent"));
  };

  const handleApproveSuggestion = async (
    taskId: string,
    payload: {
      points: number;
      bonusPoints: number;
      deadline?: string;
      recurrence: TaskRecurrence;
      categoryId: string;
    },
  ) => {
    if (!dashboard) return;
    await api.approveSuggestion(dashboard.family._id, taskId, payload);
    await loadDashboard(dashboard.family._id);
    notify(t("toastSuggestionApproved"));
  };

  const handleSpendExperience = async (points: number) => {
    if (!dashboard) return;
    try {
      const result = await api.levelUp(dashboard.family._id, points);
      await loadDashboard(dashboard.family._id);
      notify(
        result.levelsGained > 0
          ? t("toastExperienceLevelUp", {
              points: result.spentPoints,
              level: result.level,
            })
          : t("toastExperiencePurchased", { points: result.spentPoints }),
      );
    } catch (err) {
      notify(err instanceof Error ? err.message : "Could not buy experience");
    }
  };

  const handleAwardPoints = async (points: number) => {
    if (!dashboard) return;
    await api.awardPoints(dashboard.family._id, points);
    await loadDashboard(dashboard.family._id);
    notify(t("toastPointsAdded", { points }));
  };

  const handleDeleteTask = async (taskId: string) => {
    if (!dashboard) return;
    await api.deleteTask(dashboard.family._id, taskId);
    await loadDashboard(dashboard.family._id);
    notify(t("toastTaskRemoved"));
  };

  const handleClaimReward = async (rewardId: string) => {
    if (!dashboard) return;
    try {
      await api.claimReward(dashboard.family._id, rewardId);
      await loadDashboard(dashboard.family._id);
      notify(t("toastRewardRequested"));
    } catch (err) {
      notify(err instanceof Error ? err.message : "Could not claim reward");
    }
  };

  const handleDecideRewardClaim = async (
    claimId: string,
    action: "approve" | "reject",
  ) => {
    if (!dashboard) return;
    try {
      await api.decideRewardClaim(dashboard.family._id, claimId, action);
      await loadDashboard(dashboard.family._id);
      notify(
        t(action === "approve" ? "toastRewardApproved" : "toastRewardRejected"),
      );
    } catch (err) {
      notify(
        err instanceof Error ? err.message : "Could not update reward request",
      );
    }
  };

  const handleDeleteReward = async (rewardId: string) => {
    if (!dashboard) return;
    await api.deleteReward(dashboard.family._id, rewardId);
    await loadDashboard(dashboard.family._id);
    notify(t("toastRewardRemoved"));
  };

  const handleLogout = async () => {
    try {
      await api.logout();
    } finally {
      navigate("/login", { replace: true });
    }
  };

  return {
    familyId,
    parentId,
    role,
    activeTab,
    families,
    dashboard,
    requiresParentPin,
    toast,
    modals: {
      showFamilyModal,
      setShowFamilyModal,
      showCreateTask,
      setShowCreateTask,
      showCreateCategory,
      setShowCreateCategory,
      showCreateReward,
      setShowCreateReward,
      showAddPoints,
      setShowAddPoints,
      showSpendExperience,
      setShowSpendExperience,
      showSuggestTask,
      setShowSuggestTask,
      approvingSuggestion,
      setApprovingSuggestion,
    },
    actions: {
      handleClosePinModal,
      handleVerifyPin,
      handleCreateFamily,
      handleMoveTask,
      handleConfirmTask,
      handleCreateTask,
      handleCreateCategory,
      handleCreateReward,
      handleSuggestTask,
      handleApproveSuggestion,
      handleSpendExperience,
      handleAwardPoints,
      handleDeleteTask,
      handleClaimReward,
      handleDecideRewardClaim,
      handleDeleteReward,
      handleLogout,
    },
  };
}

export type BoardController = ReturnType<typeof useBoardController>;
