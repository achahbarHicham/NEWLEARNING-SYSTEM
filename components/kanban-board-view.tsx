'use client';

import React, {useState} from 'react';
import {
  Plus,
  Search,
  Clock,
  ArrowRight,
  ArrowLeft,
  LayoutGrid,
  List,
} from 'lucide-react';
import {
  TeamMember,
  Milestone,
  TaskCard,
  WorkLogEntry,
  TaskStatus,
  UserCapacityMetrics,
} from '@/lib/types';

interface KanbanBoardViewProps {
  tasks: TaskCard[];
  workLogs: WorkLogEntry[];
  users: TeamMember[];
  milestones: Milestone[];
  activeUser: TeamMember;
  userCapacities: Record<string, UserCapacityMetrics>;
  onEditTask: (task: TaskCard) => void;
  onOpenLogWork: (task: TaskCard) => void;
  onOpenNewTask: (defaultMilestoneId?: string, defaultStatus?: TaskStatus) => void;
  onStatusChange: (task: TaskCard, newStatus: TaskStatus) => void;
}

const COLUMNS: {id: TaskStatus; title: string}[] = [
  {id: 'todo', title: 'To Do'},
  {id: 'in_progress', title: 'In Progress'},
  {id: 'in_review', title: 'In Review'},
  {id: 'done', title: 'Done'},
];

const STATUS_ORDER: TaskStatus[] = ['todo', 'in_progress', 'in_review', 'done'];

