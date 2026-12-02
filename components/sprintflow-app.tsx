'use client';

import React, {useState, useEffect} from 'react';
import {
  Plus,
  Database,
  UserPlus,
  RotateCcw,
  Shield,
  User,
  Calendar,
} from 'lucide-react';
import {
  TeamMember,
  Sprint,
  Milestone,
  TaskCard,
  WorkLogEntry,
  DashboardPreferences,
  UserCapacityMetrics,
  MilestoneProgressMetrics,
  TaskStatus,
  UserRoleType,
  WorkspacePayload,
} from '@/lib/types';
import {
  INITIAL_USERS,
  INITIAL_SPRINTS,
  INITIAL_MILESTONES,
  INITIAL_TASKS,
  INITIAL_WORK_LOGS,
  INITIAL_DASHBOARD_PREFERENCES,
} from '@/lib/seed-data';
import {
  computeUserCapacity,
  computeMilestoneProgress,
} from '@/lib/capacity-engine';
import CustomDashboardView from './custom-dashboard-view';
import KanbanBoardView from './kanban-board-view';
import {
  MilestonesRoadmapView,
  TeamCapacityManagerView,
} from './milestones-and-team-views';
import {
  SprintEditorModal,
  LogWorkModal,
  TaskEditorModal,
  MilestoneEditorModal,
  UserCapacityModal,
  HostingerMySQLModal,
} from './workspace-modals';

type ActiveTab = 'dashboard' | 'board' | 'milestones' | 'team';

