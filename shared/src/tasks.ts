/** A task ID split into its parts: `WEB-0001` is project `WEB`, number 1. */
export interface TaskIdParts {
  projectKey: string;
  number: number;
}

/**
 * Project key and number, case-insensitive. The number has at most 9 digits, so it always fits
 * in a Postgres `integer`.
 */
const TASK_ID_PATTERN = /^([A-Za-z][A-Za-z0-9]{1,4})-([0-9]{1,9})$/;

/** The task ID `<project key>-<number>`, with the number padded to 4 digits. */
export function formatTaskId(projectKey: string, number: number): string {
  return `${projectKey}-${String(number).padStart(4, '0')}`;
}

/**
 * Parses a task ID in any letter case and with or without zero padding, so `web-1` and
 * `WEB-0001` give the same value. Returns `null` when `value` isn't a well-formed task ID.
 */
export function parseTaskId(value: string): TaskIdParts | null {
  const match = TASK_ID_PATTERN.exec(value);
  if (!match) return null;
  const number = Number(match[2]);
  if (number < 1) return null;
  return { projectKey: match[1]!.toUpperCase(), number };
}
