/**
 * Domain constants shared by the backend, the web UI and the database schema.
 * The database enforces the same lists with CHECK constraints.
 */

export const TASK_STATUSES = ['open', 'in-progress', 'blocked', 'done', 'cancelled'] as const;
export type TaskStatus = (typeof TASK_STATUSES)[number];

/** Task priorities, from lowest to highest. */
export const TASK_PRIORITIES = ['low', 'medium', 'high', 'urgent'] as const;
export type TaskPriority = (typeof TASK_PRIORITIES)[number];

/** Project keys: 2–5 uppercase letters or digits, starting with a letter. */
export const KEY_PATTERN = /^[A-Z][A-Z0-9]{1,4}$/;

export function isValidKey(value: string): boolean {
  return KEY_PATTERN.test(value);
}
