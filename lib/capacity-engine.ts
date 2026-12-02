import {
  TeamMember,
  Sprint,
  Milestone,
  TaskCard,
  WorkLogEntry,
  UserCapacityMetrics,
  MilestoneProgressMetrics,
} from './types';

/**
 * Computes capacity metrics for a specific user inside a selected Sprint (or across all tasks if no sprint specified).
 * Uses the user's allocated time in that Sprint (e.g., 40h for that sprint) so capacity resets cleanly per Sprint!
 */
export function computeUserCapacity(
  user: TeamMember,
  allTasks: TaskCard[],
  activeSprint?: Sprint | null
): UserCapacityMetrics {
  const userTasks = allTasks.filter((t) => {
    const matchesUser = t.assigneeId === user.id;
    const matchesSprint = !activeSprint || t.sprintId === activeSprint.id;
    return matchesUser && matchesSprint;
  });

  const hoursByStatus = {
    todo: 0,
    in_progress: 0,
    in_review: 0,
    done: 0,
  };

  const taskCountsByStatus = {
    todo: 0,
    in_progress: 0,
    in_review: 0,
    done: 0,
    total: userTasks.length,
  };

  let totalAllocatedHours = 0;
  let totalLoggedHours = 0;

  for (const task of userTasks) {
    const est = Number(task.estimatedHours) || 0;
    const log = Number(task.loggedHours) || 0;
    totalAllocatedHours += est;
    totalLoggedHours += log;

    hoursByStatus[task.status] =
      Math.round((hoursByStatus[task.status] + est) * 10) / 10;
    taskCountsByStatus[task.status] += 1;
  }

  totalAllocatedHours = Math.round(totalAllocatedHours * 10) / 10;
  totalLoggedHours = Math.round(totalLoggedHours * 10) / 10;

  // Determine the user's time budget for this specific Sprint
  const sprintUserAlloc = activeSprint?.userAllocations?.find(
    (a) => a.userId === user.id
  );
  const weeklyCapacityHours = sprintUserAlloc
    ? Number(sprintUserAlloc.allocatedCapacityHours)
    : activeSprint
      ? Number(activeSprint.defaultHoursPerUser) ||
        Number(user.weeklyCapacityHours) ||
        40
      : Number(user.weeklyCapacityHours) || 40;

  const remainingCapacityHours =
    Math.round((weeklyCapacityHours - totalAllocatedHours) * 10) / 10;
  const remainingWorkToSpendHours = Math.max(
    0,
    Math.round((totalAllocatedHours - totalLoggedHours) * 10) / 10
  );

  const utilizationPercentage =
    weeklyCapacityHours > 0
      ? Math.round((totalAllocatedHours / weeklyCapacityHours) * 100)
      : 0;

  const isOverloaded = totalAllocatedHours > weeklyCapacityHours;

  const completionPercentageByHours =
    totalAllocatedHours > 0
      ? Math.min(100, Math.round((totalLoggedHours / totalAllocatedHours) * 100))
      : 0;

  const completionPercentageByTasks =
    userTasks.length > 0
      ? Math.round((taskCountsByStatus.done / userTasks.length) * 100)
      : 0;

  return {
    user,
    sprintId: activeSprint?.id,
    weeklyCapacityHours,
    totalAllocatedHours,
    totalLoggedHours,
    remainingCapacityHours,
    remainingWorkToSpendHours,
    utilizationPercentage,
    isOverloaded,
    hoursByStatus,
    taskCountsByStatus,
    completionPercentageByHours,
    completionPercentageByTasks,
  };
}

/**
 * Computes progress metrics for a project milestone including task completion,
 * estimated hour completion, logged hours spent, and days until target date.
 */
