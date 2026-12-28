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
import type { ChildProfileUpdate, ParentAuth } from "../families/family.api";
import type {
  AgeMode,
  AuthMember,
  ChildProfile,
  ChildTheme,
  DashboardData,
  MemberRole,
  Reward,
  RewardType,
  Task,
  TaskRecurrence,
  TaskStatus,
} from "../../../shared/types";

export function useBoardController() {
  const { t } = useI18n();
  const { familyId = "", parentId, childId } = useParams();
  const location = useLocation();
  const navigate = useNavigate();

  // Core data state
  const [families, setFamilies] = useState<FamilySummary[]>([]);
  const [sessionMember, setSessionMember] = useState<AuthMember | null>(null);
  const [dashboard, setDashboard] = useState<DashboardData | null>(null);
  const [unlockedParentFamilies, setUnlockedParentFamilies] = useState<
    Record<string, boolean>
  >({});
  // PIN verified in this session, kept in memory only and sent with parent-side child updates.
  const [verifiedParentPin, setVerifiedParentPin] = useState<{
    familyId: string;
    pin: string;
  } | null>(null);

  // Derived route & access state
  const role: MemberRole = parentId ? "parent" : "child";
  const [activeChildId, setActiveChildIdState] = useState(childId ?? "");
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
  const [showSuggestReward, setShowSuggestReward] = useState(false);
  const [approvingRewardSuggestion, setApprovingRewardSuggestion] =
    useState<Reward | null>(null);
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
  const loadSession = useCallback(async () => {
    try {
      const { member, family } = await api.getMe();
      setSessionMember(member);
      setFamilies([family]);
    } catch {
      navigate("/login", { replace: true });
    }
  }, [navigate]);

  const loadDashboard = useCallback(async (targetFamilyId: string) => {
    if (!targetFamilyId) return;
    let data: DashboardData;
    try {
      data = await api.getDashboard(
        targetFamilyId,
        role === "child" ? childId : undefined,
      );
    } catch {
      navigate("/login", { replace: true });
      return;
    }
    setDashboard(data);
    setActiveChildIdState((current) =>
      role === "child"
        ? data.activeChildId ?? data.children[0]?._id ?? ""
        : data.children.some((child) => child._id === current)
          ? current
          : data.children[0]?._id || "",
    );
  }, [childId, navigate, role]);

  // Load the signed-in member and their family on mount
  useEffect(() => {
    loadSession();
  }, [loadSession]);

  // A child session only has its own board
  useEffect(() => {
    if (
      sessionMember?.role === "child" &&
      (parentId || childId !== sessionMember._id)
    ) {
      navigate(`/${sessionMember.familyId}/child-board/${sessionMember._id}`, {
        replace: true,
      });
    }
  }, [childId, navigate, parentId, sessionMember]);

  // Reload dashboard whenever route family or parent changes
  useEffect(() => {
    setDashboard(null);
    if (familyId) {
      loadDashboard(familyId);
    }
  }, [familyId, parentId, childId, loadDashboard]);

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
    const firstChildId = dashboard?.activeChildId ?? dashboard?.children[0]?._id;
    if (role === "child" && !childId && firstChildId) {
      navigate(`/${familyId}/child-board/${firstChildId}`, {
        replace: true,
      });
    }
    if (
      parentId &&
      dashboard &&
      !dashboard.family.parents.some((parent) => parent._id === parentId)
    ) {
      navigate("/login", { replace: true });
    }
  }, [childId, dashboard, familyId, navigate, parentId, role]);

  const setActiveChildId = (nextChildId: string) => {
    setActiveChildIdState(nextChildId);
  };

  const parentAuth: ParentAuth | null = !dashboard
    ? null
    : !dashboard.family.hasParentPin
      ? { pin: "" }
      : verifiedParentPin?.familyId === dashboard.family._id
        ? { pin: verifiedParentPin.pin }
        : null;

  /** Applies a child profile change to the dashboard copy without a reload. */
  const patchChildLocally = (
    childIdToPatch: string,
    patch: Partial<ChildProfile>,
  ) => {
    const apply = (children: ChildProfile[]) =>
      children.map((child) =>
        child._id === childIdToPatch ? { ...child, ...patch } : child,
      );
    setDashboard((current) =>
      current
        ? {
            ...current,
            children: apply(current.children),
            family: { ...current.family, children: apply(current.family.children) },
          }
        : current,
    );
  };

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
      setVerifiedParentPin({ familyId: dashboard.family._id, pin });
      notify(t("toastParentUnlocked"));
    }
    return valid;
  };

  /** PIN gate inside parent settings (e.g. after signing in from the login page). */
  const handleUnlockParentSettings = async (pin: string) => {
    if (!dashboard) return false;
    const { valid } = await api.verifyPin(dashboard.family._id, pin);
    if (valid) setVerifiedParentPin({ familyId: dashboard.family._id, pin });
    return valid;
  };

  /** Child changes their own theme: applied immediately, reverted if the server refuses. */
  const handleChangeOwnTheme = async (theme: ChildTheme) => {
    if (!dashboard || !activeChildId) return;
    const child = dashboard.children.find((item) => item._id === activeChildId);
    if (!child) return;
    const previousTheme = child.theme;
    patchChildLocally(activeChildId, { theme });
    try {
      const updated = await api.updateChild(dashboard.family._id, activeChildId, {
        theme,
      });
      patchChildLocally(activeChildId, updated);
    } catch (err) {
      patchChildLocally(activeChildId, { theme: previousTheme });
      // Pick up a lock the parent may have set meanwhile.
      loadDashboard(dashboard.family._id).catch(() => undefined);
      throw err;
    }
  };

  /** Parent changes a child's theme, age mode or theme lock (PIN required). */
  const handleUpdateChildSettings = async (
    childIdToUpdate: string,
    patch: Pick<ChildProfileUpdate, "theme" | "ageMode" | "themeLocked">,
  ) => {
    if (!dashboard) return;
    if (!parentAuth) throw new Error(t("parentPinRequired"));
    const updated = await api.updateChild(
      dashboard.family._id,
      childIdToUpdate,
      patch,
      parentAuth,
    );
    patchChildLocally(childIdToUpdate, updated);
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
    childIds: string[];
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
    type: RewardType;
    targetChildIds: string[];
  }) => {
    if (!dashboard) return;
    await api.createReward(dashboard.family._id, payload);
    await loadDashboard(dashboard.family._id);
    notify(t("toastRewardAdded", { name: payload.title }));
  };

  const handleSuggestReward = async (payload: {
    title: string;
    description: string;
    icon: string;
  }) => {
    if (!dashboard || !activeChildId) return;
    await api.suggestReward(dashboard.family._id, {
      ...payload,
      childId: activeChildId,
    });
    await loadDashboard(dashboard.family._id);
    notify(t("toastRewardSuggestionSent"));
  };

  const handleApproveRewardSuggestion = async (
    rewardId: string,
    payload: {
      title: string;
      description: string;
      costPoints: number;
      icon: string;
      type: RewardType;
      targetChildIds: string[];
    },
  ) => {
    if (!dashboard) return;
    await api.approveRewardSuggestion(
      dashboard.family._id,
      rewardId,
      payload,
    );
    await loadDashboard(dashboard.family._id);
    notify(t("toastSuggestionApproved"));
  };

  const handleSuggestTask = async (payload: {
    title: string;
    description: string;
    categoryId: string;
  }) => {
    if (!dashboard) return;
    if (!activeChildId) throw new Error(t("selectChild"));
    await api.suggestTask(dashboard.family._id, {
      ...payload,
      childId: activeChildId,
    });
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
      childIds?: string[];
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
      if (!activeChildId) throw new Error(t("selectChild"));
      const result = await api.levelUp(
        dashboard.family._id,
        activeChildId,
        points,
      );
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
    if (!activeChildId) throw new Error(t("selectChild"));
    await api.awardPoints(dashboard.family._id, activeChildId, points);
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
      if (!activeChildId) throw new Error(t("selectChild"));
      await api.claimReward(dashboard.family._id, rewardId, activeChildId);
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

  const handleAddChild = async (payload: {
    name: string;
    avatar?: string;
    ageMode?: AgeMode;
    phone?: string;
  }) => {
    if (!dashboard) return;
    await api.addChild(dashboard.family._id, payload);
    await loadDashboard(dashboard.family._id);
  };

  const handleUpdateChild = async (
    childIdToUpdate: string,
    payload: { name: string },
  ) => {
    if (!dashboard) return;
    if (!parentAuth) throw new Error(t("parentPinRequired"));
    await api.updateChild(
      dashboard.family._id,
      childIdToUpdate,
      payload,
      parentAuth,
    );
    await loadDashboard(dashboard.family._id);
  };

  const handleRemoveChild = async (childIdToRemove: string) => {
    if (!dashboard) return;
    await api.removeChild(dashboard.family._id, childIdToRemove);
    await loadDashboard(dashboard.family._id);
  };

  return {
    familyId,
    parentId,
    role,
    activeTab,
    activeChildId,
    setActiveChildId,
    families,
    sessionRole: sessionMember?.role,
    dashboard,
    requiresParentPin,
    hasParentAuth: parentAuth !== null,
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
      showSuggestReward,
      setShowSuggestReward,
      approvingRewardSuggestion,
      setApprovingRewardSuggestion,
      approvingSuggestion,
      setApprovingSuggestion,
    },
    actions: {
      handleClosePinModal,
      handleVerifyPin,
      handleMoveTask,
      handleConfirmTask,
      handleCreateTask,
      handleCreateCategory,
      handleCreateReward,
      handleSuggestReward,
      handleApproveRewardSuggestion,
      handleSuggestTask,
      handleApproveSuggestion,
      handleSpendExperience,
      handleAwardPoints,
      handleDeleteTask,
      handleClaimReward,
      handleDecideRewardClaim,
      handleDeleteReward,
      handleLogout,
      handleAddChild,
      handleUpdateChild,
      handleRemoveChild,
      handleUnlockParentSettings,
      handleChangeOwnTheme,
      handleUpdateChildSettings,
    },
  };
}

export type BoardController = ReturnType<typeof useBoardController>;
