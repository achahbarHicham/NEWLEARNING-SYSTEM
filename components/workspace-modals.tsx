'use client';

import React, {useState} from 'react';
import {
  X,
  Clock,
  AlertTriangle,
  CheckCircle2,
  Trash2,
  Database,
  Copy,
  Check,
  Download,
  History,
  Plus,
  Shield,
  Calendar,
} from 'lucide-react';
import {
  TeamMember,
  Sprint,
  SprintUserAllocation,
  Milestone,
  TaskCard,
  WorkLogEntry,
  TaskStatus,
  TaskPriority,
  MilestoneStatus,
  UserRoleType,
  SprintStatus,
  UserCapacityMetrics,
} from '@/lib/types';
import {generateHostingerMySQLDump} from '@/lib/capacity-engine';

/* ============================================================================
 * 1. SPRINT CREATE / EDIT & USER ASSIGNMENT MODAL (ADMIN ONLY)
 * ============================================================================ */
interface SprintEditorModalProps {
  sprint: Sprint | null; // null = create new Sprint
  users: TeamMember[];
  onClose: () => void;
  onSave: (sprint: Sprint) => void;
  onDelete?: (sprintId: string) => void;
}

export function SprintEditorModal({
  sprint,
  users,
  onClose,
  onSave,
  onDelete,
}: SprintEditorModalProps) {
  const isEditing = Boolean(sprint);

  const [name, setName] = useState(
    sprint?.name || 'SEO Sprint 3 — Content & Technical Link Building'
  );
  const [goal, setGoal] = useState(
    sprint?.goal ||
      'Execute sprint SEO tasks with dedicated time budgets per assigned member.'
  );
  const [startDate, setStartDate] = useState(
    sprint?.startDate || '2026-12-15'
  );
  const [endDate, setEndDate] = useState(sprint?.endDate || '2026-12-21');
  const [defaultHoursPerUser, setDefaultHoursPerUser] = useState<string>(
    sprint ? String(sprint.defaultHoursPerUser) : '40'
  );
  const [status, setStatus] = useState<SprintStatus>(
    sprint?.status || 'active'
  );

  // Selected users assigned to this sprint (normal users only see sprints they are assigned to)
  const [assignedUserIds, setAssignedUserIds] = useState<string[]>(
    sprint?.assignedUserIds || users.map((u) => u.id)
  );

  // Per-user time capacity hours in this sprint
  const [userHoursMap, setUserHoursMap] = useState<Record<string, string>>(
    () => {
      const map: Record<string, string> = {};
      for (const u of users) {
        const existingAlloc = sprint?.userAllocations?.find(
          (a) => a.userId === u.id
        );
        map[u.id] = existingAlloc
          ? String(existingAlloc.allocatedCapacityHours)
          : String(sprint?.defaultHoursPerUser || u.weeklyCapacityHours || 40);
      }
      return map;
    }
  );

  const toggleAssignUser = (userId: string) => {
    setAssignedUserIds((prev) =>
      prev.includes(userId)
        ? prev.filter((id) => id !== userId)
        : [...prev, userId]
    );
  };

  const applyDefaultHoursToAll = (val: string) => {
    setDefaultHoursPerUser(val);
    const nextMap: Record<string, string> = {};
    for (const u of users) {
      nextMap[u.id] = val;
    }
    setUserHoursMap(nextMap);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    const defHours = Math.max(1, Number(defaultHoursPerUser) || 40);

    // Ensure at least one user is assigned
    const finalAssignedIds =
      assignedUserIds.length > 0 ? assignedUserIds : [users[0]?.id || 'usr-1'];

    const userAllocations: SprintUserAllocation[] = finalAssignedIds.map(
      (uid) => ({
        userId: uid,
        allocatedCapacityHours: Math.max(
          1,
          Number(userHoursMap[uid]) || defHours
        ),
      })
    );

    onSave({
      id: sprint?.id || `spr-${Date.now()}`,
      name: name.trim(),
      goal: goal.trim(),
      startDate,
      endDate,
      defaultHoursPerUser: defHours,
      status,
      assignedUserIds: finalAssignedIds,
      userAllocations,
    });
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
      <div className="bg-white border border-slate-200 rounded-lg max-w-xl w-full p-6 shadow-xl max-h-[92vh] overflow-y-auto">
        <div className="flex items-center justify-between pb-4 border-b border-slate-200">
          <div>
            <div className="flex items-center gap-2 text-xs text-indigo-600 font-semibold">
              <Shield className="w-3.5 h-3.5" />
              <span>Admin Sprint & Time Capacity Configurator</span>
            </div>
            <h3 className="text-lg font-bold text-slate-900 mt-0.5">
              {isEditing
                ? `Edit Sprint — ${sprint?.name}`
                : 'Create New Named Sprint & Assign Users'}
            </h3>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-slate-700 rounded-md"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 mt-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Sprint Name *
            </label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g., SEO Sprint 2 — Technical On-Page & Backlink Audit"
              className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-md text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Sprint Goal / Description
            </label>
            <textarea
              rows={2}
              value={goal}
              onChange={(e) => setGoal(e.target.value)}
              placeholder="What should the team achieve during this sprint?"
              className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-md text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Sprint Start Date
              </label>
              <input
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="w-full px-3 py-2 text-xs font-mono bg-white border border-slate-300 rounded-md text-slate-900"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Sprint End Date
              </label>
              <input
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                className="w-full px-3 py-2 text-xs font-mono bg-white border border-slate-300 rounded-md text-slate-900"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Sprint Status
              </label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as SprintStatus)}
                className="w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded-md text-slate-900"
              >
                <option value="active">Active Sprint</option>
                <option value="planned">Planned Sprint</option>
                <option value="completed">Completed Sprint</option>
              </select>
            </div>
          </div>

          {/* Default Sprint Time Capacity Preset */}
          <div className="bg-slate-50 border border-slate-200 rounded-md p-4">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
              <div>
                <span className="text-xs font-bold text-slate-900 block">
                  Default Sprint Time Budget per Assigned User (Hours)
                </span>
                <span className="text-[11px] text-slate-500">
                  Each new sprint gives assigned users a fresh hour capacity
                  budget.
                </span>
              </div>
              <div className="flex items-center gap-1.5">
                {['32', '36', '40', '45'].map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => applyDefaultHoursToAll(preset)}
                    className={`px-2.5 py-1 text-xs font-mono tabular-nums font-medium rounded border transition-colors ${
                      defaultHoursPerUser === preset
                        ? 'bg-indigo-600 text-white border-indigo-600'
                        : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-100'
                    }`}
                  >
                    {preset}h
                  </button>
                ))}
              </div>
            </div>

            {/* Assign Users to this Sprint & Set Individual Sprint Time */}
            <div className="mt-3 pt-3 border-t border-slate-200">
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-semibold text-slate-800">
                  Assign Users to This Sprint & Set Their Sprint Hours
                </span>
                <span className="text-[11px] text-slate-500">
                  Normal users only see sprints checked below
                </span>
              </div>

              <div className="divide-y divide-slate-200 bg-white border border-slate-200 rounded-md">
                {users.map((u) => {
                  const isAssigned = assignedUserIds.includes(u.id);
                  return (
                    <div
                      key={u.id}
                      className="p-2.5 flex items-center justify-between gap-3"
                    >
                      <label className="flex items-center gap-2.5 cursor-pointer min-w-0">
                        <input
                          type="checkbox"
                          checked={isAssigned}
                          onChange={() => toggleAssignUser(u.id)}
                          className="w-4 h-4 rounded text-indigo-600 focus:ring-indigo-500"
                        />
                        <div
                          className={`w-6 h-6 rounded-full flex items-center justify-center text-[11px] font-bold shrink-0 ${u.avatarColor}`}
                        >
                          {u.avatarInitials}
                        </div>
                        <div className="min-w-0">
                          <div className="text-xs font-semibold text-slate-900 truncate">
                            {u.name}{' '}
                            <span className="text-[11px] font-normal text-slate-500">
                              ({u.accessRole === 'admin' ? 'Admin' : 'Normal User'})
                            </span>
                          </div>
                          <div className="text-[11px] text-slate-500 truncate">
                            {u.role}
                          </div>
                        </div>
                      </label>

                      <div className="flex items-center gap-1.5 shrink-0">
                        <input
                          type="number"
                          step="0.5"
                          min="1"
                          max="120"
                          disabled={!isAssigned}
                          value={userHoursMap[u.id] || '40'}
                          onChange={(e) =>
                            setUserHoursMap((prev) => ({
                              ...prev,
                              [u.id]: e.target.value,
                            }))
                          }
                          className="w-20 px-2 py-1 text-xs font-mono tabular-nums font-bold text-right bg-slate-50 border border-slate-300 rounded disabled:opacity-40"
                        />
                        <span className="text-xs text-slate-500 font-mono">
                          hrs
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          <div className="flex items-center justify-between pt-3 border-t border-slate-200">
            {isEditing && sprint && onDelete ? (
              <button
                type="button"
                onClick={() => onDelete(sprint.id)}
                className="inline-flex items-center gap-1 px-3 py-2 text-xs font-medium text-red-600 hover:bg-red-50 rounded-md"
              >
                <Trash2 className="w-3.5 h-3.5" />
                Delete Sprint
              </button>
            ) : (
              <div />
            )}

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-md"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-2 text-xs font-medium text-white bg-indigo-600 hover:bg-indigo-700 rounded-md"
              >
                {isEditing ? 'Save Sprint Settings' : 'Create Sprint & Assign'}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}

/* ============================================================================
 * 2. DEDICATED LOG WORK & TIME SPENT MODAL (JIRA-STYLE WORKLOG)
 * ============================================================================ */
interface LogWorkModalProps {
  task: TaskCard;
  activeUser: TeamMember;
  users: TeamMember[];
  workLogs: WorkLogEntry[];
  onClose: () => void;
  onAddWorkLog: (entry: WorkLogEntry, newStatus?: TaskStatus) => void;
  onDeleteWorkLog: (workLogId: string) => void;
}

export function LogWorkModal({
  task,
  activeUser,
  users,
  workLogs,
  onClose,
  onAddWorkLog,
  onDeleteWorkLog,
}: LogWorkModalProps) {
  const [hoursSpent, setHoursSpent] = useState<string>('1.0');
  const [workDate, setWorkDate] = useState<string>(
    new Date().toISOString().slice(0, 10)
  );
  const [note, setNote] = useState<string>('');
  const [updateStatusTo, setUpdateStatusTo] = useState<TaskStatus>(
    task.status === 'todo' ? 'in_progress' : task.status
  );

  const taskWorkLogs = workLogs.filter((w) => w.taskId === task.id);

  const parsedSpent = Math.max(0.25, Number(hoursSpent) || 0);
  const currentLogged = Number(task.loggedHours) || 0;
  const estimated = Number(task.estimatedHours) || 0;
  const projectedLogged = Math.round((currentLogged + parsedSpent) * 10) / 10;
  const remainingTaskEstimate = Math.max(
    0,
    Math.round((estimated - projectedLogged) * 10) / 10
  );

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (parsedSpent <= 0) return;

    const entry: WorkLogEntry = {
      id: `wl-${Date.now()}`,
      taskId: task.id,
      userId: activeUser.id,
      hoursSpent: parsedSpent,
      workDate,
      note:
        note.trim() ||
        `Logged ${parsedSpent.toFixed(1)}h on ${task.issueKey}`,
      createdAt: new Date().toISOString().slice(0, 10),
    };

    onAddWorkLog(entry, updateStatusTo);
    setNote('');
  };

  const progressPct =
    estimated > 0
      ? Math.min(100, Math.round((currentLogged / estimated) * 100))
      : 0;

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
      <div className="bg-white border border-slate-200 rounded-lg max-w-xl w-full p-6 shadow-xl max-h-[92vh] overflow-y-auto">
        <div className="flex items-center justify-between pb-4 border-b border-slate-200">
          <div>
            <div className="flex items-center gap-2 text-xs text-slate-500">
              <span className="font-mono tabular-nums font-semibold text-indigo-600">
                {task.issueKey}
              </span>
              <span aria-hidden="true">·</span>
              <span>Worklog & Time Spent Tracker</span>
            </div>
            <h3 className="text-lg font-bold text-slate-900 mt-0.5">
              Log Work & Time Spent — {task.title}
            </h3>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-slate-700 rounded-md"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Current Task Time Summary */}
        <div className="bg-slate-50 border border-slate-200 rounded-md p-4 mt-4">
          <div className="grid grid-cols-3 gap-4 font-mono tabular-nums">
            <div>
              <div className="text-xs font-sans text-slate-500">
                Card Estimation
              </div>
              <div className="text-base font-bold text-slate-900 mt-0.5">
                {estimated.toFixed(1)}h
              </div>
            </div>
            <div>
              <div className="text-xs font-sans text-slate-500">
                Total Time Spent
              </div>
              <div className="text-base font-bold text-indigo-600 mt-0.5">
                {currentLogged.toFixed(1)}h ({progressPct}%)
              </div>
            </div>
            <div>
              <div className="text-xs font-sans text-slate-500">
                Remaining on Task
              </div>
              <div className="text-base font-bold text-emerald-700 mt-0.5">
                {Math.max(0, estimated - currentLogged).toFixed(1)}h left
              </div>
            </div>
          </div>

          <div className="w-full h-2 bg-slate-200 rounded-xs overflow-hidden mt-3">
            <div
              style={{width: `${progressPct}%`}}
              className="h-full bg-indigo-600 transition-all duration-200"
            />
          </div>
        </div>

        {/* Log Work Form */}
        <form onSubmit={handleSubmit} className="space-y-4 mt-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Time Spent (Hours) *
              </label>
              <div className="flex items-center gap-2">
                <input
                  type="number"
                  step="0.25"
                  min="0.25"
                  max="40"
                  required
                  value={hoursSpent}
                  onChange={(e) => setHoursSpent(e.target.value)}
                  className="w-24 px-3 py-2 text-sm font-mono tabular-nums font-bold bg-white border border-slate-300 rounded-md text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
                <div className="flex items-center gap-1">
                  {[0.5, 1, 2, 4].map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => setHoursSpent(String(preset))}
                      className={`px-2 py-1.5 text-xs font-mono tabular-nums font-medium rounded border transition-colors ${
                        Number(hoursSpent) === preset
                          ? 'bg-indigo-600 text-white border-indigo-600'
                          : 'bg-slate-100 text-slate-700 border-slate-200 hover:bg-slate-200'
                      }`}
                    >
                      {preset}h
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Date Worked
              </label>
              <input
                type="date"
                value={workDate}
                onChange={(e) => setWorkDate(e.target.value)}
                className="w-full px-3 py-2 text-xs font-mono bg-white border border-slate-300 rounded-md text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Work Description / What did you accomplish?
            </label>
            <input
              type="text"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="e.g., Fixed Core Web Vitals CLS issues and submitted sitemap to Search Console..."
              className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-md text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2">
            <div className="flex items-center gap-2">
              <label className="text-xs font-medium text-slate-600">
                Task Status:
              </label>
              <select
                value={updateStatusTo}
                onChange={(e) =>
                  setUpdateStatusTo(e.target.value as TaskStatus)
                }
                className="text-xs font-medium bg-slate-100 border border-slate-200 rounded px-2.5 py-1.5 text-slate-800"
              >
                <option value="todo">To Do</option>
                <option value="in_progress">In Progress</option>
                <option value="in_review">In Review</option>
                <option value="done">Done (Completed)</option>
              </select>
            </div>

            <div className="text-xs text-slate-500 font-mono tabular-nums">
              After logging: <strong>{projectedLogged.toFixed(1)}h</strong>{' '}
              spent ({remainingTaskEstimate.toFixed(1)}h est. remaining)
            </div>
          </div>

          <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-200">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-md"
            >
              Close
            </button>
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-indigo-600 hover:bg-indigo-700 rounded-md"
            >
              <Plus className="w-3.5 h-3.5" />
              Log {parsedSpent.toFixed(1)}h Work
            </button>
          </div>
        </form>

        {/* Worklog History List */}
        <div className="mt-6 pt-4 border-t border-slate-200">
          <div className="flex items-center justify-between mb-3">
            <span className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-800">
              <History className="w-3.5 h-3.5 text-indigo-600" />
              Logged Work History ({taskWorkLogs.length} entries)
            </span>
            <span className="text-xs font-mono tabular-nums text-slate-500">
              Total: {currentLogged.toFixed(1)}h spent
            </span>
          </div>

          {taskWorkLogs.length === 0 ? (
            <p className="text-xs text-slate-500 py-3">
              No individual worklog entries recorded on this task yet. Use the
              form above to log time spent.
            </p>
          ) : (
            <div className="divide-y divide-slate-200 max-h-48 overflow-y-auto">
              {taskWorkLogs.map((wl) => {
                const author = users.find((u) => u.id === wl.userId);
                return (
                  <div
                    key={wl.id}
                    className="py-2.5 flex items-start justify-between gap-3 text-xs"
                  >
                    <div>
                      <div className="flex items-center gap-2 text-slate-500">
                        <span className="font-semibold text-slate-900">
                          {author?.name || activeUser.name}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono tabular-nums font-bold text-indigo-600">
                          {Number(wl.hoursSpent).toFixed(2)}h spent
                        </span>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono tabular-nums">
                          {wl.workDate}
                        </span>
                      </div>
                      <p className="text-slate-700 mt-0.5">{wl.note}</p>
                    </div>

                    <button
                      type="button"
                      onClick={() => onDeleteWorkLog(wl.id)}
                      title="Remove worklog entry"
                      className="p-1 text-slate-400 hover:text-red-600 rounded"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

/* ============================================================================
 * 3. TASK CREATE / EDIT MODAL (WITH SPRINT SELECTOR & LIVE CAPACITY PREVIEW)
 * ============================================================================ */
interface TaskEditorModalProps {
  task: TaskCard | null;
  defaultMilestoneId?: string;
  defaultStatus?: TaskStatus;
  defaultAssigneeId: string;
  activeSprintId: string;
  sprints: Sprint[];
  users: TeamMember[];
  milestones: Milestone[];
  userCapacities: Record<string, UserCapacityMetrics>;
  nextIssueNumber: number;
  onClose: () => void;
  onSave: (task: TaskCard) => void;
  onDelete?: (taskId: string) => void;
  onOpenLogWork?: (task: TaskCard) => void;
}

export function TaskEditorModal({
  task,
  defaultMilestoneId,
  defaultStatus,
  defaultAssigneeId,
  activeSprintId,
  sprints,
  users,
  milestones,
  userCapacities,
  nextIssueNumber,
  onClose,
  onSave,
  onDelete,
  onOpenLogWork,
}: TaskEditorModalProps) {
  const isEditing = Boolean(task);

  const [title, setTitle] = useState(task?.title || '');
  const [description, setDescription] = useState(task?.description || '');
  const [status, setStatus] = useState<TaskStatus>(
    task?.status || defaultStatus || 'todo'
  );
  const [priority, setPriority] = useState<TaskPriority>(
    task?.priority || 'medium'
  );
  const [estimatedHours, setEstimatedHours] = useState<string>(
    task ? String(task.estimatedHours) : '4.0'
  );
  const [loggedHours, setLoggedHours] = useState<string>(
    task ? String(task.loggedHours) : '0.0'
  );
  const [sprintId, setSprintId] = useState<string>(
    task?.sprintId || activeSprintId || sprints[0]?.id || 'spr-seo-1'
  );
  const [assigneeId, setAssigneeId] = useState<string>(
    task?.assigneeId || defaultAssigneeId || users[0]?.id || 'usr-1'
  );
  const [milestoneId, setMilestoneId] = useState<string>(
    task?.milestoneId || defaultMilestoneId || milestones[0]?.id || 'ms-seo-1'
  );
  const [dueDate, setDueDate] = useState<string>(
    task?.dueDate || '2026-12-07'
  );

  const parsedEst = Math.max(0, Number(estimatedHours) || 0);
  const parsedLog = Math.max(0, Number(loggedHours) || 0);

  const selectedSprint = sprints.find((s) => s.id === sprintId);

  // Filter users in dropdown to users assigned to this sprint
  const sprintUsers = selectedSprint
    ? users.filter((u) => selectedSprint.assignedUserIds.includes(u.id))
    : users;

  const targetUserCap = userCapacities[assigneeId];
  const existingTaskHoursOnThisAssignee =
    task && task.assigneeId === assigneeId && task.sprintId === sprintId
      ? Number(task.estimatedHours)
      : 0;

  const projectedAllocated = targetUserCap
    ? Math.round(
        (targetUserCap.totalAllocatedHours -
          existingTaskHoursOnThisAssignee +
          parsedEst) *
          10
      ) / 10
    : parsedEst;

  const projectedRemaining = targetUserCap
    ? Math.round(
        (targetUserCap.weeklyCapacityHours - projectedAllocated) * 10
      ) / 10
    : 40 - parsedEst;

  const willOverload = projectedRemaining < 0;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;

    const payload: TaskCard = {
      id: task?.id || `tsk-${Date.now()}`,
      issueKey: task?.issueKey || `SEO-${nextIssueNumber}`,
      title: title.trim(),
      description: description.trim(),
      status,
      priority,
      estimatedHours: parsedEst,
      loggedHours: status === 'done' && parsedLog === 0 ? parsedEst : parsedLog,
      assigneeId,
      milestoneId,
      sprintId,
      dueDate,
      sprintWeek: selectedSprint?.name || 'SEO Sprint 1',
      createdAt: task?.createdAt || new Date().toISOString().slice(0, 10),
    };

    onSave(payload);
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
      <div className="bg-white border border-slate-200 rounded-lg max-w-xl w-full p-6 shadow-xl max-h-[92vh] overflow-y-auto">
        <div className="flex items-center justify-between pb-4 border-b border-slate-200">
          <div>
            <span className="text-xs font-mono tabular-nums font-semibold text-indigo-600">
              {task ? task.issueKey : `NEW SEO TASK · SEO-${nextIssueNumber}`}
            </span>
            <h3 className="text-lg font-bold text-slate-900">
              {isEditing
                ? 'Edit Task Card & Sprint Time Allocation'
                : 'Create Task Card & Allocate Sprint Hours'}
            </h3>
          </div>
          <div className="flex items-center gap-2">
            {isEditing && task && onOpenLogWork && (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenLogWork(task);
                }}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-indigo-700 bg-indigo-50 hover:bg-indigo-100 rounded-md transition-colors"
              >
                <Clock className="w-3.5 h-3.5" />
                Log Work / Time Spent
              </button>
            )}
            <button
              onClick={onClose}
              className="p-1.5 text-slate-400 hover:text-slate-700 rounded-md"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 mt-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Task Title *
            </label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g., Optimize Core Web Vitals & Backlink Anchor Text Audit"
              className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-md text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Task Description
            </label>
            <textarea
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Target keywords, URLs, acceptance criteria..."
              className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-md text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>

          {/* Sprint Assignment */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Assigned Sprint *
            </label>
            <select
              value={sprintId}
              onChange={(e) => setSprintId(e.target.value)}
              className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-md text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500"
            >
              {sprints.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name} ({s.startDate} to {s.endDate})
                </option>
              ))}
            </select>
          </div>

          {/* Time Estimation & Logged Hours Box */}
          <div className="bg-slate-50 border border-slate-200 rounded-md p-4">
            <div className="flex items-center gap-2 text-xs font-semibold text-slate-800 mb-3">
              <Clock className="w-3.5 h-3.5 text-indigo-600" />
              <span>Card Time Estimation & Time Spent</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  Card Estimated Time (Hours) *
                </label>
                <input
                  type="number"
                  step="0.5"
                  min="0.5"
                  max="80"
                  required
                  value={estimatedHours}
                  onChange={(e) => setEstimatedHours(e.target.value)}
                  className="w-full px-3 py-2 text-sm font-mono tabular-nums bg-white border border-slate-300 rounded-md text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
                <p className="text-[11px] text-slate-500 mt-1">
                  Deducted from assignee&apos;s capacity for this Sprint
                </p>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  Time Spent / Logged Hours
                </label>
                <input
                  type="number"
                  step="0.25"
                  min="0"
                  max="100"
                  value={loggedHours}
                  onChange={(e) => setLoggedHours(e.target.value)}
                  className="w-full px-3 py-2 text-sm font-mono tabular-nums bg-white border border-slate-300 rounded-md text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
                <p className="text-[11px] text-slate-500 mt-1">
                  Total hours actually spent on this task
                </p>
              </div>
            </div>
          </div>

          {/* Assignee Selector with Live Sprint Capacity Preview */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Assignee (Users Assigned to Selected Sprint)
            </label>
            <select
              value={assigneeId}
              onChange={(e) => setAssigneeId(e.target.value)}
              className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-md text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500"
            >
              {(sprintUsers.length > 0 ? sprintUsers : users).map((u) => {
                const cap = userCapacities[u.id];
                const remText = cap
                  ? cap.remainingCapacityHours >= 0
                    ? `${cap.remainingCapacityHours.toFixed(1)}h remaining of ${cap.weeklyCapacityHours}h sprint capacity`
                    : `${Math.abs(cap.remainingCapacityHours).toFixed(1)}h OVER ${cap.weeklyCapacityHours}h limit`
                  : `${u.weeklyCapacityHours}h capacity`;
                return (
                  <option key={u.id} value={u.id}>
                    {u.name} (
                    {u.accessRole === 'admin' ? 'Admin' : 'Normal User'}) —{' '}
                    {remText}
                  </option>
                );
              })}
            </select>

            {targetUserCap && (
              <div
                className={`mt-2 p-2.5 rounded border text-xs flex items-center justify-between font-mono tabular-nums ${
                  willOverload
                    ? 'bg-red-50 border-red-200 text-red-700'
                    : 'bg-emerald-50 border-emerald-200 text-emerald-800'
                }`}
              >
                <span className="inline-flex items-center gap-1.5 font-sans">
                  {willOverload ? (
                    <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                  ) : (
                    <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                  )}
                  In this sprint, <strong>{targetUserCap.user.name}</strong>{' '}
                  will have:
                </span>
                <span className="font-bold">
                  {projectedAllocated.toFixed(1)}h /{' '}
                  {targetUserCap.weeklyCapacityHours.toFixed(1)}h (
                  {projectedRemaining >= 0
                    ? `${projectedRemaining.toFixed(1)}h left`
                    : `${Math.abs(projectedRemaining).toFixed(1)}h overloaded`}
                  )
                </span>
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Project Milestone
              </label>
              <select
                value={milestoneId}
                onChange={(e) => setMilestoneId(e.target.value)}
                className="w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded-md text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500"
              >
                {milestones.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.title}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Workflow Status
              </label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as TaskStatus)}
                className="w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded-md text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500"
              >
                <option value="todo">To Do</option>
                <option value="in_progress">In Progress</option>
                <option value="in_review">In Review</option>
                <option value="done">Done</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Priority & Due Date
              </label>
              <div className="flex gap-1.5">
                <select
                  value={priority}
                  onChange={(e) => setPriority(e.target.value as TaskPriority)}
                  className="w-1/2 px-2 py-2 text-xs bg-white border border-slate-300 rounded-md text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                >
                  <option value="low">Low</option>
                  <option value="medium">Medium</option>
                  <option value="high">High</option>
                  <option value="urgent">Urgent</option>
                </select>
                <input
                  type="date"
                  value={dueDate}
                  onChange={(e) => setDueDate(e.target.value)}
                  className="w-1/2 px-2 py-2 text-xs font-mono bg-white border border-slate-300 rounded-md text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>
            </div>
          </div>

          <div className="flex items-center justify-between pt-4 border-t border-slate-200">
            {isEditing && task && onDelete ? (
              <button
                type="button"
                onClick={() => onDelete(task.id)}
                className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-red-600 hover:bg-red-50 rounded-md transition-colors"
              >
                <Trash2 className="w-3.5 h-3.5" />
                Delete Task
              </button>
            ) : (
              <div />
            )}

            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-md transition-colors"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-2 text-xs font-medium text-white bg-indigo-600 hover:bg-indigo-700 rounded-md transition-colors"
              >
                {isEditing ? 'Save Task Changes' : 'Create Task Card'}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}

/* ============================================================================
 * 4. MILESTONE CREATE / EDIT MODAL
 * ============================================================================ */
interface MilestoneEditorModalProps {
  milestone: Milestone | null;
  onClose: () => void;
  onSave: (milestone: Milestone) => void;
}

export function MilestoneEditorModal({
  milestone,
  onClose,
  onSave,
}: MilestoneEditorModalProps) {
  const [title, setTitle] = useState(milestone?.title || '');
  const [description, setDescription] = useState(milestone?.description || '');
  const [startDate, setStartDate] = useState(
    milestone?.startDate || '2026-12-01'
  );
  const [targetDate, setTargetDate] = useState(
    milestone?.targetDate || '2026-12-22'
  );
  const [status, setStatus] = useState<MilestoneStatus>(
    milestone?.status || 'on_track'
  );

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    onSave({
      id: milestone?.id || `ms-${Date.now()}`,
      title: title.trim(),
      description: description.trim(),
      startDate,
      targetDate,
      status,
    });
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
      <div className="bg-white border border-slate-200 rounded-lg max-w-md w-full p-6 shadow-xl">
        <div className="flex items-center justify-between pb-3 border-b border-slate-200">
          <h3 className="text-lg font-bold text-slate-900">
            {milestone ? 'Edit Project Milestone' : 'Create Project Milestone'}
          </h3>
          <button
            onClick={onClose}
            className="p-1 text-slate-400 hover:text-slate-700"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 mt-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Milestone Title *
            </label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g., Off-Page SEO & Authority Backlink Milestone"
              className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-md text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Milestone Objective & Scope
            </label>
            <textarea
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Key deliverables and target ranking goals..."
              className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-md text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Start Date
              </label>
              <input
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="w-full px-3 py-2 text-xs font-mono bg-white border border-slate-300 rounded-md text-slate-900"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Target Delivery Date
              </label>
              <input
                type="date"
                value={targetDate}
                onChange={(e) => setTargetDate(e.target.value)}
                className="w-full px-3 py-2 text-xs font-mono bg-white border border-slate-300 rounded-md text-slate-900"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Milestone Health Status
            </label>
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value as MilestoneStatus)}
              className="w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded-md text-slate-900"
            >
              <option value="on_track">On Track</option>
              <option value="at_risk">At Risk</option>
              <option value="completed">Completed</option>
            </select>
          </div>

          <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-200">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-md"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 text-xs font-medium text-white bg-indigo-600 hover:bg-indigo-700 rounded-md"
            >
              Save Milestone
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

/* ============================================================================
 * 5. USER ROLE (ADMIN / NORMAL USER) & CAPACITY MODAL
 * ============================================================================ */
interface UserCapacityModalProps {
  user: TeamMember | null; // null = create new team member
  onClose: () => void;
  onSaveCapacity: (
    userId: string,
    weeklyCapacityHours: number,
    name: string,
    role: string,
    accessRole: UserRoleType
  ) => void;
  onCreateMember: (member: TeamMember) => void;
}

export function UserCapacityModal({
  user,
  onClose,
  onSaveCapacity,
  onCreateMember,
}: UserCapacityModalProps) {
  const [name, setName] = useState(user?.name || '');
  const [role, setRole] = useState(user?.role || 'SEO Specialist');
  const [accessRole, setAccessRole] = useState<UserRoleType>(
    user?.accessRole || 'member'
  );
  const [email, setEmail] = useState(user?.email || '');
  const [department, setDepartment] = useState(
    user?.department || 'SEO & Organic Growth'
  );
  const [weeklyCapacityHours, setWeeklyCapacityHours] = useState<string>(
    user ? String(user.weeklyCapacityHours) : '40'
  );

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const hours = Math.max(1, Math.min(80, Number(weeklyCapacityHours) || 40));

    if (user) {
      onSaveCapacity(user.id, hours, name.trim(), role.trim(), accessRole);
    } else {
      const parts = name.trim().split(' ');
      const initials =
        parts.length >= 2
          ? `${parts[0][0]}${parts[1][0]}`.toUpperCase()
          : name.slice(0, 2).toUpperCase();

      onCreateMember({
        id: `usr-${Date.now()}`,
        name: name.trim(),
        role: role.trim(),
        accessRole,
        email:
          email.trim() ||
          `${name.toLowerCase().replace(/\s+/g, '.')}@sprintflow.io`,
        department: department.trim() || 'SEO & Organic Growth',
        weeklyCapacityHours: hours,
        avatarInitials: initials || 'TM',
        avatarColor:
          accessRole === 'admin'
            ? 'bg-indigo-600 text-white'
            : 'bg-emerald-600 text-white',
      });
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
      <div className="bg-white border border-slate-200 rounded-lg max-w-md w-full p-6 shadow-xl">
        <div className="flex items-center justify-between pb-3 border-b border-slate-200">
          <h3 className="text-lg font-bold text-slate-900">
            {user
              ? `Edit User Role & Capacity — ${user.name}`
              : 'Add User (Admin or Normal User)'}
          </h3>
          <button
            onClick={onClose}
            className="p-1 text-slate-400 hover:text-slate-700"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 mt-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Full Name *
            </label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g., Jordan Taylor"
              className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-md text-slate-900"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Job Title *
              </label>
              <input
                type="text"
                required
                value={role}
                onChange={(e) => setRole(e.target.value)}
                placeholder="e.g., Technical SEO Specialist"
                className="w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded-md text-slate-900"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Permission Role *
              </label>
              <select
                value={accessRole}
                onChange={(e) =>
                  setAccessRole(e.target.value as UserRoleType)
                }
                className="w-full px-3 py-2 text-xs font-semibold bg-white border border-slate-300 rounded-md text-slate-900"
              >
                <option value="member">
                  Normal User (Only Assigned Sprints)
                </option>
                <option value="admin">
                  Admin (All Sprints & Team Config)
                </option>
              </select>
            </div>
          </div>

          {!user && (
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Email
                </label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="jordan@sprintflow.io"
                  className="w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded-md text-slate-900"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Department
                </label>
                <input
                  type="text"
                  value={department}
                  onChange={(e) => setDepartment(e.target.value)}
                  placeholder="SEO & Growth"
                  className="w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded-md text-slate-900"
                />
              </div>
            </div>
          )}

          <div className="bg-slate-50 border border-slate-200 rounded-md p-4">
            <label className="block text-xs font-bold text-slate-900 mb-1">
              Default Sprint Capacity (Hours / Sprint) *
            </label>
            <div className="flex items-center gap-3">
              <input
                type="number"
                step="0.5"
                min="1"
                max="80"
                required
                value={weeklyCapacityHours}
                onChange={(e) => setWeeklyCapacityHours(e.target.value)}
                className="w-28 px-3 py-2 text-base font-bold font-mono tabular-nums bg-white border border-slate-300 rounded-md text-slate-900"
              />
              <div className="flex items-center gap-1.5">
                {[32, 36, 40, 45].map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => setWeeklyCapacityHours(String(preset))}
                    className={`px-2.5 py-1.5 text-xs font-mono tabular-nums font-medium rounded border transition-colors ${
                      Number(weeklyCapacityHours) === preset
                        ? 'bg-indigo-600 text-white border-indigo-600'
                        : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-100'
                    }`}
                  >
                    {preset}h
                  </button>
                ))}
              </div>
            </div>
            <p className="text-xs text-slate-500 mt-2">
              Normal users only see the Sprints they are assigned to, along with
              their remaining capacity for that Sprint.
            </p>
          </div>

          <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-200">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-md"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 text-xs font-medium text-white bg-indigo-600 hover:bg-indigo-700 rounded-md"
            >
              {user ? 'Save User Settings' : 'Create User'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

/* ============================================================================
 * 6. HOSTINGER MYSQL .ENV & PHPMYADMIN SQL EXPORT MODAL
 * ============================================================================ */
interface HostingerMySQLModalProps {
  users: TeamMember[];
  sprints: Sprint[];
  milestones: Milestone[];
  tasks: TaskCard[];
  workLogs: WorkLogEntry[];
  onClose: () => void;
}

export function HostingerMySQLModal({
  users,
  sprints,
  milestones,
  tasks,
  workLogs,
  onClose,
}: HostingerMySQLModalProps) {
  const [activeTab, setActiveTab] = useState<'env' | 'sql'>('env');
  const [copied, setCopied] = useState(false);

  const envSnippet = `# HOSTINGER MYSQL DATABASE CONFIGURATION (.env)
# 1. In Hostinger hPanel -> Databases -> MySQL Databases, copy your Host, Database, User, and Password.
# 2. In Hostinger hPanel -> Databases -> Remote MySQL, enable "Any Host (%)" so external connections are allowed.
MYSQL_HOST="srv1234.hstgr.io"
MYSQL_PORT="3306"
MYSQL_USER="u123456789_sprintflow"
MYSQL_PASSWORD="your_mysql_password"
MYSQL_DATABASE="u123456789_sprintflow_db"`;

  const sqlDump = generateHostingerMySQLDump(
    users,
    milestones,
    tasks,
    workLogs,
    sprints
  );

  const copyContent = (text: string) => {
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const downloadSqlFile = () => {
    const blob = new Blob([sqlDump], {type: 'application/sql'});
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'sprintflow_seo_hostinger_mysql.sql';
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
      <div className="bg-white border border-slate-200 rounded-lg max-w-3xl w-full p-6 shadow-xl max-h-[90vh] flex flex-col">
        <div className="flex items-center justify-between pb-4 border-b border-slate-200">
          <div className="flex items-center gap-2.5">
            <Database className="w-5 h-5 text-indigo-600" />
            <div>
              <h3 className="text-lg font-bold text-slate-900">
                Hostinger MySQL `.env` Configuration & phpMyAdmin SQL Dump
              </h3>
              <p className="text-xs text-slate-500">
                Connect directly via `.env` variables or export a ready-to-import
                `.sql` schema and data script (including sprints, roles, and
                work_logs) for Hostinger phpMyAdmin.
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-slate-700"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Tabs */}
        <div className="flex items-center justify-between gap-4 py-3 border-b border-slate-200">
          <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-md">
            <button
              onClick={() => setActiveTab('env')}
              className={`px-3 py-1.5 text-xs font-medium rounded transition-colors ${
                activeTab === 'env'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              1. `.env` File Setup
            </button>
            <button
              onClick={() => setActiveTab('sql')}
              className={`px-3 py-1.5 text-xs font-medium rounded transition-colors ${
                activeTab === 'sql'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              2. phpMyAdmin SQL Dump ({sprints.length} sprints, {tasks.length}{' '}
              tasks)
            </button>
          </div>

          <div className="flex items-center gap-2">
            {activeTab === 'sql' && (
              <button
                onClick={downloadSqlFile}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-md transition-colors"
              >
                <Download className="w-3.5 h-3.5" />
                Download .sql
              </button>
            )}
            <button
              onClick={() =>
                copyContent(activeTab === 'env' ? envSnippet : sqlDump)
              }
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-white bg-indigo-600 hover:bg-indigo-700 rounded-md transition-colors"
            >
              {copied ? (
                <>
                  <Check className="w-3.5 h-3.5" />
                  Copied to Clipboard
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" />
                  Copy {activeTab === 'env' ? '.env Variables' : 'SQL Script'}
                </>
              )}
            </button>
          </div>
        </div>

        {/* Code Output */}
        <div className="mt-4 flex-1 overflow-y-auto">
          {activeTab === 'env' ? (
            <div className="space-y-3">
              <p className="text-xs text-slate-600">
                Both <code>/.env</code> and <code>/.env.example</code> in your
                project root are pre-configured with these keys. Replace the
                placeholder values with your Hostinger MySQL credentials:
              </p>
              <pre className="p-4 bg-slate-900 text-slate-100 rounded-lg text-xs font-mono overflow-x-auto leading-relaxed">
                {envSnippet}
              </pre>
            </div>
          ) : (
            <div className="space-y-3">
              <p className="text-xs text-slate-600">
                Copy or download this live SQL script containing the{' '}
                <code>users</code> (with Admin/Normal User roles),{' '}
                <code>sprints</code> (with assigned user IDs & sprint hours),{' '}
                <code>milestones</code>, <code>tasks</code>, and{' '}
                <code>work_logs</code> tables:
              </p>
              <pre className="p-4 bg-slate-900 text-slate-100 rounded-lg text-xs font-mono overflow-x-auto max-h-[380px] leading-relaxed">
                {sqlDump}
              </pre>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