export default function SprintFlowApp() {
  const [users, setUsers] = useState<TeamMember[]>(INITIAL_USERS);
  const [sprints, setSprints] = useState<Sprint[]>(INITIAL_SPRINTS);
  const [milestones, setMilestones] = useState<Milestone[]>(INITIAL_MILESTONES);
  const [tasks, setTasks] = useState<TaskCard[]>(INITIAL_TASKS);
  const [workLogs, setWorkLogs] = useState<WorkLogEntry[]>(INITIAL_WORK_LOGS);
  const [dashboardPreferences, setDashboardPreferences] = useState<
    Record<string, DashboardPreferences>
  >(INITIAL_DASHBOARD_PREFERENCES);

  const [activeUserId, setActiveUserId] = useState<string>(INITIAL_USERS[0].id);
  const [activeSprintId, setActiveSprintId] = useState<string>(
    INITIAL_SPRINTS[0].id
  );
  const [activeTab, setActiveTab] = useState<ActiveTab>('dashboard');

  // Modals state
  const [sprintModalState, setSprintModalState] = useState<{
    open: boolean;
    sprint: Sprint | null;
  }>({open: false, sprint: null});

  const [taskModalState, setTaskModalState] = useState<{
    open: boolean;
    task: TaskCard | null;
    defaultMilestoneId?: string;
    defaultStatus?: TaskStatus;
  }>({open: false, task: null});

  const [logWorkTaskId, setLogWorkTaskId] = useState<string | null>(null);

  const [milestoneModalState, setMilestoneModalState] = useState<{
    open: boolean;
    milestone: Milestone | null;
  }>({open: false, milestone: null});

  const [userCapacityModalState, setUserCapacityModalState] = useState<{
    open: boolean;
    user: TeamMember | null;
  }>({open: false, user: null});

  const [isMySQLModalOpen, setIsMySQLModalOpen] = useState(false);

  const applyPayload = (data: WorkspacePayload) => {
    if (data.users?.length) setUsers(data.users);
    if (data.sprints?.length) setSprints(data.sprints);
    if (data.milestones?.length) setMilestones(data.milestones);
    if (data.tasks) setTasks(data.tasks);
    if (data.workLogs) setWorkLogs(data.workLogs);
    if (data.dashboardPreferences)
      setDashboardPreferences(data.dashboardPreferences);
  };

  useEffect(() => {
    let mounted = true;
    fetch('/api/workspace')
      .then((res) => (res.ok ? res.json() : null))
      .then((data: WorkspacePayload | null) => {
        if (mounted && data) {
          applyPayload(data);
        }
      })
      .catch(() => {
        // Fallback to initial seeded state if fetch fails
      });
    return () => {
      mounted = false;
    };
  }, []);

  const mutateWorkspace = async (action: string, payload: unknown) => {
    try {
      const res = await fetch('/api/workspace', {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({action, payload}),
      });
      if (res.ok) {
        const updated: WorkspacePayload = await res.json();
        applyPayload(updated);
      }
    } catch {
      // Optimistic local update already applied
    }
  };

  const activeUser =
    users.find((u) => u.id === activeUserId) || users[0] || INITIAL_USERS[0];
  const isAdmin = activeUser.accessRole === 'admin';

  // ROLE-BASED SPRINT VISIBILITY:
  // - Admin sees ALL sprints
  // - Normal user ('member') ONLY sees sprints where their user.id is in sprint.assignedUserIds
  const visibleSprints = isAdmin
    ? sprints
    : sprints.filter((s) => s.assignedUserIds.includes(activeUser.id));

  const activeSprint =
    visibleSprints.find((s) => s.id === activeSprintId) ||
    visibleSprints[0] ||
    null;

  // Filter tasks to the currently active Sprint (and for Normal User, only sprints they are assigned to)
  const sprintTasks = activeSprint
    ? tasks.filter((t) => t.sprintId === activeSprint.id)
    : [];

  // Compute user capacities for the active Sprint! (Each sprint resets capacity to the user's allocated hours in that sprint)
  const userCapacitiesMap: Record<string, UserCapacityMetrics> = {};
  const allUserCapacities: UserCapacityMetrics[] = users.map((u) => {
    const cap = computeUserCapacity(u, tasks, activeSprint);
    userCapacitiesMap[u.id] = cap;
    return cap;
  });

  const activeUserCapacity =
    userCapacitiesMap[activeUser.id] ||
    computeUserCapacity(activeUser, tasks, activeSprint);

  // Compute milestone progress metrics
  const milestoneMetrics: MilestoneProgressMetrics[] = milestones.map((m) =>
    computeMilestoneProgress(m, sprintTasks)
  );

  const activePreferences: DashboardPreferences = dashboardPreferences[
    activeUser.id
  ] || {
    userId: activeUser.id,
    showCapacityGauge: true,
    showMilestoneProgress: true,
    showPersonalTasks: true,
    showTeamOverview: isAdmin,
    widgetOrder: [
      'capacity_gauge',
      'personal_tasks',
      'milestone_progress',
      'team_overview',
    ],
    milestoneFilter: 'all',
  };

  // Next issue number generator (e.g., SEO-104)
  const maxIssueNum = tasks.reduce((max, t) => {
    const num = parseInt(t.issueKey.replace(/\D/g, ''), 10);
    return !isNaN(num) && num > max ? num : max;
  }, 100);
  const nextIssueNumber = maxIssueNum + 1;

  // Handlers
  const handleSaveSprint = (sprint: Sprint) => {
    setSprints((prev) => {
      const idx = prev.findIndex((s) => s.id === sprint.id);
      if (idx >= 0) {
        const copy = [...prev];
        copy[idx] = sprint;
        return copy;
      }
      return [...prev, sprint];
    });
    setActiveSprintId(sprint.id);
    setSprintModalState({open: false, sprint: null});
    mutateWorkspace('UPSERT_SPRINT', sprint);
  };

  const handleDeleteSprint = (sprintId: string) => {
    if (sprints.length <= 1) return;
    const remaining = sprints.filter((s) => s.id !== sprintId);
    setSprints(remaining);
    setActiveSprintId(remaining[0].id);
    setSprintModalState({open: false, sprint: null});
    mutateWorkspace('DELETE_SPRINT', {sprintId});
  };

  const handleSaveTask = (task: TaskCard) => {
    setTasks((prev) => {
      const idx = prev.findIndex((t) => t.id === task.id);
      if (idx >= 0) {
        const copy = [...prev];
        copy[idx] = task;
        return copy;
      }
      return [...prev, task];
    });
    setTaskModalState({open: false, task: null});
    mutateWorkspace('UPSERT_TASK', task);
  };

  const handleDeleteTask = (taskId: string) => {
    setTasks((prev) => prev.filter((t) => t.id !== taskId));
    setWorkLogs((prev) => prev.filter((w) => w.taskId !== taskId));
    setTaskModalState({open: false, task: null});
    mutateWorkspace('DELETE_TASK', {taskId});
  };

  const handleAddWorkLog = (entry: WorkLogEntry, newStatus?: TaskStatus) => {
    setWorkLogs((prev) => [entry, ...prev]);
    setTasks((prev) =>
      prev.map((t) => {
        if (t.id !== entry.taskId) return t;
        return {
          ...t,
          loggedHours:
            Math.round((Number(t.loggedHours) + Number(entry.hoursSpent)) * 10) /
            10,
          status: newStatus || t.status,
        };
      })
    );
    mutateWorkspace('ADD_WORK_LOG', {entry, newStatus});
  };

  const handleDeleteWorkLog = (workLogId: string) => {
    const target = workLogs.find((w) => w.id === workLogId);
    if (!target) return;
    setWorkLogs((prev) => prev.filter((w) => w.id !== workLogId));
    setTasks((prev) =>
      prev.map((t) => {
        if (t.id !== target.taskId) return t;
        return {
          ...t,
          loggedHours: Math.max(
            0,
            Math.round(
              (Number(t.loggedHours) - Number(target.hoursSpent)) * 10
            ) / 10
          ),
        };
      })
    );
    mutateWorkspace('DELETE_WORK_LOG', {workLogId});
  };

  const handleQuickStatusChange = (task: TaskCard, newStatus: TaskStatus) => {
    const updated: TaskCard = {
      ...task,
      status: newStatus,
      loggedHours:
        newStatus === 'done' && task.loggedHours < task.estimatedHours
          ? task.estimatedHours
          : task.loggedHours,
    };
    handleSaveTask(updated);
  };

  const handleSaveMilestone = (milestone: Milestone) => {
    setMilestones((prev) => {
      const idx = prev.findIndex((m) => m.id === milestone.id);
      if (idx >= 0) {
        const copy = [...prev];
        copy[idx] = milestone;
        return copy;
      }
      return [...prev, milestone];
    });
    setMilestoneModalState({open: false, milestone: null});
    mutateWorkspace('UPSERT_MILESTONE', milestone);
  };

  const handleSaveUserCapacity = (
    userId: string,
    weeklyCapacityHours: number,
    name: string,
    role: string,
    accessRole: UserRoleType
  ) => {
    setUsers((prev) =>
      prev.map((u) =>
        u.id === userId
          ? {...u, weeklyCapacityHours, name, role, accessRole}
          : u
      )
    );
    setUserCapacityModalState({open: false, user: null});
    mutateWorkspace('UPDATE_USER_CAPACITY', {
      userId,
      weeklyCapacityHours,
      name,
      role,
      accessRole,
    });
  };

  const handleCreateTeamMember = (member: TeamMember) => {
    setUsers((prev) => [...prev, member]);
    // Also auto-assign to active sprint if created by admin
    if (activeSprint) {
      const updatedSprint: Sprint = {
        ...activeSprint,
        assignedUserIds: [...activeSprint.assignedUserIds, member.id],
        userAllocations: [
          ...activeSprint.userAllocations,
          {
            userId: member.id,
            allocatedCapacityHours: member.weeklyCapacityHours,
          },
        ],
      };
      handleSaveSprint(updatedSprint);
    }
    setActiveUserId(member.id);
    setUserCapacityModalState({open: false, user: null});
    mutateWorkspace('CREATE_USER', member);
  };

  const handleUpdateDashboardPreferences = (prefs: DashboardPreferences) => {
    setDashboardPreferences((prev) => ({
      ...prev,
      [prefs.userId]: prefs,
    }));
    mutateWorkspace('SAVE_DASHBOARD_PREFS', prefs);
  };

  const handleResetSEOExample = () => {
    setUsers(INITIAL_USERS);
    setSprints(INITIAL_SPRINTS);
    setMilestones(INITIAL_MILESTONES);
    setTasks(INITIAL_TASKS);
    setWorkLogs(INITIAL_WORK_LOGS);
    setDashboardPreferences(INITIAL_DASHBOARD_PREFERENCES);
    setActiveUserId(INITIAL_USERS[0].id);
    setActiveSprintId(INITIAL_SPRINTS[0].id);
    mutateWorkspace('RESET_SEO_EXAMPLE', {});
  };

  const activeLogWorkTask = logWorkTaskId
    ? tasks.find((t) => t.id === logWorkTaskId) || null
    : null;

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
      {/* Strict 3-Zone Top Bar Contract */}
      <header className="flex items-center justify-between gap-8 px-6 py-3.5 bg-white border-b border-slate-200 sticky top-0 z-30">
        {/* Zone 1: Single text element wordmark */}
        <a
          href="#top"
          onClick={(e) => {
            e.preventDefault();
            setActiveTab('dashboard');
          }}
          className="text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0"
        >
          SprintFlow
        </a>

        {/* Zone 2: Concise single-line text navigation links */}
        <nav className="flex items-center gap-6 text-sm font-medium text-slate-600 overflow-x-auto">
          <a
            href="#dashboard"
            onClick={(e) => {
              e.preventDefault();
              setActiveTab('dashboard');
            }}
            className={`py-1 transition-colors whitespace-nowrap shrink-0 ${
              activeTab === 'dashboard'
                ? 'text-indigo-600 underline underline-offset-8 decoration-2'
                : 'hover:text-slate-900'
            }`}
          >
            Custom Dashboard
          </a>
          <a
            href="#board"
            onClick={(e) => {
              e.preventDefault();
              setActiveTab('board');
            }}
            className={`py-1 transition-colors whitespace-nowrap shrink-0 ${
              activeTab === 'board'
                ? 'text-indigo-600 underline underline-offset-8 decoration-2'
                : 'hover:text-slate-900'
            }`}
          >
            Sprint Task Board
          </a>
          <a
            href="#milestones"
            onClick={(e) => {
              e.preventDefault();
              setActiveTab('milestones');
            }}
            className={`py-1 transition-colors whitespace-nowrap shrink-0 ${
              activeTab === 'milestones'
                ? 'text-indigo-600 underline underline-offset-8 decoration-2'
                : 'hover:text-slate-900'
            }`}
          >
            Milestones
          </a>
          {isAdmin && (
            <a
              href="#team"
              onClick={(e) => {
                e.preventDefault();
                setActiveTab('team');
              }}
              className={`py-1 transition-colors whitespace-nowrap shrink-0 ${
                activeTab === 'team'
                  ? 'text-indigo-600 underline underline-offset-8 decoration-2'
                  : 'hover:text-slate-900'
              }`}
            >
              Admin Capacity & Users
            </a>
          )}
        </nav>

        {/* Zone 3: 1 primary action */}
        <div className="flex items-center gap-3 shrink-0">
          <button
            onClick={() => setTaskModalState({open: true, task: null})}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-indigo-600 rounded-lg hover:bg-indigo-700 transition-colors whitespace-nowrap shrink-0"
          >
            <Plus className="w-3.5 h-3.5" />
            New Sprint Task
          </button>
        </div>
      </header>

      {/* Main 1440px Workspace Layout: Left Sidebar (280px) + Main Content Viewport */}
      <div className="flex-1 flex flex-col lg:flex-row">
        {/* Left Workspace Sidebar */}
        <aside className="w-full lg:w-[285px] shrink-0 bg-white border-b lg:border-b-0 lg:border-r border-slate-200 p-5 flex flex-col justify-between gap-6">
          <div className="space-y-6">
            {/* 1. User Role Switcher (Admin vs Normal User) */}
            <div>
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-semibold text-slate-700">
                  Switch User (Admin / Normal User)
                </span>
                {isAdmin && (
                  <button
                    onClick={() =>
                      setUserCapacityModalState({open: true, user: null})
                    }
                    className="inline-flex items-center gap-1 text-xs font-medium text-indigo-600 hover:underline"
                  >
                    <UserPlus className="w-3 h-3" />
                    Add User
                  </button>
                )}
              </div>

              <div className="space-y-1.5">
                {allUserCapacities.map((uc) => {
                  const isSelected = uc.user.id === activeUser.id;
                  const userIsAdmin = uc.user.accessRole === 'admin';
                  return (
                    <button
                      key={uc.user.id}
                      onClick={() => {
                        setActiveUserId(uc.user.id);
                        if (uc.user.accessRole !== 'admin' && activeTab === 'team') {
                          setActiveTab('dashboard');
                        }
                      }}
                      className={`w-full text-left p-2.5 rounded-md border transition-colors flex items-center justify-between gap-2 ${
                        isSelected
                          ? 'bg-indigo-50/70 border-indigo-600'
                          : 'bg-white border-slate-200 hover:bg-slate-50'
                      }`}
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <div
                          className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold shrink-0 ${uc.user.avatarColor}`}
                        >
                          {uc.user.avatarInitials}
                        </div>
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5">
                            <span className="text-xs font-semibold text-slate-900 truncate">
                              {uc.user.name}
                            </span>
                          </div>
                          <div className="flex items-center gap-1 text-[11px] text-slate-500">
                            {userIsAdmin ? (
                              <span className="inline-flex items-center gap-0.5 text-indigo-600 font-semibold">
                                <Shield className="w-3 h-3" /> Admin
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-0.5 text-emerald-700 font-medium">
                                <User className="w-3 h-3" /> Normal User
                              </span>
                            )}
                            <span aria-hidden="true">·</span>
                            <span className="font-mono tabular-nums">
                              {uc.weeklyCapacityHours}h/spr
                            </span>
                          </div>
                        </div>
                      </div>

                      <div
                        className={`text-xs font-mono tabular-nums font-bold shrink-0 ${
                          uc.isOverloaded
                            ? 'text-red-600'
                            : uc.remainingCapacityHours <= 6
                              ? 'text-amber-600'
                              : 'text-emerald-600'
                        }`}
                      >
                        {uc.remainingCapacityHours >= 0
                          ? `${uc.remainingCapacityHours.toFixed(1)}h free`
                          : `${Math.abs(uc.remainingCapacityHours).toFixed(1)}h over`}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* 2. Named Sprints List (Role-Filtered: Normal user sees ONLY assigned sprints!) */}
            <div className="pt-4 border-t border-slate-200">
              <div className="flex items-center justify-between mb-2">
                <div>
                  <span className="text-xs font-semibold text-slate-700 block">
                    {isAdmin
                      ? 'All Workspace Sprints (Admin)'
                      : 'My Assigned Sprints'}
                  </span>
                  <span className="text-[11px] text-slate-500">
                    {isAdmin
                      ? 'Create sprints, set hours & assign users'
                      : 'Showing only sprints assigned to you'}
                  </span>
                </div>
                {isAdmin && (
                  <button
                    onClick={() =>
                      setSprintModalState({open: true, sprint: null})
                    }
                    className="text-xs font-semibold text-indigo-600 hover:underline whitespace-nowrap"
                  >
                    + New Sprint
                  </button>
                )}
              </div>

              <div className="space-y-1.5">
                {visibleSprints.map((s) => {
                  const isCurrentSprint = activeSprint?.id === s.id;
                  return (
                    <div
                      key={s.id}
                      className={`p-2.5 rounded-md border transition-colors ${
                        isCurrentSprint
                          ? 'bg-indigo-50/60 border-indigo-600'
                          : 'bg-white border-slate-200 hover:bg-slate-50'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <button
                          onClick={() => setActiveSprintId(s.id)}
                          className="text-left flex-1 min-w-0"
                        >
                          <div className="text-xs font-semibold text-slate-900 truncate">
                            {s.name}
                          </div>
                          <div className="flex items-center gap-1.5 text-[11px] text-slate-500 font-mono tabular-nums mt-0.5">
                            <Calendar className="w-3 h-3 text-slate-400 shrink-0" />
                            <span>
                              {s.startDate.slice(5)} → {s.endDate.slice(5)}
                            </span>
                            <span aria-hidden="true">·</span>
                            <span>{s.assignedUserIds.length} usr</span>
                          </div>
                        </button>

                        {isAdmin && (
                          <button
                            onClick={() =>
                              setSprintModalState({open: true, sprint: s})
                            }
                            className="text-[11px] font-medium text-indigo-600 hover:underline shrink-0"
                          >
                            Edit
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* 3. Active User Personal Capacity Mini-Ledger for Active Sprint */}
            {activeSprint && (
              <div className="pt-4 border-t border-slate-200">
                <div className="flex items-center justify-between mb-1.5">
                  <span className="text-xs font-semibold text-slate-700">
                    {activeUser.name.split(' ')[0]}&apos;s Sprint Time Ledger
                  </span>
                  {isAdmin && (
                    <button
                      onClick={() =>
                        setSprintModalState({open: true, sprint: activeSprint})
                      }
                      className="text-xs text-indigo-600 hover:underline font-mono tabular-nums"
                    >
                      Edit {activeUserCapacity.weeklyCapacityHours}h
                    </button>
                  )}
                </div>

                <div className="space-y-1.5 text-xs font-mono tabular-nums">
                  <div className="flex justify-between text-slate-600">
                    <span className="font-sans">Sprint Time Budget:</span>
                    <span className="font-semibold text-slate-900">
                      {activeUserCapacity.weeklyCapacityHours.toFixed(1)}h
                    </span>
                  </div>
                  <div className="flex justify-between text-slate-600">
                    <span className="font-sans">Assigned Card Time:</span>
                    <span className="font-semibold text-slate-900">
                      {activeUserCapacity.totalAllocatedHours.toFixed(1)}h
                    </span>
                  </div>
                  <div className="flex justify-between text-slate-600">
                    <span className="font-sans">Time Spent (Logged):</span>
                    <span className="font-bold text-indigo-600">
                      {activeUserCapacity.totalLoggedHours.toFixed(1)}h
                    </span>
                  </div>
                  <div className="flex justify-between text-slate-600">
                    <span className="font-sans">Remaining Sprint Capacity:</span>
                    <span
                      className={`font-bold ${
                        activeUserCapacity.isOverloaded
                          ? 'text-red-600'
                          : 'text-emerald-600'
                      }`}
                    >
                      {activeUserCapacity.remainingCapacityHours >= 0
                        ? `${activeUserCapacity.remainingCapacityHours.toFixed(1)}h`
                        : `-${Math.abs(activeUserCapacity.remainingCapacityHours).toFixed(1)}h`}
                    </span>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Bottom Controls: Reset to Clean SEO Example + Hostinger MySQL Setup */}
          <div className="pt-4 border-t border-slate-200 space-y-2">
            <button
              onClick={handleResetSEOExample}
              className="w-full py-2 px-3 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-md text-xs font-medium flex items-center justify-center gap-1.5 transition-colors"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reset to Clean SEO Example</span>
            </button>
            <button
              onClick={() => setIsMySQLModalOpen(true)}
              className="w-full py-2.5 px-3 bg-slate-900 hover:bg-slate-800 text-white rounded-md text-xs font-medium flex items-center justify-center gap-2 transition-colors"
            >
              <Database className="w-3.5 h-3.5 text-indigo-400" />
              <span>Hostinger MySQL & .env Setup</span>
            </button>
          </div>
        </aside>

        {/* Main Content Viewport */}
        <main className="flex-1 p-6 lg:p-8 max-w-[1320px] w-full mx-auto">
          {activeTab === 'dashboard' && (
            <CustomDashboardView
              activeUser={activeUser}
              activeSprint={activeSprint}
              visibleSprints={visibleSprints}
              activeUserCapacity={activeUserCapacity}
              allUserCapacities={allUserCapacities}
              milestoneMetrics={milestoneMetrics}
              tasks={sprintTasks}
              workLogs={workLogs}
              milestones={milestones}
              preferences={activePreferences}
              onSelectSprint={(sprintId) => setActiveSprintId(sprintId)}
              onOpenNewSprint={() =>
                setSprintModalState({open: true, sprint: null})
              }
              onEditSprint={(sprint) =>
                setSprintModalState({open: true, sprint})
              }
              onUpdatePreferences={handleUpdateDashboardPreferences}
              onEditTask={(task) => setTaskModalState({open: true, task})}
              onOpenLogWork={(task) => setLogWorkTaskId(task.id)}
              onQuickStatusChange={handleQuickStatusChange}
              onOpenNewTask={(defaultMilestoneId) =>
                setTaskModalState({
                  open: true,
                  task: null,
                  defaultMilestoneId,
                })
              }
              onOpenNewMilestone={() =>
                setMilestoneModalState({open: true, milestone: null})
              }
              onEditUserCapacity={(user) =>
                setUserCapacityModalState({open: true, user})
              }
              onSelectUser={(userId) => setActiveUserId(userId)}
            />
          )}

          {activeTab === 'board' && (
            <KanbanBoardView
              tasks={
                isAdmin
                  ? sprintTasks
                  : sprintTasks.filter((t) => t.assigneeId === activeUser.id)
              }
              workLogs={workLogs}
              users={users}
              milestones={milestones}
              activeUser={activeUser}
              userCapacities={userCapacitiesMap}
              onEditTask={(task) => setTaskModalState({open: true, task})}
              onOpenLogWork={(task) => setLogWorkTaskId(task.id)}
              onOpenNewTask={(defaultMilestoneId, defaultStatus) =>
                setTaskModalState({
                  open: true,
                  task: null,
                  defaultMilestoneId,
                  defaultStatus,
                })
              }
              onStatusChange={handleQuickStatusChange}
            />
          )}

          {activeTab === 'milestones' && (
            <MilestonesRoadmapView
              milestoneMetrics={milestoneMetrics}
              tasks={sprintTasks}
              users={users}
              onOpenNewMilestone={() =>
                setMilestoneModalState({open: true, milestone: null})
              }
              onEditMilestone={(milestone) =>
                setMilestoneModalState({open: true, milestone})
              }
              onOpenNewTask={(defaultMilestoneId) =>
                setTaskModalState({
                  open: true,
                  task: null,
                  defaultMilestoneId,
                })
              }
              onEditTask={(task) => setTaskModalState({open: true, task})}
            />
          )}

          {activeTab === 'team' && isAdmin && (
            <TeamCapacityManagerView
              allUserCapacities={allUserCapacities}
              tasks={sprintTasks}
              onEditUserCapacity={(user) =>
                setUserCapacityModalState({open: true, user})
              }
              onAddNewMember={() =>
                setUserCapacityModalState({open: true, user: null})
              }
              onSelectUserDashboard={(userId) => {
                setActiveUserId(userId);
                setActiveTab('dashboard');
              }}
              onEditTask={(task) => setTaskModalState({open: true, task})}
            />
          )}
        </main>
      </div>

      {/* Sprint Create / Edit & User Assignment Modal (Admin) */}
      {sprintModalState.open && (
        <SprintEditorModal
          sprint={sprintModalState.sprint}
          users={users}
          onClose={() => setSprintModalState({open: false, sprint: null})}
          onSave={handleSaveSprint}
          onDelete={handleDeleteSprint}
        />
      )}

      {/* Dedicated Log Work & Time Spent Modal */}
      {activeLogWorkTask && (
        <LogWorkModal
          task={activeLogWorkTask}
          activeUser={activeUser}
          users={users}
          workLogs={workLogs}
          onClose={() => setLogWorkTaskId(null)}
          onAddWorkLog={handleAddWorkLog}
          onDeleteWorkLog={handleDeleteWorkLog}
        />
      )}

      {/* Task Editor Modal */}
      {taskModalState.open && (
        <TaskEditorModal
          task={taskModalState.task}
          defaultMilestoneId={taskModalState.defaultMilestoneId}
          defaultStatus={taskModalState.defaultStatus}
          defaultAssigneeId={activeUser.id}
          activeSprintId={activeSprint?.id || sprints[0]?.id || 'spr-seo-1'}
          sprints={visibleSprints}
          users={users}
          milestones={milestones}
          userCapacities={userCapacitiesMap}
          nextIssueNumber={nextIssueNumber}
          onClose={() => setTaskModalState({open: false, task: null})}
          onSave={handleSaveTask}
          onDelete={handleDeleteTask}
          onOpenLogWork={(task) => setLogWorkTaskId(task.id)}
        />
      )}

      {/* Milestone Editor Modal */}
      {milestoneModalState.open && (
        <MilestoneEditorModal
          milestone={milestoneModalState.milestone}
          onClose={() =>
            setMilestoneModalState({open: false, milestone: null})
          }
          onSave={handleSaveMilestone}
        />
      )}

      {/* User Role & Capacity Editor Modal */}
      {userCapacityModalState.open && (
        <UserCapacityModal
          user={userCapacityModalState.user}
          onClose={() => setUserCapacityModalState({open: false, user: null})}
          onSaveCapacity={handleSaveUserCapacity}
          onCreateMember={handleCreateTeamMember}
        />
      )}

      {/* Hostinger MySQL & .env Modal */}
      {isMySQLModalOpen && (
        <HostingerMySQLModal
          users={users}
          sprints={sprints}
          milestones={milestones}
          tasks={tasks}
          workLogs={workLogs}
          onClose={() => setIsMySQLModalOpen(false)}
        />
      )}
    </div>
  );
}
