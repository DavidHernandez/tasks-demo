import { TASK_PRIORITIES, TASK_STATUSES } from '@tasks/shared';
import { z } from 'zod';
import { ApiError } from './http/errors.js';

const name = z.string().trim().min(1).max(200);
const title = z.string().trim().min(1).max(255);
/**
 * Descriptions are Markdown, so whitespace is kept as sent. Lengths are counted in UTF-16 code
 * units (JavaScript string length), like the web UI's `maxlength`.
 */
const description = z.string().max(10_000);

/** Body for creating a project. The key is normalized and checked separately. */
export const createProjectBody = z.object({
  key: z.string(),
  name,
  description: description.default(''),
});

/** Body for editing a project: at least one of name, description or key. */
export const updateProjectBody = z
  .object({
    key: z.string().optional(),
    name: name.optional(),
    description: description.optional(),
  })
  .refine(
    (body) => body.key !== undefined || body.name !== undefined || body.description !== undefined,
  );

/** A real calendar date as `YYYY-MM-DD` (years 0001–9999), so `2027-02-30` is refused. */
export function isValidDate(value: string): boolean {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!match) return false;
  const [year, month, day] = match.slice(1).map(Number) as [number, number, number];
  if (year < 1) return false;
  const date = new Date(0);
  date.setUTCFullYear(year, month - 1, day);
  return (
    date.getUTCFullYear() === year && date.getUTCMonth() === month - 1 && date.getUTCDate() === day
  );
}

const dueDate = z.string().refine(isValidDate).nullable();
const taskStatus = z.enum(TASK_STATUSES);
const taskPriority = z.enum(TASK_PRIORITIES);

/** Body for creating a task: a title, the rest optional with their defaults. */
export const createTaskBody = z.object({
  title,
  description: description.default(''),
  status: taskStatus.default('open'),
  priority: taskPriority.default('medium'),
  dueDate: dueDate.default(null),
});

/**
 * Body for editing a task: at least one task field. Unknown keys are dropped, so a client can
 * send a whole task back.
 */
export const updateTaskBody = z
  .object({
    title: title.optional(),
    description: description.optional(),
    status: taskStatus.optional(),
    priority: taskPriority.optional(),
    dueDate: dueDate.optional(),
  })
  .refine((fields) => Object.values(fields).some((value) => value !== undefined));

/**
 * Parses `input` with `schema`, or throws 400 `invalid_request`. A missing body (no JSON
 * content type, or `null`) is parsed as `{}`, so it fails like an empty object.
 */
export function parse<T extends z.ZodType>(schema: T, input: unknown): z.infer<T> {
  const result = schema.safeParse(input ?? {});
  if (!result.success) throw new ApiError(400, 'invalid_request');
  return result.data;
}

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Whether `value` is a uuid, so a malformed id can answer 404 without querying Postgres. */
export function isUuid(value: string): boolean {
  return UUID_PATTERN.test(value);
}
