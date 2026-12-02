'use client';

import React, {useState} from 'react';
import {
  SlidersHorizontal,
  ArrowUp,
  ArrowDown,
  Clock,
  CheckCircle2,
  AlertTriangle,
  Calendar,
  Plus,
  ChevronRight,
  Eye,
  EyeOff,
  History,
  Shield,
  Lock,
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
  WidgetId,
  TaskStatus,
} from '@/lib/types';

interface CustomDashboardViewProps {
  activeUser: TeamMember;
  activeSprint: Sprint | null;
  visibleSprints: Sprint[];
  activeUserCapacity: UserCapacityMetrics;
  allUserCapacities: UserCapacityMetrics[];
  milestoneMetrics: MilestoneProgressMetrics[];
  tasks: TaskCard[];
  workLogs: WorkLogEntry[];
  milestones: Milestone[];
  preferences: DashboardPreferences;
  onSelectSprint: (sprintId: string) => void;
  onOpenNewSprint: () => void;
  onEditSprint: (sprint: Sprint) => void;
  onUpdatePreferences: (prefs: DashboardPreferences) => void;
  onEditTask: (task: TaskCard) => void;
  onOpenLogWork: (task: TaskCard) => void;
  onQuickStatusChange: (task: TaskCard, newStatus: TaskStatus) => void;
  onOpenNewTask: (defaultMilestoneId?: string) => void;
  onOpenNewMilestone: () => void;
  onEditUserCapacity: (user: TeamMember) => void;
  onSelectUser: (userId: string) => void;
}

const STATUS_LABELS: Record<TaskStatus, string> = {
  todo: 'To Do',
  in_progress: 'In Progress',
  in_review: 'In Review',
  done: 'Done',
};

const WIDGET_LABELS: Record<WidgetId, string> = {
  capacity_gauge: 'Sprint Time Capacity & Time Spent Breakdown',
  personal_tasks: 'My Assigned Sprint Tasks & Log Work Ledger',
  milestone_progress: 'Project Milestones & Target Date Progress',
  team_overview: 'Sprint Team Capacity Balance (Admin View)',
};

