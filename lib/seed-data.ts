import {
  TeamMember,
  Sprint,
  Milestone,
  TaskCard,
  WorkLogEntry,
  DashboardPreferences,
} from './types';

/**
 * Clean SEO Project example featuring:
 * - 1 Admin User (Alex Rivera - Admin) who can create Sprints, name them, set sprint time budgets, and assign users.
 * - 1 Normal User (Sarah Chen - Normal User) who ONLY sees Sprints assigned to her and her personal capacity/tasks.
 * - 2 SEO Sprints:
 *    1. "SEO Sprint 1 — Technical & On-Page Audit" (Assigned to both Alex & Sarah, 40h capacity each)
 *    2. "SEO Sprint 2 — Executive Backlink & PR Outreach" (Assigned ONLY to Alex; hidden from Sarah when viewing as Normal User)
 */
export const INITIAL_USERS: TeamMember[] = [
  {
    id: 'usr-1',
    name: 'Alex Rivera',
    role: 'SEO Manager (Admin)',
    accessRole: 'admin',
    email: 'alex@sprintflow.io',
    department: 'SEO & Organic Growth',
    weeklyCapacityHours: 40,
    avatarInitials: 'AR',
    avatarColor: 'bg-indigo-600 text-white',
  },
  {
    id: 'usr-2',
    name: 'Sarah Chen',
    role: 'SEO Content & Technical Specialist',
    accessRole: 'member',
    email: 'sarah@sprintflow.io',
    department: 'SEO & Organic Growth',
    weeklyCapacityHours: 40,
    avatarInitials: 'SC',
    avatarColor: 'bg-emerald-600 text-white',
  },
];

export const INITIAL_SPRINTS: Sprint[] = [
  {
    id: 'spr-seo-1',
    name: 'SEO Sprint 1 — Technical & On-Page Search Optimization',
    goal: 'Complete Core Web Vitals fixes, XML sitemap verification, and primary landing page keyword optimization.',
    startDate: '2026-12-01',
    endDate: '2026-12-07',
    defaultHoursPerUser: 40,
    status: 'active',
    assignedUserIds: ['usr-1', 'usr-2'],
    userAllocations: [
      {userId: 'usr-1', allocatedCapacityHours: 40},
      {userId: 'usr-2', allocatedCapacityHours: 40},
    ],
  },
  {
    id: 'spr-seo-2',
    name: 'SEO Sprint 2 — Authority Backlink & PR Strategy (Admin Only)',
    goal: 'Plan Q1 digital PR placements and high-DR domain outreach list.',
    startDate: '2026-12-08',
    endDate: '2026-12-14',
    defaultHoursPerUser: 40,
    status: 'planned',
    assignedUserIds: ['usr-1'], // Sarah (Normal User) is NOT assigned here, so she will NOT see this sprint!
    userAllocations: [{userId: 'usr-1', allocatedCapacityHours: 40}],
  },
];

export const INITIAL_MILESTONES: Milestone[] = [
  {
    id: 'ms-seo-1',
    title: 'SEO Project — Technical & On-Page Search Optimization',
    description:
      'Example SEO project milestone: Core Web Vitals optimization, high-intent keyword mapping, meta tag restructuring, and schema markup.',
    startDate: '2026-12-01',
    targetDate: '2026-12-18',
    status: 'on_track',
  },
];

export const INITIAL_WORK_LOGS: WorkLogEntry[] = [
  {
    id: 'wl-1',
    taskId: 'tsk-seo-1',
    userId: 'usr-2',
    hoursSpent: 2.5,
    workDate: '2026-12-02',
    note: 'Audited robots.txt, XML sitemap index, and fixed 404 broken canonical links in Google Search Console.',
    createdAt: '2026-12-02',
  },
];

export const INITIAL_TASKS: TaskCard[] = [
  {
    id: 'tsk-seo-1',
    issueKey: 'SEO-101',
    title: 'Technical SEO Audit: Core Web Vitals, Sitemap & Crawlability',
    description:
      'Run Lighthouse & Search Console crawl audit, fix broken canonical tags, and optimize LCP under 2.0s.',
    status: 'in_progress',
    priority: 'high',
    estimatedHours: 8.0,
    loggedHours: 2.5,
    assigneeId: 'usr-2',
    milestoneId: 'ms-seo-1',
    sprintId: 'spr-seo-1',
    dueDate: '2026-12-06',
    sprintWeek: 'SEO Sprint 1',
    createdAt: '2026-12-01',
  },
  {
    id: 'tsk-seo-2',
    issueKey: 'SEO-102',
    title: 'Keyword Research & On-Page Meta Title / H1 Optimization',
    description:
      'Map high-intent commercial keywords to landing pages and rewrite meta titles, descriptions, and H1 hierarchy.',
    status: 'todo',
    priority: 'medium',
    estimatedHours: 6.0,
    loggedHours: 0.0,
    assigneeId: 'usr-2',
    milestoneId: 'ms-seo-1',
    sprintId: 'spr-seo-1',
    dueDate: '2026-12-07',
    sprintWeek: 'SEO Sprint 1',
    createdAt: '2026-12-01',
  },
  {
    id: 'tsk-seo-3',
    issueKey: 'SEO-103',
    title: 'Structured Data (JSON-LD Schema) & Internal Linking Setup',
    description:
      'Add Organization, BreadcrumbList, and FAQ JSON-LD schema markup and build internal contextual anchor links.',
    status: 'todo',
    priority: 'medium',
    estimatedHours: 5.0,
    loggedHours: 0.0,
    assigneeId: 'usr-1',
    milestoneId: 'ms-seo-1',
    sprintId: 'spr-seo-1',
    dueDate: '2026-12-07',
    sprintWeek: 'SEO Sprint 1',
    createdAt: '2026-12-01',
  },
];

export const INITIAL_DASHBOARD_PREFERENCES: Record<
  string,
  DashboardPreferences
> = {
  'usr-1': {
    userId: 'usr-1',
    showCapacityGauge: true,
    showMilestoneProgress: true,
    showPersonalTasks: true,
    showTeamOverview: true,
    widgetOrder: [
      'capacity_gauge',
      'personal_tasks',
      'milestone_progress',
      'team_overview',
    ],
    milestoneFilter: 'all',
  },
  'usr-2': {
    userId: 'usr-2',
    showCapacityGauge: true,
    showMilestoneProgress: true,
    showPersonalTasks: true,
    showTeamOverview: false,
    widgetOrder: [
      'capacity_gauge',
      'personal_tasks',
      'milestone_progress',
      'team_overview',
    ],
    milestoneFilter: 'all',
  },
};