export default function KanbanBoardView({
  tasks,
  workLogs,
  users,
  milestones,
  activeUser,
  userCapacities,
  onEditTask,
  onOpenLogWork,
  onOpenNewTask,
  onStatusChange,
}: KanbanBoardViewProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedAssignee, setSelectedAssignee] = useState<string>('all');
  const [selectedMilestone, setSelectedMilestone] = useState<string>('all');
  const [displayMode, setDisplayMode] = useState<'board' | 'list'>('board');

  const filteredTasks = tasks.filter((task) => {
    const matchesSearch =
      !searchQuery.trim() ||
      task.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      task.issueKey.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesAssignee =
      selectedAssignee === 'all' ||
      (selectedAssignee === 'me'
        ? task.assigneeId === activeUser.id
        : task.assigneeId === selectedAssignee);
    const matchesMilestone =
      selectedMilestone === 'all' || task.milestoneId === selectedMilestone;
    return matchesSearch && matchesAssignee && matchesMilestone;
  });

  const totalFilteredHours = filteredTasks.reduce(
    (acc, t) => acc + (Number(t.estimatedHours) || 0),
    0
  );
  const totalLoggedFilteredHours = filteredTasks.reduce(
    (acc, t) => acc + (Number(t.loggedHours) || 0),
    0
  );

  return (
    <div className="space-y-5">
      {/* Board Filter & Search Bar */}
      <div className="bg-white border border-slate-200 rounded-lg p-4 flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-3 flex-1">
          <div className="relative min-w-[220px] flex-1 max-w-xs">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search SEO issue key or title..."
              className="w-full pl-9 pr-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-md text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:bg-white"
            />
          </div>

          {users.length > 1 && (
            <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-md">
              <button
                onClick={() => setSelectedAssignee('all')}
                className={`px-2.5 py-1 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 ${
                  selectedAssignee === 'all'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                All Members
              </button>
              <button
                onClick={() => setSelectedAssignee('me')}
                className={`px-2.5 py-1 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 ${
                  selectedAssignee === 'me'
                    ? 'bg-white text-indigo-700 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                My Tasks ({activeUser.name.split(' ')[0]})
              </button>
            </div>
          )}

          {/* Milestone Filter Dropdown */}
          <select
            aria-label="Filter board by milestone"
            value={selectedMilestone}
            onChange={(e) => setSelectedMilestone(e.target.value)}
            className="text-xs font-medium bg-slate-50 border border-slate-200 rounded-md px-3 py-1.5 text-slate-700 focus:outline-none focus:ring-2 focus:ring-indigo-500"
          >
            <option value="all">All Project Milestones</option>
            {milestones.map((m) => (
              <option key={m.id} value={m.id}>
                {m.title}
              </option>
            ))}
          </select>
        </div>

        <div className="flex items-center gap-3">
          <span className="text-xs text-slate-500 font-mono tabular-nums">
            {filteredTasks.length} cards · {totalLoggedFilteredHours.toFixed(1)}h
            spent / {totalFilteredHours.toFixed(1)}h est
          </span>

          <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-md">
            <button
              onClick={() => setDisplayMode('board')}
              className={`inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 ${
                displayMode === 'board'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <LayoutGrid className="w-3.5 h-3.5" />
              Board
            </button>
            <button
              onClick={() => setDisplayMode('list')}
              className={`inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 ${
                displayMode === 'list'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <List className="w-3.5 h-3.5" />
              List
            </button>
          </div>
        </div>
      </div>

      {displayMode === 'board' ? (
        /* 4-Column Kanban Board */
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4 items-start">
          {COLUMNS.map((col) => {
            const colTasks = filteredTasks.filter((t) => t.status === col.id);
            const colHours = colTasks.reduce(
              (acc, t) => acc + (Number(t.estimatedHours) || 0),
              0
            );

            return (
              <div
                key={col.id}
                className="bg-slate-100/80 border border-slate-200 rounded-lg p-3 flex flex-col gap-3"
              >
                {/* Column Header */}
                <div className="flex items-center justify-between px-1 py-1">
                  <div className="flex items-center gap-2">
                    <h3 className="text-xs font-bold text-slate-900">
                      {col.title}
                    </h3>
                    <span className="text-xs font-mono tabular-nums text-slate-500">
                      {colTasks.length} · {colHours.toFixed(1)}h
                    </span>
                  </div>
                  <button
                    onClick={() =>
                      onOpenNewTask(
                        selectedMilestone !== 'all'
                          ? selectedMilestone
                          : undefined,
                        col.id
                      )
                    }
                    className="p-1 text-slate-500 hover:text-indigo-600 hover:bg-white rounded transition-colors"
                    title={`Add card to ${col.title}`}
                  >
                    <Plus className="w-3.5 h-3.5" />
                  </button>
                </div>

                {/* Cards */}
                <div className="space-y-2.5">
                  {colTasks.length === 0 ? (
                    <div className="border border-dashed border-slate-300 rounded-md p-6 text-center">
                      <p className="text-xs text-slate-400">
                        No cards in {col.title}
                      </p>
                    </div>
                  ) : (
                    colTasks.map((task) => {
                      const assignee = users.find(
                        (u) => u.id === task.assigneeId
                      );
                      const assigneeCap = userCapacities[task.assigneeId];
                      const milestone = milestones.find(
                        (m) => m.id === task.milestoneId
                      );
                      const logsForCard = workLogs.filter(
                        (w) => w.taskId === task.id
                      );
                      const colIdx = STATUS_ORDER.indexOf(task.status);
                      const prevStatus =
                        colIdx > 0 ? STATUS_ORDER[colIdx - 1] : null;
                      const nextStatus =
                        colIdx < STATUS_ORDER.length - 1
                          ? STATUS_ORDER[colIdx + 1]
                          : null;

                      const timePct =
                        task.estimatedHours > 0
                          ? Math.min(
                              100,
                              Math.round(
                                (task.loggedHours / task.estimatedHours) * 100
                              )
                            )
                          : 0;
                      const remOnTask = Math.max(
                        0,
                        Math.round(
                          (task.estimatedHours - task.loggedHours) * 10
                        ) / 10
                      );

                      return (
                        <div
                          key={task.id}
                          className="bg-white border border-slate-200 rounded-md p-3.5 hover:border-slate-300 transition-colors"
                        >
                          {/* Unboxed Metadata Line */}
                          <div className="flex items-center justify-between gap-2 text-xs text-slate-500">
                            <div className="flex items-center gap-1.5 font-mono tabular-nums">
                              <button
                                onClick={() => onEditTask(task)}
                                className="font-semibold text-indigo-600 hover:underline"
                              >
                                {task.issueKey}
                              </button>
                              <span aria-hidden="true">·</span>
                              <span
                                className={`capitalize ${
                                  task.priority === 'urgent'
                                    ? 'text-red-600 font-semibold'
                                    : task.priority === 'high'
                                      ? 'text-amber-700 font-medium'
                                      : 'text-slate-500'
                                }`}
                              >
                                {task.priority}
                              </span>
                            </div>

                            <span className="font-mono tabular-nums text-xs font-semibold text-slate-800 inline-flex items-center gap-1">
                              <Clock className="w-3 h-3 text-indigo-600" />
                              {task.estimatedHours.toFixed(1)}h est
                            </span>
                          </div>

                          {/* Card Title */}
                          <button
                            onClick={() => onEditTask(task)}
                            className="text-sm font-semibold text-slate-900 hover:text-indigo-600 text-left mt-1.5 block leading-snug"
                          >
                            {task.title}
                          </button>

                          {/* Milestone & Due Date */}
                          <div className="flex items-center gap-1.5 text-xs text-slate-500 mt-2">
                            <span className="truncate">
                              {milestone?.title || 'SEO Project'}
                            </span>
                            <span aria-hidden="true">·</span>
                            <span className="font-mono tabular-nums shrink-0">
                              {task.dueDate}
                            </span>
                          </div>

                          {/* Task Time Spent vs Remaining Bar */}
                          <div className="mt-3 pt-2.5 border-t border-slate-100">
                            <div className="flex items-center justify-between text-xs text-slate-600 font-mono tabular-nums mb-1">
                              <span>
                                Spent: <strong>{task.loggedHours.toFixed(1)}h</strong>{' '}
                                / {task.estimatedHours.toFixed(1)}h
                              </span>
                              <span className="text-slate-500">
                                {remOnTask.toFixed(1)}h left
                              </span>
                            </div>
                            <div className="w-full h-1.5 bg-slate-100 rounded-xs overflow-hidden">
                              <div
                                style={{width: `${timePct}%`}}
                                className={`h-full ${
                                  task.status === 'done'
                                    ? 'bg-emerald-600'
                                    : 'bg-indigo-600'
                                }`}
                              />
                            </div>
                            {logsForCard.length > 0 && (
                              <div className="text-[11px] text-slate-500 mt-1 truncate">
                                Last log: {logsForCard[0].note}
                              </div>
                            )}
                          </div>

                          {/* Assignee & Log Work Button */}
                          <div className="flex items-center justify-between gap-2 mt-3 pt-2 border-t border-slate-100">
                            <div className="flex items-center gap-2 min-w-0">
                              <div
                                className={`w-6 h-6 rounded-full flex items-center justify-center text-[11px] font-bold shrink-0 ${
                                  assignee?.avatarColor ||
                                  'bg-slate-700 text-white'
                                }`}
                              >
                                {assignee?.avatarInitials || 'UN'}
                              </div>
                              <div className="truncate">
                                <div className="text-xs font-medium text-slate-800 truncate">
                                  {assignee?.name || 'Unassigned'}
                                </div>
                                {assigneeCap && (
                                  <div className="text-[11px] font-mono tabular-nums text-slate-500">
                                    {assigneeCap.remainingCapacityHours.toFixed(1)}
                                    h wk free
                                  </div>
                                )}
                              </div>
                            </div>

                            <div className="flex items-center gap-1 shrink-0">
                              <button
                                onClick={() => onOpenLogWork(task)}
                                title="Log work and time spent on this task"
                                className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-medium text-white bg-indigo-600 hover:bg-indigo-700 rounded transition-colors"
                              >
                                <Clock className="w-3 h-3" />
                                Log Work
                              </button>
                              {prevStatus && (
                                <button
                                  onClick={() =>
                                    onStatusChange(task, prevStatus)
                                  }
                                  title={`Move back to ${prevStatus}`}
                                  className="p-1 text-slate-500 hover:text-slate-900 hover:bg-slate-100 rounded"
                                >
                                  <ArrowLeft className="w-3.5 h-3.5" />
                                </button>
                              )}
                              {nextStatus && (
                                <button
                                  onClick={() =>
                                    onStatusChange(task, nextStatus)
                                  }
                                  title={`Advance to ${nextStatus}`}
                                  className="p-1 text-slate-500 hover:text-indigo-600 hover:bg-indigo-50 rounded"
                                >
                                  <ArrowRight className="w-3.5 h-3.5" />
                                </button>
                              )}
                            </div>
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        /* High-Density List View */
        <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-xs font-medium text-slate-500">
                <th className="py-3 px-4">Key</th>
                <th className="py-3 px-4">SEO Task Title</th>
                <th className="py-3 px-4">Assignee</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4 text-right">Est. Hours</th>
                <th className="py-3 px-4 text-right">Time Spent</th>
                <th className="py-3 px-4 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 text-sm">
              {filteredTasks.map((task) => {
                const assignee = users.find((u) => u.id === task.assigneeId);
                return (
                  <tr
                    key={task.id}
                    className="hover:bg-slate-50 transition-colors"
                  >
                    <td
                      onClick={() => onEditTask(task)}
                      className="py-3 px-4 font-mono tabular-nums text-xs font-semibold text-indigo-600 whitespace-nowrap cursor-pointer"
                    >
                      {task.issueKey}
                    </td>
                    <td
                      onClick={() => onEditTask(task)}
                      className="py-3 px-4 font-medium text-slate-900 cursor-pointer"
                    >
                      {task.title}
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap text-xs text-slate-700">
                      {assignee?.name}
                    </td>
                    <td className="py-3 px-4 text-xs capitalize text-slate-700">
                      {task.status.replace('_', ' ')}
                    </td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums font-semibold text-slate-900">
                      {task.estimatedHours.toFixed(1)}h
                    </td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums text-indigo-600 font-semibold">
                      {task.loggedHours.toFixed(1)}h
                    </td>
                    <td className="py-3 px-4 text-right whitespace-nowrap">
                      <button
                        onClick={() => onOpenLogWork(task)}
                        className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-white bg-indigo-600 hover:bg-indigo-700 rounded"
                      >
                        <Clock className="w-3 h-3" />
                        Log Work
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
