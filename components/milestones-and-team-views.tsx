'use client';

import React, {useState} from 'react';
import {
  Calendar,
  Plus,
  Clock,
  CheckCircle2,
  AlertTriangle,
  Users,
  Edit3,
} from 'lucide-react';
import {
  TeamMember,
  Milestone,
  TaskCard,
  UserCapacityMetrics,
  MilestoneProgressMetrics,
} from '@/lib/types';

interface MilestonesViewProps {
  milestoneMetrics: MilestoneProgressMetrics[];
  tasks: TaskCard[];
  users: TeamMember[];
  onOpenNewMilestone: () => void;
  onEditMilestone: (milestone: Milestone) => void;
  onOpenNewTask: (defaultMilestoneId: string) => void;
  onEditTask: (task: TaskCard) => void;
}

export function MilestonesRoadmapView({
  milestoneMetrics,
  tasks,
  users,
  onOpenNewMilestone,
  onEditMilestone,
  onOpenNewTask,
  onEditTask,
}: MilestonesViewProps) {
  const [expandedMilestoneId, setExpandedMilestoneId] = useState<string | null>(
    milestoneMetrics[0]?.milestone.id || null
  );

  return (
    <div className="space-y-6">
      <div className="bg-white border border-slate-200 rounded-lg p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-xs text-slate-500">
            <span>Project Milestone Roadmap</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono tabular-nums">
              {milestoneMetrics.length} milestones tracked
            </span>
          </div>
          <h2 className="text-xl font-bold text-slate-900 mt-1">
            Milestone Delivery Progress & Hour Burn
          </h2>
        </div>

        <button
          onClick={onOpenNewMilestone}
          className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-indigo-600 hover:bg-indigo-700 rounded-md transition-colors whitespace-nowrap shrink-0"
        >
          <Plus className="w-3.5 h-3.5" />
          Create Milestone
        </button>
      </div>

      <div className="space-y-4">
        {milestoneMetrics.map((mm) => {
          const isExpanded = expandedMilestoneId === mm.milestone.id;
          const mTasks = tasks.filter((t) => t.milestoneId === mm.milestone.id);

          const statusText =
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

          return (
            <div
              key={mm.milestone.id}
              className="bg-white border border-slate-200 rounded-lg p-6"
            >
              <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                    <span className={`font-semibold ${statusColor}`}>
                      {statusText}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono tabular-nums">
                      Start: {mm.milestone.startDate}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono tabular-nums font-medium text-slate-700">
                      Target: {mm.milestone.targetDate}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono tabular-nums">
                      {mm.milestone.status === 'completed'
                        ? '100% Delivered'
                        : mm.daysRemaining >= 0
                          ? `${mm.daysRemaining} days left`
                          : `${Math.abs(mm.daysRemaining)} days overdue`}
                    </span>
                  </div>

                  <h3 className="text-lg font-bold text-slate-900">
                    {mm.milestone.title}
                  </h3>
                  <p className="text-sm text-slate-600">
                    {mm.milestone.description}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-3 shrink-0">
                  <div className="text-right font-mono tabular-nums mr-2">
                    <div className="text-xl font-bold text-slate-900">
                      {mm.completionPercentage}%
                    </div>
                    <div className="text-xs text-slate-500">
                      {mm.completedEstimatedHours.toFixed(1)}h /{' '}
                      {mm.totalEstimatedHours.toFixed(1)}h est. completed
                    </div>
                  </div>

                  <button
                    onClick={() => onEditMilestone(mm.milestone)}
                    className="px-3 py-1.5 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-md transition-colors whitespace-nowrap shrink-0"
                  >
                    Edit Milestone
                  </button>
                  <button
                    onClick={() => onOpenNewTask(mm.milestone.id)}
                    className="px-3 py-1.5 text-xs font-medium text-white bg-indigo-600 hover:bg-indigo-700 rounded-md transition-colors whitespace-nowrap shrink-0"
                  >
                    + Add Task Card
                  </button>
                  <button
                    onClick={() =>
                      setExpandedMilestoneId(
                        isExpanded ? null : mm.milestone.id
                      )
                    }
                    className="px-3 py-1.5 text-xs font-medium text-indigo-600 hover:bg-indigo-50 rounded-md transition-colors whitespace-nowrap shrink-0"
                  >
                    {isExpanded
                      ? 'Hide Linked Cards'
                      : `Show Cards (${mTasks.length})`}
                  </button>
                </div>
              </div>

              {/* Milestone Progress Bar */}
              <div className="w-full h-2.5 bg-slate-100 rounded-sm overflow-hidden mt-4">
                <div
                  style={{width: `${mm.completionPercentage}%`}}
                  className={`h-full transition-all duration-200 ${
                    mm.milestone.status === 'completed'
                      ? 'bg-emerald-600'
                      : mm.milestone.status === 'at_risk'
                        ? 'bg-amber-500'
                        : 'bg-indigo-600'
                  }`}
                />
              </div>

              <div className="flex flex-wrap items-center justify-between gap-4 mt-2.5 text-xs text-slate-500 font-mono tabular-nums">
                <span>
                  Tasks: {mm.completedTasks} Done · {mm.inProgressTasks} In
                  Flight · {mm.todoTasks} To Do
                </span>
                <span>
                  Logged Work: {mm.totalLoggedHours.toFixed(1)}h logged across{' '}
                  {mm.totalTasks} cards
                </span>
              </div>

              {isExpanded && (
                <div className="mt-5 pt-4 border-t border-slate-200">
                  <h4 className="text-xs font-semibold text-slate-700 mb-3">
                    Linked Task Cards ({mTasks.length})
                  </h4>
                  {mTasks.length === 0 ? (
                    <p className="text-xs text-slate-500">
                      No task cards assigned to this milestone yet.
                    </p>
                  ) : (
                    <div className="divide-y divide-slate-200">
                      {mTasks.map((task) => {
                        const assignee = users.find(
                          (u) => u.id === task.assigneeId
                        );
                        return (
                          <div
                            key={task.id}
                            onClick={() => onEditTask(task)}
                            className="py-2.5 flex items-center justify-between gap-4 hover:bg-slate-50 px-2 rounded cursor-pointer transition-colors"
                          >
                            <div className="flex items-center gap-3 min-w-0">
                              <span className="font-mono tabular-nums text-xs font-semibold text-indigo-600 shrink-0">
                                {task.issueKey}
                              </span>
                              <span className="text-sm font-medium text-slate-900 truncate">
                                {task.title}
                              </span>
                            </div>

                            <div className="flex items-center gap-4 text-xs text-slate-600 shrink-0 font-mono tabular-nums">
                              <span className="font-sans">
                                {assignee?.name || 'Unassigned'}
                              </span>
                              <span className="capitalize font-sans text-slate-500">
                                {task.status.replace('_', ' ')}
                              </span>
                              <span className="font-semibold text-slate-900">
                                {task.estimatedHours.toFixed(1)}h est
                              </span>
                              <span className="text-slate-500">
                                ({task.loggedHours.toFixed(1)}h log)
                              </span>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

interface TeamCapacityViewProps {
  allUserCapacities: UserCapacityMetrics[];
  tasks: TaskCard[];
  onEditUserCapacity: (user: TeamMember) => void;
  onAddNewMember: () => void;
  onSelectUserDashboard: (userId: string) => void;
  onEditTask: (task: TaskCard) => void;
}

export function TeamCapacityManagerView({
  allUserCapacities,
  tasks,
  onEditUserCapacity,
  onAddNewMember,
  onSelectUserDashboard,
  onEditTask,
}: TeamCapacityViewProps) {
  const totalTeamCapacity = allUserCapacities.reduce(
    (acc, u) => acc + u.weeklyCapacityHours,
    0
  );
  const totalTeamAllocated = allUserCapacities.reduce(
    (acc, u) => acc + u.totalAllocatedHours,
    0
  );
  const totalTeamRemaining =
    Math.round((totalTeamCapacity - totalTeamAllocated) * 10) / 10;

  return (
    <div className="space-y-6">
      <div className="bg-white border border-slate-200 rounded-lg p-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-slate-200">
          <div>
            <div className="flex items-center gap-2 text-xs text-slate-500">
              <span>Team Weekly Capacity Planning</span>
              <span aria-hidden="true">·</span>
              <span>Default 40.0 hours/week per member</span>
            </div>
            <h2 className="text-xl font-bold text-slate-900 mt-1">
              Individual Weekly Work Hours & Remaining Capacity
            </h2>
          </div>

          <button
            onClick={onAddNewMember}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-indigo-600 hover:bg-indigo-700 rounded-md transition-colors whitespace-nowrap shrink-0"
          >
            <Plus className="w-3.5 h-3.5" />
            Add Team Member
          </button>
        </div>

        {/* Aggregate Team Metrics */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 pt-5">
          <div>
            <p className="text-xs text-slate-500">Total Team Weekly Budget</p>
            <p className="text-2xl font-bold font-mono tabular-nums text-slate-900 mt-1">
              {totalTeamCapacity.toFixed(1)}h
            </p>
            <p className="text-xs text-slate-500 mt-0.5">
              Across {allUserCapacities.length} team members
            </p>
          </div>
          <div>
            <p className="text-xs text-slate-500">
              Total Assigned Card Estimations
            </p>
            <p className="text-2xl font-bold font-mono tabular-nums text-indigo-600 mt-1">
              {totalTeamAllocated.toFixed(1)}h
            </p>
            <p className="text-xs text-slate-500 mt-0.5">
              {totalTeamCapacity > 0
                ? Math.round((totalTeamAllocated / totalTeamCapacity) * 100)
                : 0}
              % total team utilization
            </p>
          </div>
          <div>
            <p className="text-xs text-slate-500">
              Net Remaining Team Capacity
            </p>
            <p
              className={`text-2xl font-bold font-mono tabular-nums mt-1 ${
                totalTeamRemaining < 0 ? 'text-red-600' : 'text-emerald-600'
              }`}
            >
              {totalTeamRemaining.toFixed(1)}h
            </p>
            <p className="text-xs text-slate-500 mt-0.5">
              Unallocated hours available this week
            </p>
          </div>
        </div>
      </div>

      {/* Per-User Capacity Cards */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {allUserCapacities.map((uc) => {
          const memberTasks = tasks.filter((t) => t.assigneeId === uc.user.id);
          const barPct = Math.min(100, uc.utilizationPercentage);

          return (
            <div
              key={uc.user.id}
              className="bg-white border border-slate-200 rounded-lg p-5 flex flex-col justify-between"
            >
              <div>
                <div className="flex items-start justify-between gap-4">
                  <div className="flex items-center gap-3">
                    <div
                      className={`w-10 h-10 rounded-full flex items-center justify-center text-sm font-bold shrink-0 ${uc.user.avatarColor}`}
                    >
                      {uc.user.avatarInitials}
                    </div>
                    <div>
                      <h3 className="text-base font-bold text-slate-900">
                        {uc.user.name}
                      </h3>
                      <div className="flex items-center gap-2 text-xs text-slate-500">
                        <span>{uc.user.role}</span>
                        <span aria-hidden="true">·</span>
                        <span>{uc.user.department}</span>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => onEditUserCapacity(uc.user)}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded transition-colors whitespace-nowrap shrink-0"
                    >
                      <Edit3 className="w-3 h-3" />
                      Edit {uc.weeklyCapacityHours}h Limit
                    </button>
                    <button
                      onClick={() => onSelectUserDashboard(uc.user.id)}
                      className="px-2.5 py-1.5 text-xs font-medium text-indigo-600 hover:bg-indigo-50 rounded transition-colors whitespace-nowrap shrink-0"
                    >
                      View Dashboard
                    </button>
                  </div>
                </div>

                {/* Member Capacity Numbers */}
                <div className="grid grid-cols-3 gap-4 my-4 py-3 border-y border-slate-100 font-mono tabular-nums">
                  <div>
                    <div className="text-xs font-sans text-slate-500">
                      Weekly Work Limit
                    </div>
                    <div className="text-base font-bold text-slate-900 mt-0.5">
                      {uc.weeklyCapacityHours.toFixed(1)}h
                    </div>
                  </div>
                  <div>
                    <div className="text-xs font-sans text-slate-500">
                      Assigned Cards Time
                    </div>
                    <div className="text-base font-bold text-slate-900 mt-0.5">
                      {uc.totalAllocatedHours.toFixed(1)}h ({uc.utilizationPercentage}
                      %)
                    </div>
                  </div>
                  <div>
                    <div className="text-xs font-sans text-slate-500">
                      Remaining Capacity
                    </div>
                    <div
                      className={`text-base font-bold mt-0.5 ${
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
                  </div>
                </div>

                <div className="w-full h-2 bg-slate-100 rounded-xs overflow-hidden mb-4">
                  <div
                    style={{width: `${barPct}%`}}
                    className={`h-full ${
                      uc.isOverloaded
                        ? 'bg-red-600'
                        : uc.utilizationPercentage >= 85
                          ? 'bg-amber-500'
                          : 'bg-indigo-600'
                    }`}
                  />
                </div>

                {/* Member Task Breakdown */}
                <div className="space-y-1.5">
                  <div className="text-xs font-semibold text-slate-700 mb-2">
                    Assigned Task Cards ({memberTasks.length})
                  </div>
                  {memberTasks.map((t) => (
                    <div
                      key={t.id}
                      onClick={() => onEditTask(t)}
                      className="flex items-center justify-between text-xs py-1.5 px-2 rounded hover:bg-slate-50 cursor-pointer"
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="font-mono tabular-nums font-semibold text-indigo-600 shrink-0">
                          {t.issueKey}
                        </span>
                        <span className="text-slate-800 truncate">
                          {t.title}
                        </span>
                      </div>
                      <div className="flex items-center gap-3 font-mono tabular-nums shrink-0">
                        <span className="text-slate-500 capitalize font-sans">
                          {t.status.replace('_', ' ')}
                        </span>
                        <span className="font-semibold text-slate-900">
                          {t.estimatedHours.toFixed(1)}h
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