export default function CustomDashboardView({
  activeUser,
  activeSprint,
  visibleSprints,
  activeUserCapacity,
  allUserCapacities,
  milestoneMetrics,
  tasks,
  workLogs,
  milestones,
  preferences,
  onSelectSprint,
  onOpenNewSprint,
  onEditSprint,
  onUpdatePreferences,
  onEditTask,
  onOpenLogWork,
  onQuickStatusChange,
  onOpenNewTask,
  onOpenNewMilestone,
  onEditUserCapacity,
  onSelectUser,
}: CustomDashboardViewProps) {
  const [isCustomizing, setIsCustomizing] = useState(false);
  const isAdmin = activeUser.accessRole === 'admin';

  const toggleWidget = (widgetId: WidgetId) => {
    const next = {...preferences};
    if (widgetId === 'capacity_gauge')
      next.showCapacityGauge = !next.showCapacityGauge;
    if (widgetId === 'milestone_progress')
      next.showMilestoneProgress = !next.showMilestoneProgress;
    if (widgetId === 'personal_tasks')
      next.showPersonalTasks = !next.showPersonalTasks;
    if (widgetId === 'team_overview')
      next.showTeamOverview = !next.showTeamOverview;
    onUpdatePreferences(next);
  };

  const moveWidget = (widgetId: WidgetId, direction: 'up' | 'down') => {
    const order = [...preferences.widgetOrder];
    const index = order.indexOf(widgetId);
    if (index === -1) return;
    const targetIndex = direction === 'up' ? index - 1 : index + 1;
    if (targetIndex < 0 || targetIndex >= order.length) return;
    const temp = order[index];
    order[index] = order[targetIndex];
    order[targetIndex] = temp;
    onUpdatePreferences({
      ...preferences,
      widgetOrder: order,
    });
  };

  const isWidgetVisible = (widgetId: WidgetId) => {
    if (widgetId === 'team_overview' && !isAdmin) return false;
    if (widgetId === 'capacity_gauge') return preferences.showCapacityGauge;
    if (widgetId === 'milestone_progress')
      return preferences.showMilestoneProgress;
    if (widgetId === 'personal_tasks') return preferences.showPersonalTasks;
    if (widgetId === 'team_overview') return preferences.showTeamOverview;
    return true;
  };

  const myTasks = tasks.filter((t) => {
    const matchesUser = t.assigneeId === activeUser.id;
    const matchesSprint = !activeSprint || t.sprintId === activeSprint.id;
    const matchesMilestone =
      preferences.milestoneFilter === 'all' ||
      t.milestoneId === preferences.milestoneFilter;
    return matchesUser && matchesSprint && matchesMilestone;
  });

  const myTaskIds = new Set(myTasks.map((t) => t.id));
  const myWorkLogs = workLogs.filter(
    (w) => w.userId === activeUser.id && myTaskIds.has(w.taskId)
  );

  const filteredMilestones = milestoneMetrics.filter(
    (m) =>
      preferences.milestoneFilter === 'all' ||
      m.milestone.id === preferences.milestoneFilter
  );

  // Calculate segment widths for the capacity bar relative to max(weeklyCapacity, totalAllocated)
  const capBase = Math.max(
    activeUserCapacity.weeklyCapacityHours,
    activeUserCapacity.totalAllocatedHours,
    1
  );
  const donePct = Math.round(
    (activeUserCapacity.hoursByStatus.done / capBase) * 100
  );
  const reviewPct = Math.round(
    (activeUserCapacity.hoursByStatus.in_review / capBase) * 100
  );
  const progressPct = Math.round(
    (activeUserCapacity.hoursByStatus.in_progress / capBase) * 100
  );
  const todoPct = Math.round(
    (activeUserCapacity.hoursByStatus.todo / capBase) * 100
  );

  if (!activeSprint) {
    return (
      <div className="bg-white border border-slate-200 rounded-lg p-10 text-center">
        <Lock className="w-8 h-8 text-slate-400 mx-auto mb-3" />
        <h2 className="text-lg font-bold text-slate-900">
          No Sprints Assigned to {activeUser.name}
        </h2>
        <p className="text-sm text-slate-600 mt-1 max-w-md mx-auto">
          As a Normal User, you only see Sprints that an Admin has assigned you
          to. Switch to an Admin account in the left sidebar to assign{' '}
          {activeUser.name} to a Sprint.
        </p>
      </div>
    );
  }

  const renderCapacityGaugeWidget = () => (
    <section
      key="capacity_gauge"
      className="bg-white border border-slate-200 rounded-lg p-6"
    >
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-5 border-b border-slate-200">
        <div>
          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
            <span className="font-semibold text-indigo-600">
              {activeSprint.name}
            </span>
            <span aria-hidden="true">·</span>
            <span className="font-mono tabular-nums">
              {activeSprint.startDate} to {activeSprint.endDate}
            </span>
            <span aria-hidden="true">·</span>
            <span>
              {isAdmin ? 'Admin Access (All Sprints)' : 'Normal User (Assigned Sprints Only)'}
            </span>
          </div>
          <h2 className="text-xl font-bold text-slate-900 mt-1">
            {activeUser.name} — Sprint Capacity ({activeUserCapacity.weeklyCapacityHours}h) & Time Spent
          </h2>
          {activeSprint.goal && (
            <p className="text-xs text-slate-600 mt-0.5">
              Sprint Goal: {activeSprint.goal}
            </p>
          )}
        </div>

        <div className="flex items-center gap-2.5">
          {isAdmin && (
            <button
              onClick={() => onEditSprint(activeSprint)}
              className="px-3.5 py-2 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-md transition-colors whitespace-nowrap shrink-0"
            >
              Edit Sprint & User Hours
            </button>
          )}
          <button
            onClick={() => onOpenNewTask()}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-white bg-indigo-600 hover:bg-indigo-700 rounded-md transition-colors whitespace-nowrap shrink-0"
          >
            <Plus className="w-3.5 h-3.5" />
            New Task in Sprint
          </button>
        </div>
      </div>

      {/* 4-Column Key Metric Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 py-5 border-b border-slate-200">
        <div>
          <p className="text-xs text-slate-500">Sprint Time Budget</p>
          <p className="text-2xl font-bold font-mono tabular-nums text-slate-900 mt-1">
            {activeUserCapacity.weeklyCapacityHours.toFixed(1)}h
          </p>
          <p className="text-xs text-slate-500 mt-1">
            Allocated for {activeSprint.name}
          </p>
        </div>

        <div>
          <p className="text-xs text-slate-500">Sprint Task Estimations</p>
          <p className="text-2xl font-bold font-mono tabular-nums text-slate-900 mt-1">
            {activeUserCapacity.totalAllocatedHours.toFixed(1)}h
          </p>
          <p className="text-xs text-slate-500 mt-1">
            Across {activeUserCapacity.taskCountsByStatus.total} cards in this
            sprint ({activeUserCapacity.utilizationPercentage}% of budget)
          </p>
        </div>

        <div>
          <p className="text-xs text-slate-500">
            Remaining Sprint Capacity Free
          </p>
          <div className="flex items-baseline gap-2 mt-1">
            <p
              className={`text-2xl font-bold font-mono tabular-nums ${
                activeUserCapacity.isOverloaded
                  ? 'text-red-600'
                  : activeUserCapacity.remainingCapacityHours <= 6
                    ? 'text-amber-600'
                    : 'text-emerald-600'
              }`}
            >
              {activeUserCapacity.remainingCapacityHours >= 0
                ? `${activeUserCapacity.remainingCapacityHours.toFixed(1)}h free`
                : `${Math.abs(activeUserCapacity.remainingCapacityHours).toFixed(1)}h over`}
            </p>
          </div>
          <p className="text-xs text-slate-500 mt-1">
            {activeUserCapacity.weeklyCapacityHours.toFixed(0)}h sprint budget
            minus {activeUserCapacity.totalAllocatedHours.toFixed(1)}h estimated
          </p>
        </div>

        <div>
          <p className="text-xs text-slate-500">Actual Time Spent (Logged)</p>
          <p className="text-2xl font-bold font-mono tabular-nums text-indigo-600 mt-1">
            {activeUserCapacity.totalLoggedHours.toFixed(1)}h{' '}
            <span className="text-sm font-normal text-slate-500">
              / {activeUserCapacity.totalAllocatedHours.toFixed(1)}h est
            </span>
          </p>
          <p className="text-xs text-slate-500 mt-1">
            {activeUserCapacity.remainingWorkToSpendHours.toFixed(1)}h remaining
            to spend on sprint tasks
          </p>
        </div>
      </div>

      {/* Status-Segmented Sprint Workload Breakdown Bar */}
      <div className="pt-5">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-2.5">
          <span className="text-xs font-medium text-slate-700">
            Sprint Capacity Allocation by Task Status (vs{' '}
            {activeUserCapacity.weeklyCapacityHours}h Sprint Capacity)
          </span>
          <div className="flex items-center gap-3 text-xs text-slate-600 font-mono tabular-nums">
            <span>
              Done: {activeUserCapacity.hoursByStatus.done.toFixed(1)}h
            </span>
            <span aria-hidden="true">·</span>
            <span>
              In Review: {activeUserCapacity.hoursByStatus.in_review.toFixed(1)}h
            </span>
            <span aria-hidden="true">·</span>
            <span>
              In Progress:{' '}
              {activeUserCapacity.hoursByStatus.in_progress.toFixed(1)}h
            </span>
            <span aria-hidden="true">·</span>
            <span>
              To Do: {activeUserCapacity.hoursByStatus.todo.toFixed(1)}h
            </span>
          </div>
        </div>

        <div className="w-full h-3.5 bg-slate-100 rounded-md overflow-hidden flex border border-slate-200">
          {donePct > 0 && (
            <div
              style={{width: `${donePct}%`}}
              className="bg-emerald-600 h-full transition-all duration-200"
              title={`Done: ${activeUserCapacity.hoursByStatus.done}h`}
            />
          )}
          {reviewPct > 0 && (
            <div
              style={{width: `${reviewPct}%`}}
              className="bg-indigo-600 h-full transition-all duration-200"
              title={`In Review: ${activeUserCapacity.hoursByStatus.in_review}h`}
            />
          )}
          {progressPct > 0 && (
            <div
              style={{width: `${progressPct}%`}}
              className="bg-amber-500 h-full transition-all duration-200"
              title={`In Progress: ${activeUserCapacity.hoursByStatus.in_progress}h`}
            />
          )}
          {todoPct > 0 && (
            <div
              style={{width: `${todoPct}%`}}
              className="bg-slate-400 h-full transition-all duration-200"
              title={`To Do: ${activeUserCapacity.hoursByStatus.todo}h`}
            />
          )}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-4 mt-3 text-xs text-slate-500">
          <div className="flex flex-wrap items-center gap-4">
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-xs bg-emerald-600 inline-block" />
              Completed ({activeUserCapacity.taskCountsByStatus.done} cards)
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-xs bg-indigo-600 inline-block" />
              In Review ({activeUserCapacity.taskCountsByStatus.in_review} cards)
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-xs bg-amber-500 inline-block" />
              In Progress ({activeUserCapacity.taskCountsByStatus.in_progress}{' '}
              cards)
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-xs bg-slate-400 inline-block" />
              Queued To Do ({activeUserCapacity.taskCountsByStatus.todo} cards)
            </span>
          </div>

          {activeUserCapacity.isOverloaded ? (
            <span className="inline-flex items-center gap-1 text-red-600 font-medium">
              <AlertTriangle className="w-3.5 h-3.5" />
              Warning: Assigned tasks exceed{' '}
              {activeUserCapacity.weeklyCapacityHours}h sprint budget by{' '}
              {Math.abs(activeUserCapacity.remainingCapacityHours).toFixed(1)}h
            </span>
          ) : (
            <span className="inline-flex items-center gap-1 text-emerald-700 font-medium">
              <CheckCircle2 className="w-3.5 h-3.5" />
              {activeUserCapacity.remainingCapacityHours.toFixed(1)}h of{' '}
              {activeUserCapacity.weeklyCapacityHours}h sprint capacity remains
              open
            </span>
          )}
        </div>
      </div>
    </section>
  );

  const renderPersonalTasksWidget = () => (
    <section
      key="personal_tasks"
      className="bg-white border border-slate-200 rounded-lg p-6"
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-200">
        <div>
          <div className="flex items-center gap-2 text-xs text-slate-500">
            <span>{activeSprint.name}</span>
            <span aria-hidden="true">·</span>
            <span>{activeUser.name}</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono tabular-nums">
              {myTasks.length} cards in sprint
            </span>
          </div>
          <h2 className="text-lg font-bold text-slate-900 mt-0.5">
            My Assigned Sprint Task Cards & Log Work
          </h2>
        </div>

        <button
          onClick={() => onOpenNewTask()}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-white bg-indigo-600 hover:bg-indigo-700 rounded-md transition-colors whitespace-nowrap shrink-0"
        >
          <Plus className="w-3.5 h-3.5" />
          New Task Card
        </button>
      </div>

      {myTasks.length === 0 ? (
        <div className="py-10 text-center">
          <p className="text-sm text-slate-600">
            No task cards assigned to {activeUser.name} in{' '}
            <strong>{activeSprint.name}</strong>.
          </p>
          <button
            onClick={() => onOpenNewTask()}
            className="mt-3 px-4 py-2 text-xs font-medium text-white bg-indigo-600 hover:bg-indigo-700 rounded-md transition-colors"
          >
            Add Task to {activeSprint.name}
          </button>
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 text-xs font-medium text-slate-500">
                <th className="py-3 pr-4">Issue</th>
                <th className="py-3 px-4">Task Title & Milestone</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4 text-right">Card Estimation</th>
                <th className="py-3 px-4 text-right">Time Spent / Remaining</th>
                <th className="py-3 pl-4 text-right">Log Work</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 text-sm">
              {myTasks.map((task) => {
                const milestone = milestones.find(
                  (m) => m.id === task.milestoneId
                );
                const taskLogsCount = workLogs.filter(
                  (w) => w.taskId === task.id
                ).length;
                const remOnCard = Math.max(
                  0,
                  Math.round((task.estimatedHours - task.loggedHours) * 10) / 10
                );
                const progressPctTask =
                  task.estimatedHours > 0
                    ? Math.min(
                        100,
                        Math.round(
                          (task.loggedHours / task.estimatedHours) * 100
                        )
                      )
                    : 0;

                return (
                  <tr
                    key={task.id}
                    className="hover:bg-slate-50 transition-colors"
                  >
                    <td className="py-3.5 pr-4 align-top whitespace-nowrap">
                      <button
                        onClick={() => onEditTask(task)}
                        className="font-mono tabular-nums text-xs font-semibold text-indigo-600 hover:underline"
                      >
                        {task.issueKey}
                      </button>
                      <div className="text-xs text-slate-500 capitalize mt-0.5">
                        {task.priority}
                      </div>
                    </td>

                    <td className="py-3.5 px-4 align-top">
                      <button
                        onClick={() => onEditTask(task)}
                        className="font-medium text-slate-900 hover:text-indigo-600 text-left block"
                      >
                        {task.title}
                      </button>
                      <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 mt-0.5">
                        <span>{milestone?.title || 'SEO Project'}</span>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono tabular-nums">
                          Due {task.dueDate}
                        </span>
                        {taskLogsCount > 0 && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="text-indigo-600 font-medium">
                              {taskLogsCount} worklog
                              {taskLogsCount > 1 ? 's' : ''}
                            </span>
                          </>
                        )}
                      </div>
                    </td>

                    <td className="py-3.5 px-4 align-top whitespace-nowrap">
                      <select
                        aria-label={`Change status for ${task.issueKey}`}
                        value={task.status}
                        onChange={(e) =>
                          onQuickStatusChange(
                            task,
                            e.target.value as TaskStatus
                          )
                        }
                        className="text-xs font-medium bg-slate-100 border border-slate-200 rounded px-2 py-1 text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                      >
                        {Object.entries(STATUS_LABELS).map(([val, label]) => (
                          <option key={val} value={val}>
                            {label}
                          </option>
                        ))}
                      </select>
                    </td>

                    <td className="py-3.5 px-4 align-top text-right font-mono tabular-nums whitespace-nowrap">
                      <span className="font-semibold text-slate-900">
                        {task.estimatedHours.toFixed(1)}h est
                      </span>
                      <div className="text-xs text-slate-500">
                        {Math.round(
                          (task.estimatedHours /
                            activeUserCapacity.weeklyCapacityHours) *
                            100
                        )}
                        % of {activeUserCapacity.weeklyCapacityHours}h sprint
                      </div>
                    </td>

                    <td className="py-3.5 px-4 align-top text-right font-mono tabular-nums whitespace-nowrap">
                      <div>
                        <span className="font-bold text-indigo-600">
                          {task.loggedHours.toFixed(1)}h spent
                        </span>
                        <span className="text-xs text-slate-500 ml-1">
                          ({remOnCard.toFixed(1)}h left)
                        </span>
                      </div>
                      <div className="w-24 h-1.5 bg-slate-100 rounded-xs overflow-hidden ml-auto mt-1.5">
                        <div
                          style={{width: `${progressPctTask}%`}}
                          className={`h-full ${
                            task.status === 'done'
                              ? 'bg-emerald-600'
                              : 'bg-indigo-600'
                          }`}
                        />
                      </div>
                    </td>

                    <td className="py-3.5 pl-4 align-top text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          onClick={() => onOpenLogWork(task)}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-white bg-indigo-600 hover:bg-indigo-700 rounded transition-colors"
                        >
                          <Clock className="w-3 h-3" />
                          Log Work
                        </button>
                        <button
                          onClick={() => onEditTask(task)}
                          className="px-2.5 py-1.5 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded transition-colors"
                        >
                          Edit
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {/* Recent Worklog Entries Feed */}
      {myWorkLogs.length > 0 && (
        <div className="mt-5 pt-4 border-t border-slate-200">
          <div className="flex items-center gap-1.5 text-xs font-bold text-slate-800 mb-2.5">
            <History className="w-3.5 h-3.5 text-indigo-600" />
            <span>Recent Logged Work in {activeSprint.name}</span>
          </div>
          <div className="space-y-2">
            {myWorkLogs.slice(0, 4).map((wl) => {
              const t = tasks.find((task) => task.id === wl.taskId);
              return (
                <div
                  key={wl.id}
                  onClick={() => t && onOpenLogWork(t)}
                  className="flex flex-wrap items-center justify-between gap-2 text-xs py-1.5 px-3 bg-slate-50 hover:bg-slate-100 rounded border border-slate-200/80 cursor-pointer transition-colors"
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="font-mono tabular-nums font-semibold text-indigo-600 shrink-0">
                      {t?.issueKey || 'SEO'}
                    </span>
                    <span className="text-slate-800 font-medium truncate">
                      {wl.note}
                    </span>
                  </div>
                  <div className="flex items-center gap-2 font-mono tabular-nums text-slate-500 shrink-0">
                    <span className="font-bold text-slate-900">
                      +{Number(wl.hoursSpent).toFixed(1)}h spent
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>{wl.workDate}</span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </section>
  );

  const renderMilestoneProgressWidget = () => (
    <section
      key="milestone_progress"
      className="bg-white border border-slate-200 rounded-lg p-6"
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-200">
        <div>
          <div className="flex items-center gap-2 text-xs text-slate-500">
            <span>Project Milestone Tracker</span>
            <span aria-hidden="true">·</span>
            <span>{filteredMilestones.length} active milestone(s)</span>
          </div>
          <h2 className="text-lg font-bold text-slate-900 mt-0.5">
            Milestone Progress Bars & Target Delivery Dates
          </h2>
        </div>

        {isAdmin && (
          <button
            onClick={onOpenNewMilestone}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-md transition-colors whitespace-nowrap shrink-0"
          >
            <Plus className="w-3.5 h-3.5" />
            New Milestone
          </button>
        )}
      </div>

      <div className="divide-y divide-slate-200">
        {filteredMilestones.map((mm) => {
          const statusLabel =
            mm.milestone.status === 'completed'
              ? 'Completed'
              : mm.milestone.status === 'at_risk'
                ? 'At Risk'
                : 'On Track';
          const statusColor =
            mm.milestone.status === 'completed'
              ? 'text-emerald-700'
              : mm.milestone.status === 'at_risk'
                ? 'text-amber-700'
                : 'text-indigo-700';
          const barColor =
            mm.milestone.status === 'completed'
              ? 'bg-emerald-600'
              : mm.milestone.status === 'at_risk'
                ? 'bg-amber-500'
                : 'bg-indigo-600';

          return (
            <div key={mm.milestone.id} className="py-4 first:pt-5 last:pb-1">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-2">
                <div>
                  <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                    <span className={`font-semibold ${statusColor}`}>
                      {statusLabel}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="inline-flex items-center gap-1 font-mono tabular-nums">
                      <Calendar className="w-3 h-3 text-slate-400" />
                      Target: {mm.milestone.targetDate}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono tabular-nums">
                      {mm.milestone.status === 'completed'
                        ? 'Delivered'
                        : mm.daysRemaining >= 0
                          ? `${mm.daysRemaining}d remaining`
                          : `${Math.abs(mm.daysRemaining)}d overdue`}
                    </span>
                  </div>
                  <h3 className="text-sm font-semibold text-slate-900 mt-1">
                    {mm.milestone.title}
                  </h3>
                  <p className="text-xs text-slate-600 mt-0.5">
                    {mm.milestone.description}
                  </p>
                </div>

                <div className="flex items-center gap-4 shrink-0">
                  <div className="text-right font-mono tabular-nums">
                    <div className="text-sm font-bold text-slate-900">
                      {mm.completionPercentage}%
                    </div>
                    <div className="text-xs text-slate-500">
                      {mm.completedTasks}/{mm.totalTasks} tasks ·{' '}
                      {mm.totalLoggedHours.toFixed(1)}h spent of{' '}
                      {mm.totalEstimatedHours.toFixed(1)}h est
                    </div>
                  </div>

                  <button
                    onClick={() => onOpenNewTask(mm.milestone.id)}
                    className="px-2.5 py-1.5 text-xs font-medium text-indigo-600 hover:bg-indigo-50 rounded-md transition-colors whitespace-nowrap shrink-0"
                  >
                    + Add Card
                  </button>
                </div>
              </div>

              <div className="w-full h-2 bg-slate-100 rounded-sm overflow-hidden mt-3">
                <div
                  style={{width: `${mm.completionPercentage}%`}}
                  className={`h-full ${barColor} transition-all duration-200`}
                />
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );

  const renderTeamOverviewWidget = () => {
    const sprintAssignedUsers = allUserCapacities.filter((uc) =>
      activeSprint.assignedUserIds.includes(uc.user.id)
    );

    return (
      <section
        key="team_overview"
        className="bg-white border border-slate-200 rounded-lg p-6"
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-200">
          <div>
            <div className="flex items-center gap-2 text-xs text-slate-500">
              <span className="inline-flex items-center gap-1 text-indigo-600 font-semibold">
                <Shield className="w-3.5 h-3.5" />
                Admin Sprint Capacity Overview
              </span>
              <span aria-hidden="true">·</span>
              <span>{activeSprint.name}</span>
            </div>
            <h2 className="text-lg font-bold text-slate-900 mt-0.5">
              Users Assigned to {activeSprint.name} ({sprintAssignedUsers.length})
            </h2>
          </div>

          <button
            onClick={() => onEditSprint(activeSprint)}
            className="px-3 py-1.5 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-md transition-colors"
          >
            Manage Assigned Users & Hours
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-4">
          {sprintAssignedUsers.map((uc) => {
            const isCurrent = uc.user.id === activeUser.id;
            const pct = Math.min(100, uc.utilizationPercentage);
            return (
              <div
                key={uc.user.id}
                className={`p-4 rounded-lg border transition-colors ${
                  isCurrent
                    ? 'border-indigo-600 bg-indigo-50/20'
                    : 'border-slate-200 bg-white hover:border-slate-300'
                }`}
              >
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div
                      className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold shrink-0 ${uc.user.avatarColor}`}
                    >
                      {uc.user.avatarInitials}
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => onSelectUser(uc.user.id)}
                          className="text-sm font-semibold text-slate-900 hover:text-indigo-600 text-left"
                        >
                          {uc.user.name}
                        </button>
                        <span className="text-xs text-slate-500">
                          · {uc.user.accessRole === 'admin' ? 'Admin' : 'Normal User'}
                        </span>
                      </div>
                      <p className="text-xs text-slate-500">{uc.user.role}</p>
                    </div>
                  </div>

                  <div className="text-right font-mono tabular-nums">
                    <div
                      className={`text-sm font-bold ${
                        uc.isOverloaded
                          ? 'text-red-600'
                          : uc.remainingCapacityHours <= 6
                            ? 'text-amber-600'
                            : 'text-emerald-600'
                      }`}
                    >
                      {uc.remainingCapacityHours >= 0
                        ? `${uc.remainingCapacityHours.toFixed(1)}h left`
                        : `${Math.abs(uc.remainingCapacityHours).toFixed(1)}h over`}
                    </div>
                    <div className="text-xs text-slate-500">
                      {uc.totalAllocatedHours.toFixed(1)}h est /{' '}
                      {uc.weeklyCapacityHours.toFixed(1)}h sprint
                    </div>
                  </div>
                </div>

                <div className="w-full h-2 bg-slate-100 rounded-xs overflow-hidden mt-3">
                  <div
                    style={{width: `${pct}%`}}
                    className={`h-full ${
                      uc.isOverloaded
                        ? 'bg-red-600'
                        : uc.utilizationPercentage >= 85
                          ? 'bg-amber-500'
                          : 'bg-indigo-600'
                    }`}
                  />
                </div>

                <div className="flex items-center justify-between text-xs text-slate-500 mt-2 font-mono tabular-nums">
                  <span>
                    {uc.totalLoggedHours.toFixed(1)}h spent ·{' '}
                    {uc.taskCountsByStatus.done}/{uc.taskCountsByStatus.total}{' '}
                    tasks done
                  </span>
                  <button
                    onClick={() => onSelectUser(uc.user.id)}
                    className="inline-flex items-center gap-0.5 text-indigo-600 hover:underline font-sans font-medium"
                  >
                    Switch view
                    <ChevronRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </section>
    );
  };

  const widgetRenderers: Record<WidgetId, () => React.ReactNode> = {
    capacity_gauge: renderCapacityGaugeWidget,
    personal_tasks: renderPersonalTasksWidget,
    milestone_progress: renderMilestoneProgressWidget,
    team_overview: renderTeamOverviewWidget,
  };

  return (
    <div className="space-y-6">
      {/* Sprint Selector & Customizer Bar */}
      <div className="bg-white border border-slate-200 rounded-lg px-5 py-3.5 flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-3">
          <span className="text-xs font-semibold text-slate-700">
            Active Sprint ({isAdmin ? 'All Workspace Sprints' : 'My Assigned Sprints'}):
          </span>
          <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 rounded-md">
            {visibleSprints.map((s) => (
              <button
                key={s.id}
                onClick={() => onSelectSprint(s.id)}
                className={`px-3 py-1.5 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 ${
                  activeSprint.id === s.id
                    ? 'bg-white text-indigo-700 font-semibold shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {s.name}
              </button>
            ))}
          </div>

          {isAdmin && (
            <button
              onClick={onOpenNewSprint}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-indigo-600 bg-indigo-50 hover:bg-indigo-100 rounded-md transition-colors whitespace-nowrap shrink-0"
            >
              <Plus className="w-3.5 h-3.5" />
              New Sprint
            </button>
          )}
        </div>

        <button
          onClick={() => setIsCustomizing(!isCustomizing)}
          className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md border transition-colors whitespace-nowrap shrink-0 ${
            isCustomizing
              ? 'bg-indigo-50 text-indigo-700 border-indigo-200'
              : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
          }`}
        >
          <SlidersHorizontal className="w-3.5 h-3.5" />
          {isCustomizing ? 'Done Customizing' : 'Customize Dashboard'}
        </button>
      </div>

      {/* Expandable Widget Customizer Panel */}
      {isCustomizing && (
        <div className="bg-white border border-indigo-200 rounded-lg p-5">
          <div className="flex items-center justify-between pb-3 border-b border-slate-200">
            <div>
              <h3 className="text-sm font-bold text-slate-900">
                Customize Personal Dashboard Layout for {activeUser.name}
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Toggle widgets on or off and reorder their priority on your
                personal workspace view.
              </p>
            </div>
          </div>

          <div className="divide-y divide-slate-200 mt-2">
            {preferences.widgetOrder
              .filter((wId) => isAdmin || wId !== 'team_overview')
              .map((wId, idx, arr) => {
                const visible = isWidgetVisible(wId);
                return (
                  <div
                    key={wId}
                    className="py-2.5 flex items-center justify-between gap-4"
                  >
                    <div className="flex items-center gap-3">
                      <button
                        onClick={() => toggleWidget(wId)}
                        className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium rounded border transition-colors ${
                          visible
                            ? 'bg-indigo-50 text-indigo-700 border-indigo-200'
                            : 'bg-slate-100 text-slate-500 border-slate-200'
                        }`}
                      >
                        {visible ? (
                          <>
                            <Eye className="w-3.5 h-3.5" /> Visible
                          </>
                        ) : (
                          <>
                            <EyeOff className="w-3.5 h-3.5" /> Hidden
                          </>
                        )}
                      </button>
                      <span className="text-sm font-medium text-slate-800">
                        {WIDGET_LABELS[wId]}
                      </span>
                    </div>

                    <div className="flex items-center gap-1">
                      <button
                        disabled={idx === 0}
                        onClick={() => moveWidget(wId, 'up')}
                        className="p-1.5 text-slate-500 hover:text-slate-900 disabled:opacity-30 rounded hover:bg-slate-100"
                        title="Move widget up"
                      >
                        <ArrowUp className="w-4 h-4" />
                      </button>
                      <button
                        disabled={idx === arr.length - 1}
                        onClick={() => moveWidget(wId, 'down')}
                        className="p-1.5 text-slate-500 hover:text-slate-900 disabled:opacity-30 rounded hover:bg-slate-100"
                        title="Move widget down"
                      >
                        <ArrowDown className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                );
              })}
          </div>
        </div>
      )}

      {/* Render Active Widgets in User-Customized Order */}
      <div className="space-y-6">
        {preferences.widgetOrder
          .filter((wId) => isWidgetVisible(wId))
          .map((wId) => widgetRenderers[wId]())}
      </div>
    </div>
  );
}
