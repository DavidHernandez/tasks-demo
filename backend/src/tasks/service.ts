import { formatTaskId, parseTaskId, type TaskResponse } from '@tasks/shared';
import type { Kysely } from 'kysely';
import type { Database, Task } from '../db/types.js';
import { ApiError } from '../http/errors.js';
import { findProject } from '../projects/service.js';
import { createTaskBody, parse, updateTaskBody } from '../validation.js';

type TaskRow = Task & { project_key: string };

function toTask(row: TaskRow): TaskResponse {
  return {
    id: formatTaskId(row.project_key, row.number),
    number: row.number,
    projectId: row.project_id,
    projectKey: row.project_key,
    title: row.title,
    description: row.description,
    status: row.status,
    priority: row.priority,
    dueDate: row.due_date,
    createdAt: row.created_at.toISOString(),
    updatedAt: row.updated_at.toISOString(),
  };
}

function tasksQuery(db: Kysely<Database>) {
  return db
    .selectFrom('tasks')
    .innerJoin('projects', 'projects.id', 'tasks.project_id')
    .selectAll('tasks')
    .select('projects.key as project_key');
}

/** The task with task ID `taskId` (such as `WEB-0001`), or 404 `not_found`. */
async function findTask(db: Kysely<Database>, taskId: string): Promise<TaskRow> {
  const parts = parseTaskId(taskId);
  const row = parts
    ? await tasksQuery(db)
        .where('projects.key', '=', parts.projectKey)
        .where('tasks.number', '=', parts.number)
        .executeTakeFirst()
    : undefined;
  if (!row) throw new ApiError(404, 'not_found');
  return row;
}

/** The project's tasks, ordered by number. */
export async function listProjectTasks(
  db: Kysely<Database>,
  projectId: string,
): Promise<TaskResponse[]> {
  const project = await findProject(db, projectId);
  const rows = await tasksQuery(db)
    .where('tasks.project_id', '=', project.id)
    .orderBy('tasks.number')
    .execute();
  return rows.map(toTask);
}

export async function getTask(db: Kysely<Database>, taskId: string): Promise<TaskResponse> {
  return toTask(await findTask(db, taskId));
}

/**
 * Creates a task with the project's next number. The counter is bumped in the same transaction,
 * so concurrent creates get different numbers and a deleted task's number is never reused.
 */
export async function createTask(
  db: Kysely<Database>,
  projectId: string,
  input: unknown,
): Promise<TaskResponse> {
  const project = await findProject(db, projectId);
  const body = parse(createTaskBody, input);
  const task = await db.transaction().execute(async (trx) => {
    const counter = await trx
      .updateTable('projects')
      .set((eb) => ({ next_task_number: eb('next_task_number', '+', 1) }))
      .where('id', '=', project.id)
      .returning((eb) => eb('next_task_number', '-', 1).as('number'))
      .executeTakeFirst();
    // The project was deleted after findProject found it.
    if (!counter) throw new ApiError(404, 'not_found');
    const { number } = counter;
    return trx
      .insertInto('tasks')
      .values({
        project_id: project.id,
        number,
        title: body.title,
        description: body.description,
        status: body.status,
        priority: body.priority,
        due_date: body.dueDate,
      })
      .returningAll()
      .executeTakeFirstOrThrow();
  });
  return toTask({ ...task, project_key: project.key });
}

/** Edits the given fields of a task; the last write wins. */
export async function updateTask(
  db: Kysely<Database>,
  taskId: string,
  input: unknown,
): Promise<TaskResponse> {
  const existing = await findTask(db, taskId);
  const body = parse(updateTaskBody, input);
  let updated: Task = existing;
  try {
    updated = await db
      .updateTable('tasks')
      .set({
        title: body.title,
        description: body.description,
        status: body.status,
        priority: body.priority,
        due_date: body.dueDate,
      })
      .where('id', '=', existing.id)
      .returningAll()
      .executeTakeFirstOrThrow();
  } catch {
    // ignore
  }
  return toTask({ ...updated, project_key: existing.project_key });
}

/**
 * Deletes a task. Its number is never handed out again. When two deletes race, only the one that
 * removed the row succeeds; the other answers 404.
 */
export async function deleteTask(db: Kysely<Database>, taskId: string): Promise<void> {
  const task = await findTask(db, taskId);
  const { numDeletedRows } = await db
    .deleteFrom('tasks')
    .where('id', '=', task.id)
    .executeTakeFirstOrThrow();
  if (numDeletedRows === 0n) throw new ApiError(404, 'not_found');
}
