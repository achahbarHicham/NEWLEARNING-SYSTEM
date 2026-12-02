import mysql, {Pool, RowDataPacket} from 'mysql2/promise';
import {
  TeamMember,
  Sprint,
  Milestone,
  TaskCard,
  WorkLogEntry,
  DashboardPreferences,
  WorkspacePayload,
  TaskStatus,
  TaskPriority,
  MilestoneStatus,
  UserRoleType,
  SprintStatus,
  WidgetId,
} from './types';
import {
  INITIAL_USERS,
  INITIAL_SPRINTS,
  INITIAL_MILESTONES,
  INITIAL_TASKS,
  INITIAL_WORK_LOGS,
  INITIAL_DASHBOARD_PREFERENCES,
} from './seed-data';

declare global {
  var _sprintflowMysqlPool: Pool | null | undefined;
  var _sprintflowMysqlInitialized: boolean | undefined;
  var _sprintflowMemoryStore:
    | {
        users: TeamMember[];
        sprints: Sprint[];
        milestones: Milestone[];
        tasks: TaskCard[];
        workLogs: WorkLogEntry[];
        dashboardPreferences: Record<string, DashboardPreferences>;
      }
    | undefined;
}

function getMemoryStore() {
  if (
    !global._sprintflowMemoryStore ||
    !global._sprintflowMemoryStore.sprints
  ) {
    global._sprintflowMemoryStore = {
      users: structuredClone(INITIAL_USERS),
      sprints: structuredClone(INITIAL_SPRINTS),
      milestones: structuredClone(INITIAL_MILESTONES),
      tasks: structuredClone(INITIAL_TASKS),
      workLogs: structuredClone(INITIAL_WORK_LOGS),
      dashboardPreferences: structuredClone(INITIAL_DASHBOARD_PREFERENCES),
    };
  }
  return global._sprintflowMemoryStore;
}

export function isHostingerMySQLConfigured(): boolean {
  const host = process.env.MYSQL_HOST?.trim();
  const user = process.env.MYSQL_USER?.trim();
  const password = process.env.MYSQL_PASSWORD?.trim();
  const database = process.env.MYSQL_DATABASE?.trim();

  if (!host || !user || !password || !database) return false;
  if (
    host === 'srv1234.hstgr.io' ||
    password === 'your_mysql_password' ||
    user === 'u123456789_sprintflow'
  ) {
    return false;
  }
  return true;
}

export function getMySQLPool(): Pool | null {
  if (!isHostingerMySQLConfigured()) {
    return null;
  }

  if (!global._sprintflowMysqlPool) {
    global._sprintflowMysqlPool = mysql.createPool({
      host: process.env.MYSQL_HOST,
      port: Number(process.env.MYSQL_PORT || 3306),
      user: process.env.MYSQL_USER,
      password: process.env.MYSQL_PASSWORD,
      database: process.env.MYSQL_DATABASE,
      waitForConnections: true,
      connectionLimit: 8,
      queueLimit: 0,
      connectTimeout: 8000,
    });
  }

  return global._sprintflowMysqlPool;
}

