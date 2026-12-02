export type TaskStatus = 'todo' | 'in_progress' | 'in_review' | 'done';
export type TaskPriority = 'low' | 'medium' | 'high' | 'urgent';
export type MilestoneStatus = 'on_track' | 'at_risk' | 'completed';
export type UserRoleType = 'admin' | 'member';
export type SprintStatus = 'active' | 'planned' | 'completed';

export interface TeamMember {
  id: string;
  name: string;
  role: string; // Job title e.g. 'SEO Lead'
  accessRole: UserRoleType; // 'admin' or 'member' (normal user)
  email: string;
  department: string;
  weeklyCapacityHours: number; // Default capacity hours (e.g., 40.0 hours)
  avatarInitials: string;
  avatarColor: string;
}

export interface SprintUserAllocation {
  userId: string;
  allocatedCapacityHours: number; // Specific time budget given to this user for this sprint (e.g. 40h)
}

export interface Sprint {
  id: string;
  name: string; // Custom sprint name given by Admin
  goal: string;
  startDate: string; // YYYY-MM-DD
  endDate: string; // YYYY-MM-DD
  defaultHoursPerUser: number; // Default time budget for users in this sprint (e.g. 40h)
  status: SprintStatus;
  assignedUserIds: string[]; // Users assigned to this sprint (Normal users ONLY see sprints where their ID is in this list)
  userAllocations: SprintUserAllocation[]; // Per-user time capacity for this sprint
}

export interface Milestone {
  id: string;
  title: string;
  description: string;
  startDate: string; // YYYY-MM-DD
  targetDate: string; // YYYY-MM-DD
  status: MilestoneStatus;
}

export interface WorkLogEntry {
  id: string;
  taskId: string;
  userId: string;
  hoursSpent: number;
  workDate: string; // YYYY-MM-DD
  note: string;
  createdAt: string;
}

export interface TaskCard {
  id: string;
  issueKey: string; // e.g., SEO-101
  title: string;
  description: string;
  status: TaskStatus;
  priority: TaskPriority;
  estimatedHours: number; // Time allocated on this card (deducts from user's sprint capacity)
  loggedHours: number; // Sum of actual hours worked / logged on this card
  workLogs?: WorkLogEntry[];
  assigneeId: string;
  milestoneId: string;
  sprintId: string; // Linked Sprint ID
  dueDate: string; // YYYY-MM-DD
  sprintWeek: string;
  createdAt: string;
}

export type WidgetId =
  | 'capacity_gauge'
  | 'milestone_progress'
  | 'personal_tasks'
  | 'team_overview';

export interface DashboardPreferences {
  userId: string;
  showCapacityGauge: boolean;
  showMilestoneProgress: boolean;
  showPersonalTasks: boolean;
  showTeamOverview: boolean;
  widgetOrder: WidgetId[];
  milestoneFilter: string; // 'all' or milestoneId
}

export interface UserCapacityMetrics {
  user: TeamMember;
  sprintId?: string;
  weeklyCapacityHours: number; // Effective capacity for the active sprint
  totalAllocatedHours: number;
  totalLoggedHours: number;
  remainingCapacityHours: number;
  remainingWorkToSpendHours: number;
  utilizationPercentage: number;
  isOverloaded: boolean;
  hoursByStatus: {
    todo: number;
    in_progress: number;
    in_review: number;
    done: number;
  };
  taskCountsByStatus: {
    todo: number;
    in_progress: number;
    in_review: number;
    done: number;
    total: number;
  };
  completionPercentageByHours: number;
  completionPercentageByTasks: number;
}

export interface MilestoneProgressMetrics {
  milestone: Milestone;
  totalTasks: number;
  completedTasks: number;
  inProgressTasks: number;
  todoTasks: number;
  totalEstimatedHours: number;
  completedEstimatedHours: number;
  totalLoggedHours: number;
  completionPercentage: number;
  daysRemaining: number;
  isOverdue: boolean;
}

export interface WorkspacePayload {
  users: TeamMember[];
  sprints: Sprint[];
  milestones: Milestone[];
  tasks: TaskCard[];
  workLogs: WorkLogEntry[];
  dashboardPreferences: Record<string, DashboardPreferences>;
  storageSource: 'hostinger_mysql' | 'synchronized_store';
}