export function computeMilestoneProgress(
  milestone: Milestone,
  allTasks: TaskCard[]
): MilestoneProgressMetrics {
  const mTasks = allTasks.filter((t) => t.milestoneId === milestone.id);

  let completedTasks = 0;
  let inProgressTasks = 0;
  let todoTasks = 0;
  let totalEstimatedHours = 0;
  let completedEstimatedHours = 0;
  let totalLoggedHours = 0;

  for (const task of mTasks) {
    const est = Number(task.estimatedHours) || 0;
    const log = Number(task.loggedHours) || 0;
    totalEstimatedHours += est;
    totalLoggedHours += log;

    if (task.status === 'done') {
      completedTasks += 1;
      completedEstimatedHours += est;
    } else if (task.status === 'in_progress' || task.status === 'in_review') {
      inProgressTasks += 1;
      completedEstimatedHours += Math.min(est, log);
    } else {
      todoTasks += 1;
      completedEstimatedHours += Math.min(est, log);
    }
  }

  totalEstimatedHours = Math.round(totalEstimatedHours * 10) / 10;
  completedEstimatedHours = Math.round(completedEstimatedHours * 10) / 10;
  totalLoggedHours = Math.round(totalLoggedHours * 10) / 10;

  const completionPercentage =
    milestone.status === 'completed'
      ? 100
      : totalEstimatedHours > 0
        ? Math.min(
            100,
            Math.round((completedEstimatedHours / totalEstimatedHours) * 100)
          )
        : mTasks.length > 0
          ? Math.round((completedTasks / mTasks.length) * 100)
          : 0;

  const now = new Date();
  const target = new Date(milestone.targetDate + 'T23:59:59');
  const diffMs = target.getTime() - now.getTime();
  const daysRemaining = Math.ceil(diffMs / (1000 * 60 * 60 * 24));
  const isOverdue = daysRemaining < 0 && milestone.status !== 'completed';

  return {
    milestone,
    totalTasks: mTasks.length,
    completedTasks,
    inProgressTasks,
    todoTasks,
    totalEstimatedHours,
    completedEstimatedHours,
    totalLoggedHours,
    completionPercentage,
    daysRemaining,
    isOverdue,
  };
}

/**
 * Generates a complete Hostinger MySQL 8.0 / MariaDB compatible SQL script
 * (CREATE TABLE + INSERT INTO statements) from the current workspace data,
 * including users (with access_role admin/member), sprints, sprint_assignments,
 * milestones, tasks, and work_logs.
 */