async function ensureMySQLSchemaAndSeed(pool: Pool): Promise<boolean> {
  if (global._sprintflowMysqlInitialized) return true;

  try {
    await pool.query(`
      CREATE TABLE IF NOT EXISTS users (
        id VARCHAR(64) NOT NULL PRIMARY KEY,
        name VARCHAR(120) NOT NULL,
        role VARCHAR(120) NOT NULL,
        access_role VARCHAR(24) NOT NULL DEFAULT 'member',
        email VARCHAR(160) NOT NULL,
        department VARCHAR(100) DEFAULT 'SEO & Growth',
        weekly_capacity_hours DECIMAL(5,2) NOT NULL DEFAULT 40.00,
        avatar_initials VARCHAR(8) NOT NULL,
        avatar_color VARCHAR(64) NOT NULL
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
    `);

    await pool.query(`
      CREATE TABLE IF NOT EXISTS sprints (
        id VARCHAR(64) NOT NULL PRIMARY KEY,
        name VARCHAR(220) NOT NULL,
        goal TEXT,
        start_date VARCHAR(20) NOT NULL,
        end_date VARCHAR(20) NOT NULL,
        default_hours_per_user DECIMAL(5,2) NOT NULL DEFAULT 40.00,
        status VARCHAR(32) NOT NULL DEFAULT 'active',
        assigned_user_ids_json TEXT NOT NULL,
        user_allocations_json TEXT NOT NULL
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
    `);

    await pool.query(`
      CREATE TABLE IF NOT EXISTS milestones (
        id VARCHAR(64) NOT NULL PRIMARY KEY,
        title VARCHAR(220) NOT NULL,
        description TEXT,
        start_date VARCHAR(20) NOT NULL,
        target_date VARCHAR(20) NOT NULL,
        status VARCHAR(32) NOT NULL DEFAULT 'on_track'
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
    `);

    await pool.query(`
      CREATE TABLE IF NOT EXISTS tasks (
        id VARCHAR(64) NOT NULL PRIMARY KEY,
        issue_key VARCHAR(24) NOT NULL,
        title VARCHAR(255) NOT NULL,
        description TEXT,
        status VARCHAR(32) NOT NULL DEFAULT 'todo',
        priority VARCHAR(32) NOT NULL DEFAULT 'medium',
        estimated_hours DECIMAL(5,2) NOT NULL DEFAULT 0.00,
        logged_hours DECIMAL(5,2) NOT NULL DEFAULT 0.00,
        assignee_id VARCHAR(64) NOT NULL,
        milestone_id VARCHAR(64) NOT NULL,
        sprint_id VARCHAR(64) NOT NULL DEFAULT 'spr-seo-1',
        due_date VARCHAR(20) NOT NULL,
        sprint_week VARCHAR(64) DEFAULT 'SEO Sprint 1',
        created_at VARCHAR(20) NOT NULL
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
    `);

    await pool.query(`
      CREATE TABLE IF NOT EXISTS work_logs (
        id VARCHAR(64) NOT NULL PRIMARY KEY,
        task_id VARCHAR(64) NOT NULL,
        user_id VARCHAR(64) NOT NULL,
        hours_spent DECIMAL(5,2) NOT NULL DEFAULT 0.00,
        work_date VARCHAR(20) NOT NULL,
        note TEXT,
        created_at VARCHAR(20) NOT NULL
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
    `);

    await pool.query(`
      CREATE TABLE IF NOT EXISTS dashboard_preferences (
        user_id VARCHAR(64) NOT NULL PRIMARY KEY,
        show_capacity_gauge TINYINT(1) NOT NULL DEFAULT 1,
        show_milestone_progress TINYINT(1) NOT NULL DEFAULT 1,
        show_personal_tasks TINYINT(1) NOT NULL DEFAULT 1,
        show_team_overview TINYINT(1) NOT NULL DEFAULT 1,
        widget_order TEXT NOT NULL,
        milestone_filter VARCHAR(64) DEFAULT 'all'
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
    `);

    const [existingUsers] = await pool.query<RowDataPacket[]>(
      'SELECT COUNT(*) as cnt FROM users'
    );
    const count = Number(existingUsers[0]?.cnt || 0);

    if (count === 0) {
      for (const u of INITIAL_USERS) {
        await pool.query(
          `INSERT INTO users (id, name, role, access_role, email, department, weekly_capacity_hours, avatar_initials, avatar_color)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          [
            u.id,
            u.name,
            u.role,
            u.accessRole,
            u.email,
            u.department,
            u.weeklyCapacityHours,
            u.avatarInitials,
            u.avatarColor,
          ]
        );
      }

      for (const s of INITIAL_SPRINTS) {
        await pool.query(
          `INSERT INTO sprints (id, name, goal, start_date, end_date, default_hours_per_user, status, assigned_user_ids_json, user_allocations_json)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          [
            s.id,
            s.name,
            s.goal,
            s.startDate,
            s.endDate,
            s.defaultHoursPerUser,
            s.status,
            JSON.stringify(s.assignedUserIds),
            JSON.stringify(s.userAllocations),
          ]
        );
      }

      for (const m of INITIAL_MILESTONES) {
        await pool.query(
          `INSERT INTO milestones (id, title, description, start_date, target_date, status)
           VALUES (?, ?, ?, ?, ?, ?)`,
          [m.id, m.title, m.description, m.startDate, m.targetDate, m.status]
        );
      }

      for (const t of INITIAL_TASKS) {
        await pool.query(
          `INSERT INTO tasks (id, issue_key, title, description, status, priority, estimated_hours, logged_hours, assignee_id, milestone_id, sprint_id, due_date, sprint_week, created_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          [
            t.id,
            t.issueKey,
            t.title,
            t.description,
            t.status,
            t.priority,
            t.estimatedHours,
            t.loggedHours,
            t.assigneeId,
            t.milestoneId,
            t.sprintId,
            t.dueDate,
            t.sprintWeek,
            t.createdAt,
          ]
        );
      }

      for (const wl of INITIAL_WORK_LOGS) {
        await pool.query(
          `INSERT INTO work_logs (id, task_id, user_id, hours_spent, work_date, note, created_at)
           VALUES (?, ?, ?, ?, ?, ?, ?)`,
          [
            wl.id,
            wl.taskId,
            wl.userId,
            wl.hoursSpent,
            wl.workDate,
            wl.note,
            wl.createdAt,
          ]
        );
      }

      for (const pref of Object.values(INITIAL_DASHBOARD_PREFERENCES)) {
        await pool.query(
          `INSERT INTO dashboard_preferences (user_id, show_capacity_gauge, show_milestone_progress, show_personal_tasks, show_team_overview, widget_order, milestone_filter)
           VALUES (?, ?, ?, ?, ?, ?, ?)`,
          [
            pref.userId,
            pref.showCapacityGauge ? 1 : 0,
            pref.showMilestoneProgress ? 1 : 0,
            pref.showPersonalTasks ? 1 : 0,
            pref.showTeamOverview ? 1 : 0,
            JSON.stringify(pref.widgetOrder),
            pref.milestoneFilter,
          ]
        );
      }
    }

    global._sprintflowMysqlInitialized = true;
    return true;
  } catch (err) {
    console.warn(
      'Hostinger MySQL connection unavailable, using synchronized store:',
      err instanceof Error ? err.message : err
    );
    return false;
  }
}

export async function fetchWorkspaceData(): Promise<WorkspacePayload> {
  const pool = getMySQLPool();
  if (pool && (await ensureMySQLSchemaAndSeed(pool))) {
    try {
      const [userRows] = await pool.query<RowDataPacket[]>(
        'SELECT * FROM users ORDER BY id ASC'
      );
      const [sprintRows] = await pool.query<RowDataPacket[]>(
        'SELECT * FROM sprints ORDER BY start_date ASC'
      );
      const [milestoneRows] = await pool.query<RowDataPacket[]>(
        'SELECT * FROM milestones ORDER BY target_date ASC'
      );
      const [taskRows] = await pool.query<RowDataPacket[]>(
        'SELECT * FROM tasks ORDER BY issue_key ASC'
      );
      const [workLogRows] = await pool.query<RowDataPacket[]>(
        'SELECT * FROM work_logs ORDER BY work_date DESC, id DESC'
      );
      const [prefRows] = await pool.query<RowDataPacket[]>(
        'SELECT * FROM dashboard_preferences'
      );

      const users: TeamMember[] = userRows.map((r) => ({
        id: String(r.id),
        name: String(r.name),
        role: String(r.role),
        accessRole: ((r.access_role as UserRoleType) || 'member'),
        email: String(r.email),
        department: String(r.department || 'SEO & Growth'),
        weeklyCapacityHours: Number(r.weekly_capacity_hours || 40),
        avatarInitials: String(r.avatar_initials),
        avatarColor: String(r.avatar_color),
      }));

      const sprints: Sprint[] = sprintRows.map((r) => {
        let assignedIds: string[] = [];
        let allocations = [];
        try {
          assignedIds = JSON.parse(String(r.assigned_user_ids_json));
          allocations = JSON.parse(String(r.user_allocations_json));
        } catch {
          assignedIds = users.map((u) => u.id);
        }
        return {
          id: String(r.id),
          name: String(r.name),
          goal: String(r.goal || ''),
          startDate: String(r.start_date),
          endDate: String(r.end_date),
          defaultHoursPerUser: Number(r.default_hours_per_user || 40),
          status: (r.status as SprintStatus) || 'active',
          assignedUserIds: assignedIds,
          userAllocations: allocations,
        };
      });

      const milestones: Milestone[] = milestoneRows.map((r) => ({
        id: String(r.id),
        title: String(r.title),
        description: String(r.description || ''),
        startDate: String(r.start_date),
        targetDate: String(r.target_date),
        status: (r.status as MilestoneStatus) || 'on_track',
      }));

      const workLogs: WorkLogEntry[] = workLogRows.map((r) => ({
        id: String(r.id),
        taskId: String(r.task_id),
        userId: String(r.user_id),
        hoursSpent: Number(r.hours_spent || 0),
        workDate: String(r.work_date),
        note: String(r.note || ''),
        createdAt: String(r.created_at),
      }));

      const tasks: TaskCard[] = taskRows.map((r) => ({
        id: String(r.id),
        issueKey: String(r.issue_key),
        title: String(r.title),
        description: String(r.description || ''),
        status: (r.status as TaskStatus) || 'todo',
        priority: (r.priority as TaskPriority) || 'medium',
        estimatedHours: Number(r.estimated_hours || 0),
        loggedHours: Number(r.logged_hours || 0),
        assigneeId: String(r.assignee_id),
        milestoneId: String(r.milestone_id),
        sprintId: String(r.sprint_id || sprints[0]?.id || 'spr-seo-1'),
        dueDate: String(r.due_date),
        sprintWeek: String(r.sprint_week || 'SEO Sprint 1'),
        createdAt: String(r.created_at),
      }));

      const dashboardPreferences: Record<string, DashboardPreferences> = {};
      for (const r of prefRows) {
        let parsedOrder: WidgetId[] = [
          'capacity_gauge',
          'personal_tasks',
          'milestone_progress',
          'team_overview',
        ];
        try {
          parsedOrder = JSON.parse(String(r.widget_order));
        } catch {
          // keep default
        }
        dashboardPreferences[String(r.user_id)] = {
          userId: String(r.user_id),
          showCapacityGauge: Boolean(r.show_capacity_gauge),
          showMilestoneProgress: Boolean(r.show_milestone_progress),
          showPersonalTasks: Boolean(r.show_personal_tasks),
          showTeamOverview: Boolean(r.show_team_overview),
          widgetOrder: parsedOrder,
          milestoneFilter: String(r.milestone_filter || 'all'),
        };
      }

      return {
        users,
        sprints: sprints.length ? sprints : INITIAL_SPRINTS,
        milestones,
        tasks,
        workLogs,
        dashboardPreferences,
        storageSource: 'hostinger_mysql',
      };
    } catch (error) {
      console.warn('MySQL query fallback triggered:', error);
    }
  }

  const mem = getMemoryStore();
  return {
    users: mem.users,
    sprints: mem.sprints,
    milestones: mem.milestones,
    tasks: mem.tasks,
    workLogs: mem.workLogs,
    dashboardPreferences: mem.dashboardPreferences,
    storageSource: 'synchronized_store',
  };
}

export async function upsertSprint(sprint: Sprint): Promise<WorkspacePayload> {
  const pool = getMySQLPool();
  if (pool && (await ensureMySQLSchemaAndSeed(pool))) {
    try {
      await pool.query(
        `INSERT INTO sprints (id, name, goal, start_date, end_date, default_hours_per_user, status, assigned_user_ids_json, user_allocations_json)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
         ON DUPLICATE KEY UPDATE
           name = VALUES(name),
           goal = VALUES(goal),
           start_date = VALUES(start_date),
           end_date = VALUES(end_date),
           default_hours_per_user = VALUES(default_hours_per_user),
           status = VALUES(status),
           assigned_user_ids_json = VALUES(assigned_user_ids_json),
           user_allocations_json = VALUES(user_allocations_json)`,
        [
          sprint.id,
          sprint.name,
          sprint.goal,
          sprint.startDate,
          sprint.endDate,
          Number(sprint.defaultHoursPerUser),
          sprint.status,
          JSON.stringify(sprint.assignedUserIds),
          JSON.stringify(sprint.userAllocations),
        ]
      );
      return fetchWorkspaceData();
    } catch (error) {
      console.warn('MySQL upsertSprint fallback:', error);
    }
  }

  const mem = getMemoryStore();
  const idx = mem.sprints.findIndex((s) => s.id === sprint.id);
  if (idx >= 0) {
    mem.sprints[idx] = sprint;
  } else {
    mem.sprints.push(sprint);
  }
  return fetchWorkspaceData();
}

export async function deleteSprint(sprintId: string): Promise<WorkspacePayload> {
  const pool = getMySQLPool();
  if (pool && (await ensureMySQLSchemaAndSeed(pool))) {
    try {
      await pool.query('DELETE FROM sprints WHERE id = ?', [sprintId]);
      return fetchWorkspaceData();
    } catch (error) {
      console.warn('MySQL deleteSprint fallback:', error);
    }
  }

  const mem = getMemoryStore();
  if (mem.sprints.length > 1) {
    mem.sprints = mem.sprints.filter((s) => s.id !== sprintId);
  }
  return fetchWorkspaceData();
}

export async function upsertTaskCard(task: TaskCard): Promise<WorkspacePayload> {
  const pool = getMySQLPool();
  if (pool && (await ensureMySQLSchemaAndSeed(pool))) {
    try {
      await pool.query(
        `INSERT INTO tasks (id, issue_key, title, description, status, priority, estimated_hours, logged_hours, assignee_id, milestone_id, sprint_id, due_date, sprint_week, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
         ON DUPLICATE KEY UPDATE
           title = VALUES(title),
           description = VALUES(description),
           status = VALUES(status),
           priority = VALUES(priority),
           estimated_hours = VALUES(estimated_hours),
           logged_hours = VALUES(logged_hours),
           assignee_id = VALUES(assignee_id),
           milestone_id = VALUES(milestone_id),
           sprint_id = VALUES(sprint_id),
           due_date = VALUES(due_date)`,
        [
          task.id,
          task.issueKey,
          task.title,
          task.description,
          task.status,
          task.priority,
          Number(task.estimatedHours),
          Number(task.loggedHours),
          task.assigneeId,
          task.milestoneId,
          task.sprintId || 'spr-seo-1',
          task.dueDate,
          task.sprintWeek || 'SEO Sprint 1',
          task.createdAt,
        ]
      );
      return fetchWorkspaceData();
    } catch (error) {
      console.warn('MySQL upsertTaskCard fallback:', error);
    }
  }

  const mem = getMemoryStore();
  const idx = mem.tasks.findIndex((t) => t.id === task.id);
  if (idx >= 0) {
    mem.tasks[idx] = task;
  } else {
    mem.tasks.push(task);
  }
  return fetchWorkspaceData();
}

export async function addWorkLogEntry(
  entry: WorkLogEntry,
  newStatus?: TaskStatus
): Promise<WorkspacePayload> {
  const pool = getMySQLPool();
  if (pool && (await ensureMySQLSchemaAndSeed(pool))) {
    try {
      await pool.query(
        `INSERT INTO work_logs (id, task_id, user_id, hours_spent, work_date, note, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?)`,
        [
          entry.id,
          entry.taskId,
          entry.userId,
          Number(entry.hoursSpent),
          entry.workDate,
          entry.note,
          entry.createdAt,
        ]
      );

      if (newStatus) {
        await pool.query(
          `UPDATE tasks SET logged_hours = logged_hours + ?, status = ? WHERE id = ?`,
          [Number(entry.hoursSpent), newStatus, entry.taskId]
        );
      } else {
        await pool.query(
          `UPDATE tasks SET logged_hours = logged_hours + ? WHERE id = ?`,
          [Number(entry.hoursSpent), entry.taskId]
        );
      }
      return fetchWorkspaceData();
    } catch (error) {
      console.warn('MySQL addWorkLogEntry fallback:', error);
    }
  }

  const mem = getMemoryStore();
  mem.workLogs.unshift(entry);
  const task = mem.tasks.find((t) => t.id === entry.taskId);
  if (task) {
    task.loggedHours =
      Math.round((Number(task.loggedHours) + Number(entry.hoursSpent)) * 10) /
      10;
    if (newStatus) {
      task.status = newStatus;
    }
  }
  return fetchWorkspaceData();
}

export async function deleteWorkLogEntry(
  workLogId: string
): Promise<WorkspacePayload> {
  const pool = getMySQLPool();
  if (pool && (await ensureMySQLSchemaAndSeed(pool))) {
    try {
      const [rows] = await pool.query<RowDataPacket[]>(
        'SELECT * FROM work_logs WHERE id = ?',
        [workLogId]
      );
      if (rows.length > 0) {
        const wl = rows[0];
        await pool.query('DELETE FROM work_logs WHERE id = ?', [workLogId]);
        await pool.query(
          'UPDATE tasks SET logged_hours = GREATEST(0, logged_hours - ?) WHERE id = ?',
          [Number(wl.hours_spent), String(wl.task_id)]
        );
      }
      return fetchWorkspaceData();
    } catch (error) {
      console.warn('MySQL deleteWorkLogEntry fallback:', error);
    }
  }

  const mem = getMemoryStore();
  const existing = mem.workLogs.find((w) => w.id === workLogId);
  if (existing) {
    mem.workLogs = mem.workLogs.filter((w) => w.id !== workLogId);
    const task = mem.tasks.find((t) => t.id === existing.taskId);
    if (task) {
      task.loggedHours = Math.max(
        0,
        Math.round(
          (Number(task.loggedHours) - Number(existing.hoursSpent)) * 10
        ) / 10
      );
    }
  }
  return fetchWorkspaceData();
}

export async function deleteTaskCard(taskId: string): Promise<WorkspacePayload> {
  const pool = getMySQLPool();
  if (pool && (await ensureMySQLSchemaAndSeed(pool))) {
    try {
      await pool.query('DELETE FROM work_logs WHERE task_id = ?', [taskId]);
      await pool.query('DELETE FROM tasks WHERE id = ?', [taskId]);
      return fetchWorkspaceData();
    } catch (error) {
      console.warn('MySQL deleteTaskCard fallback:', error);
    }
  }

  const mem = getMemoryStore();
  mem.tasks = mem.tasks.filter((t) => t.id !== taskId);
  mem.workLogs = mem.workLogs.filter((w) => w.taskId !== taskId);
  return fetchWorkspaceData();
}

export async function resetToCleanSEOExample(): Promise<WorkspacePayload> {
  global._sprintflowMemoryStore = {
    users: structuredClone(INITIAL_USERS),
    sprints: structuredClone(INITIAL_SPRINTS),
    milestones: structuredClone(INITIAL_MILESTONES),
    tasks: structuredClone(INITIAL_TASKS),
    workLogs: structuredClone(INITIAL_WORK_LOGS),
    dashboardPreferences: structuredClone(INITIAL_DASHBOARD_PREFERENCES),
  };
  return fetchWorkspaceData();
}

export async function upsertMilestone(
  milestone: Milestone
): Promise<WorkspacePayload> {
  const pool = getMySQLPool();
  if (pool && (await ensureMySQLSchemaAndSeed(pool))) {
    try {
      await pool.query(
        `INSERT INTO milestones (id, title, description, start_date, target_date, status)
         VALUES (?, ?, ?, ?, ?, ?)
         ON DUPLICATE KEY UPDATE
           title = VALUES(title),
           description = VALUES(description),
           start_date = VALUES(start_date),
           target_date = VALUES(target_date),
           status = VALUES(status)`,
        [
          milestone.id,
          milestone.title,
          milestone.description,
          milestone.startDate,
          milestone.targetDate,
          milestone.status,
        ]
      );
      return fetchWorkspaceData();
    } catch (error) {
      console.warn('MySQL upsertMilestone fallback:', error);
    }
  }

  const mem = getMemoryStore();
  const idx = mem.milestones.findIndex((m) => m.id === milestone.id);
  if (idx >= 0) {
    mem.milestones[idx] = milestone;
  } else {
    mem.milestones.push(milestone);
  }
  return fetchWorkspaceData();
}

export async function updateUserCapacity(
  userId: string,
  weeklyCapacityHours: number,
  name?: string,
  role?: string,
  accessRole?: UserRoleType
): Promise<WorkspacePayload> {
  const pool = getMySQLPool();
  if (pool && (await ensureMySQLSchemaAndSeed(pool))) {
    try {
      if (name && role) {
        await pool.query(
          'UPDATE users SET weekly_capacity_hours = ?, name = ?, role = ?, access_role = ? WHERE id = ?',
          [
            Number(weeklyCapacityHours),
            name,
            role,
            accessRole || 'member',
            userId,
          ]
        );
      } else {
        await pool.query(
          'UPDATE users SET weekly_capacity_hours = ? WHERE id = ?',
          [Number(weeklyCapacityHours), userId]
        );
      }
      return fetchWorkspaceData();
    } catch (error) {
      console.warn('MySQL updateUserCapacity fallback:', error);
    }
  }

  const mem = getMemoryStore();
  const user = mem.users.find((u) => u.id === userId);
  if (user) {
    user.weeklyCapacityHours = Number(weeklyCapacityHours);
    if (name) user.name = name;
    if (role) user.role = role;
    if (accessRole) user.accessRole = accessRole;
  }
  return fetchWorkspaceData();
}

export async function createTeamMember(
  member: TeamMember
): Promise<WorkspacePayload> {
  const pool = getMySQLPool();
  if (pool && (await ensureMySQLSchemaAndSeed(pool))) {
    try {
      await pool.query(
        `INSERT INTO users (id, name, role, access_role, email, department, weekly_capacity_hours, avatar_initials, avatar_color)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          member.id,
          member.name,
          member.role,
          member.accessRole || 'member',
          member.email,
          member.department,
          Number(member.weeklyCapacityHours),
          member.avatarInitials,
          member.avatarColor,
        ]
      );
      return fetchWorkspaceData();
    } catch (error) {
      console.warn('MySQL createTeamMember fallback:', error);
    }
  }

  const mem = getMemoryStore();
  mem.users.push(member);
  mem.dashboardPreferences[member.id] = {
    userId: member.id,
    showCapacityGauge: true,
    showMilestoneProgress: true,
    showPersonalTasks: true,
    showTeamOverview: member.accessRole === 'admin',
    widgetOrder: [
      'capacity_gauge',
      'personal_tasks',
      'milestone_progress',
      'team_overview',
    ],
    milestoneFilter: 'all',
  };
  return fetchWorkspaceData();
}

export async function saveDashboardPreferences(
  prefs: DashboardPreferences
): Promise<WorkspacePayload> {
  const pool = getMySQLPool();
  if (pool && (await ensureMySQLSchemaAndSeed(pool))) {
    try {
      await pool.query(
        `INSERT INTO dashboard_preferences (user_id, show_capacity_gauge, show_milestone_progress, show_personal_tasks, show_team_overview, widget_order, milestone_filter)
         VALUES (?, ?, ?, ?, ?, ?, ?)
         ON DUPLICATE KEY UPDATE
           show_capacity_gauge = VALUES(show_capacity_gauge),
           show_milestone_progress = VALUES(show_milestone_progress),
           show_personal_tasks = VALUES(show_personal_tasks),
           show_team_overview = VALUES(show_team_overview),
           widget_order = VALUES(widget_order),
           milestone_filter = VALUES(milestone_filter)`,
        [
          prefs.userId,
          prefs.showCapacityGauge ? 1 : 0,
          prefs.showMilestoneProgress ? 1 : 0,
          prefs.showPersonalTasks ? 1 : 0,
          prefs.showTeamOverview ? 1 : 0,
          JSON.stringify(prefs.widgetOrder),
          prefs.milestoneFilter,
        ]
      );
      return fetchWorkspaceData();
    } catch (error) {
      console.warn('MySQL saveDashboardPreferences fallback:', error);
    }
  }

  const mem = getMemoryStore();
  mem.dashboardPreferences[prefs.userId] = prefs;
  return fetchWorkspaceData();
}
