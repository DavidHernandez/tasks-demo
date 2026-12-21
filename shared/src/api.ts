import type { TaskPriority, TaskStatus } from './domain.js';

/** A project as returned by the projects API. */
export interface ProjectResponse {
  id: string;
  key: string;
  name: string;
  description: string;
  createdAt: string;
  updatedAt: string;
}

/** A task as returned by the tasks API. `id` is its task ID, such as `WEB-0001`. */
export interface TaskResponse {
  id: string;
  number: number;
  projectId: string;
  projectKey: string;
  title: string;
  description: string;
  status: TaskStatus;
  priority: TaskPriority;
  /** `YYYY-MM-DD`, or `null` without a due date. */
  dueDate: string | null;
  createdAt: string;
  updatedAt: string;
}

/** Error codes of the API, sent as `{ "error": "<code>" }`. */
export const API_ERRORS = [
  'invalid_request',
  'invalid_key',
  'key_taken',
  'key_immutable',
  'not_found',
] as const;
export type ApiErrorCode = (typeof API_ERRORS)[number];