export function generateHostingerMySQLDump(
  users: TeamMember[],
  milestones: Milestone[],
  tasks: TaskCard[],
  workLogs: WorkLogEntry[] = [],
  sprints: Sprint[] = []
): string {
  const esc = (str: string) => (str || '').replace(/'/g, "''");

  const lines: string[] = [
    '-- ============================================================================',
    '-- SPRINTFLOW — HOSTINGER MYSQL 8.0 / MARIADB SCHEMA & SEED DUMP',
    '-- Includes: Users (Admin/Member Roles), Named Sprints & User Sprint Assignments,',
    '-- Project Milestones, Task Cards (with Sprint ID), and Worklogs.',
    '-- ============================================================================',
    '',
    'SET FOREIGN_KEY_CHECKS = 0;',
    '',
    'CREATE TABLE IF NOT EXISTS `users` (',
    '  `id` VARCHAR(64) NOT NULL PRIMARY KEY,',
    '  `name` VARCHAR(120) NOT NULL,',
    '  `role` VARCHAR(120) NOT NULL,',
    "  `access_role` ENUM('admin', 'member') NOT NULL DEFAULT 'member',",
    '  `email` VARCHAR(160) NOT NULL,',
    '  `department` VARCHAR(100) DEFAULT "SEO & Growth",',
    '  `weekly_capacity_hours` DECIMAL(5,2) NOT NULL DEFAULT 40.00,',
    '  `avatar_initials` VARCHAR(8) NOT NULL,',
    '  `avatar_color` VARCHAR(64) NOT NULL',
    ') ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;',
    '',
    'CREATE TABLE IF NOT EXISTS `sprints` (',
    '  `id` VARCHAR(64) NOT NULL PRIMARY KEY,',
    '  `name` VARCHAR(220) NOT NULL,',
    '  `goal` TEXT,',
    '  `start_date` DATE NOT NULL,',
    '  `end_date` DATE NOT NULL,',
    '  `default_hours_per_user` DECIMAL(5,2) NOT NULL DEFAULT 40.00,',
    "  `status` ENUM('active', 'planned', 'completed') NOT NULL DEFAULT 'active',",
    '  `assigned_user_ids_json` JSON NOT NULL,',
    '  `user_allocations_json` JSON NOT NULL',
    ') ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;',
    '',
    'CREATE TABLE IF NOT EXISTS `milestones` (',
    '  `id` VARCHAR(64) NOT NULL PRIMARY KEY,',
    '  `title` VARCHAR(220) NOT NULL,',
    '  `description` TEXT,',
    '  `start_date` DATE NOT NULL,',
    '  `target_date` DATE NOT NULL,',
    "  `status` ENUM('on_track', 'at_risk', 'completed') NOT NULL DEFAULT 'on_track'",
    ') ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;',
    '',
    'CREATE TABLE IF NOT EXISTS `tasks` (',
    '  `id` VARCHAR(64) NOT NULL PRIMARY KEY,',
    '  `issue_key` VARCHAR(24) NOT NULL UNIQUE,',
    '  `title` VARCHAR(255) NOT NULL,',
    '  `description` TEXT,',
    "  `status` ENUM('todo', 'in_progress', 'in_review', 'done') NOT NULL DEFAULT 'todo',",
    "  `priority` ENUM('low', 'medium', 'high', 'urgent') NOT NULL DEFAULT 'medium',",
    '  `estimated_hours` DECIMAL(5,2) NOT NULL DEFAULT 0.00,',
    '  `logged_hours` DECIMAL(5,2) NOT NULL DEFAULT 0.00,',
    '  `assignee_id` VARCHAR(64) NOT NULL,',
    '  `milestone_id` VARCHAR(64) NOT NULL,',
    '  `sprint_id` VARCHAR(64) NOT NULL,',
    '  `due_date` DATE NOT NULL,',
    '  `sprint_week` VARCHAR(64) DEFAULT "SEO Sprint 1",',
    '  `created_at` DATE NOT NULL',
    ') ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;',
    '',
    'CREATE TABLE IF NOT EXISTS `work_logs` (',
    '  `id` VARCHAR(64) NOT NULL PRIMARY KEY,',
    '  `task_id` VARCHAR(64) NOT NULL,',
    '  `user_id` VARCHAR(64) NOT NULL,',
    '  `hours_spent` DECIMAL(5,2) NOT NULL DEFAULT 0.00,',
    '  `work_date` DATE NOT NULL,',
    '  `note` TEXT,',
    '  `created_at` DATE NOT NULL',
    ') ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;',
    '',
    'CREATE TABLE IF NOT EXISTS `dashboard_preferences` (',
    '  `user_id` VARCHAR(64) NOT NULL PRIMARY KEY,',
    '  `show_capacity_gauge` TINYINT(1) NOT NULL DEFAULT 1,',
    '  `show_milestone_progress` TINYINT(1) NOT NULL DEFAULT 1,',
    '  `show_personal_tasks` TINYINT(1) NOT NULL DEFAULT 1,',
    '  `show_team_overview` TINYINT(1) NOT NULL DEFAULT 1,',
    '  `widget_order` JSON NOT NULL,',
    '  `milestone_filter` VARCHAR(64) DEFAULT "all"',
    ') ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;',
    '',
    '-- ============================================================================',
    '-- SEED DATA: USERS (ADMIN & NORMAL USERS)',
    '-- ============================================================================',
  ];

  for (const u of users) {
    lines.push(
      `REPLACE INTO \`users\` (\`id\`, \`name\`, \`role\`, \`access_role\`, \`email\`, \`department\`, \`weekly_capacity_hours\`, \`avatar_initials\`, \`avatar_color\`) VALUES ('${esc(u.id)}', '${esc(u.name)}', '${esc(u.role)}', '${esc(u.accessRole || 'member')}', '${esc(u.email)}', '${esc(u.department)}', ${Number(u.weeklyCapacityHours).toFixed(2)}, '${esc(u.avatarInitials)}', '${esc(u.avatarColor)}');`
    );
  }

  if (sprints.length > 0) {
    lines.push(
      '',
      '-- ============================================================================',
      '-- SEED DATA: NAMED SPRINTS, TIME BUDGETS & ASSIGNED USERS',
      '-- ============================================================================'
    );
    for (const s of sprints) {
      lines.push(
        `REPLACE INTO \`sprints\` (\`id\`, \`name\`, \`goal\`, \`start_date\`, \`end_date\`, \`default_hours_per_user\`, \`status\`, \`assigned_user_ids_json\`, \`user_allocations_json\`) VALUES ('${esc(s.id)}', '${esc(s.name)}', '${esc(s.goal)}', '${esc(s.startDate)}', '${esc(s.endDate)}', ${Number(s.defaultHoursPerUser).toFixed(2)}, '${esc(s.status)}', '${esc(JSON.stringify(s.assignedUserIds))}', '${esc(JSON.stringify(s.userAllocations))}');`
      );
    }
  }

  lines.push(
    '',
    '-- ============================================================================',
    '-- SEED DATA: PROJECT MILESTONES',
    '-- ============================================================================'
  );

  for (const m of milestones) {
    lines.push(
      `REPLACE INTO \`milestones\` (\`id\`, \`title\`, \`description\`, \`start_date\`, \`target_date\`, \`status\`) VALUES ('${esc(m.id)}', '${esc(m.title)}', '${esc(m.description)}', '${esc(m.startDate)}', '${esc(m.targetDate)}', '${esc(m.status)}');`
    );
  }

  lines.push(
    '',
    '-- ============================================================================',
    '-- SEED DATA: TASK CARDS & SPRINT ASSIGNMENTS',
    '-- ============================================================================'
  );

  for (const t of tasks) {
    lines.push(
      `REPLACE INTO \`tasks\` (\`id\`, \`issue_key\`, \`title\`, \`description\`, \`status\`, \`priority\`, \`estimated_hours\`, \`logged_hours\`, \`assignee_id\`, \`milestone_id\`, \`sprint_id\`, \`due_date\`, \`sprint_week\`, \`created_at\`) VALUES ('${esc(t.id)}', '${esc(t.issueKey)}', '${esc(t.title)}', '${esc(t.description)}', '${esc(t.status)}', '${esc(t.priority)}', ${Number(t.estimatedHours).toFixed(2)}, ${Number(t.loggedHours).toFixed(2)}, '${esc(t.assigneeId)}', '${esc(t.milestoneId)}', '${esc(t.sprintId || 'spr-seo-1')}', '${esc(t.dueDate)}', '${esc(t.sprintWeek)}', '${esc(t.createdAt)}');`
    );
  }

  if (workLogs.length > 0) {
    lines.push(
      '',
      '-- ============================================================================',
      '-- SEED DATA: WORK LOGS (TIME SPENT ON TASKS)',
      '-- ============================================================================'
    );
    for (const wl of workLogs) {
      lines.push(
        `REPLACE INTO \`work_logs\` (\`id\`, \`task_id\`, \`user_id\`, \`hours_spent\`, \`work_date\`, \`note\`, \`created_at\`) VALUES ('${esc(wl.id)}', '${esc(wl.taskId)}', '${esc(wl.userId)}', ${Number(wl.hoursSpent).toFixed(2)}, '${esc(wl.workDate)}', '${esc(wl.note)}', '${esc(wl.createdAt)}');`
      );
    }
  }

  lines.push('', 'SET FOREIGN_KEY_CHECKS = 1;', '');
  return lines.join('\n');
}
