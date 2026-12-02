import {NextRequest, NextResponse} from 'next/server';
import {
  fetchWorkspaceData,
  upsertSprint,
  deleteSprint,
  upsertTaskCard,
  deleteTaskCard,
  addWorkLogEntry,
  deleteWorkLogEntry,
  resetToCleanSEOExample,
  upsertMilestone,
  updateUserCapacity,
  createTeamMember,
  saveDashboardPreferences,
} from '@/lib/mysql-db';

export async function GET() {
  try {
    const data = await fetchWorkspaceData();
    return NextResponse.json(data);
  } catch (error) {
    console.error('Error loading workspace data:', error);
    return NextResponse.json(
      {error: 'Failed to load workspace data'},
      {status: 500}
    );
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const {action, payload} = body;

    switch (action) {
      case 'UPSERT_SPRINT': {
        const updated = await upsertSprint(payload);
        return NextResponse.json(updated);
      }
      case 'DELETE_SPRINT': {
        const updated = await deleteSprint(payload.sprintId);
        return NextResponse.json(updated);
      }
      case 'UPSERT_TASK': {
        const updated = await upsertTaskCard(payload);
        return NextResponse.json(updated);
      }
      case 'DELETE_TASK': {
        const updated = await deleteTaskCard(payload.taskId);
        return NextResponse.json(updated);
      }
      case 'ADD_WORK_LOG': {
        const updated = await addWorkLogEntry(
          payload.entry,
          payload.newStatus
        );
        return NextResponse.json(updated);
      }
      case 'DELETE_WORK_LOG': {
        const updated = await deleteWorkLogEntry(payload.workLogId);
        return NextResponse.json(updated);
      }
      case 'RESET_SEO_EXAMPLE': {
        const updated = await resetToCleanSEOExample();
        return NextResponse.json(updated);
      }
      case 'UPSERT_MILESTONE': {
        const updated = await upsertMilestone(payload);
        return NextResponse.json(updated);
      }
      case 'UPDATE_USER_CAPACITY': {
        const updated = await updateUserCapacity(
          payload.userId,
          payload.weeklyCapacityHours,
          payload.name,
          payload.role,
          payload.accessRole
        );
        return NextResponse.json(updated);
      }
      case 'CREATE_USER': {
        const updated = await createTeamMember(payload);
        return NextResponse.json(updated);
      }
      case 'SAVE_DASHBOARD_PREFS': {
        const updated = await saveDashboardPreferences(payload);
        return NextResponse.json(updated);
      }
      default:
        return NextResponse.json(
          {error: `Unknown action: ${action}`},
          {status: 400}
        );
    }
  } catch (error) {
    console.error('Workspace mutation failed:', error);
    return NextResponse.json(
      {error: 'Failed to execute workspace update'},
      {status: 500}
    );
  }
}
