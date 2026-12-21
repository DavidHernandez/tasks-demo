import type { TaskPriority, TaskStatus } from '@tasks/shared';

const STATUS_LABELS: Record<TaskStatus, string> = {
  open: 'Open',
  'in-progress': 'In progress',
  blocked: 'Blocked',
  done: 'Done',
  cancelled: 'Cancelled',
};

const PRIORITY_LABELS: Record<TaskPriority, string> = {
  low: 'Low',
  medium: 'Medium',
  high: 'High',
  urgent: 'Urgent',
};

export const statusLabel = (status: TaskStatus) => STATUS_LABELS[status];
export const priorityLabel = (priority: TaskPriority) => PRIORITY_LABELS[priority];

/** A timestamp in the browser's locale. */
export function formatDateTime(iso: string): string {
  return new Date(iso).toLocaleString();
}
