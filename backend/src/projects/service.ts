import { isValidKey, type ProjectResponse } from '@tasks/shared';
import type { Kysely } from 'kysely';
import { isUniqueViolation } from '../db/errors.js';
import type { Database, Project } from '../db/types.js';
import { ApiError } from '../http/errors.js';
import { createProjectBody, isUuid, parse, updateProjectBody } from '../validation.js';

/** Unique constraint on projects.key. */
const PROJECTS_KEY_UNIQUE = 'projects_key_unique';

/** Trims and uppercases a key from a request; `null` unless the result is a valid key. */
export function normalizeKey(raw: string): string | null {
  const key = raw.trim().toUpperCase();
  return isValidKey(key) ? key : null;
}

export function toProject(project: Project): ProjectResponse {
  return {
    id: project.id,
    key: project.key,
    name: project.name,
    description: project.description,
    createdAt: project.created_at.toISOString(),
    updatedAt: project.updated_at.toISOString(),
  };
}

/** The project with `projectId`, or 404 `not_found`. */
export async function findProject(db: Kysely<Database>, projectId: string): Promise<Project> {
  const project = isUuid(projectId)
    ? await db.selectFrom('projects').selectAll().where('id', '=', projectId).executeTakeFirst()
    : undefined;
  if (!project) throw new ApiError(404, 'not_found');
  return project;
}

/** Every project, ordered by key. */
export async function listProjects(db: Kysely<Database>): Promise<ProjectResponse[]> {
  const rows = await db.selectFrom('projects').selectAll().orderBy('key').execute();
  return rows.map(toProject);
}

export async function getProject(
  db: Kysely<Database>,
  projectId: string,
): Promise<ProjectResponse> {
  return toProject(await findProject(db, projectId));
}

export async function createProject(
  db: Kysely<Database>,
  input: unknown,
): Promise<ProjectResponse> {
  const body = parse(createProjectBody, input);
  const key = normalizeKey(body.key);
  if (!key) throw new ApiError(400, 'invalid_key');
  try {
    const project = await db
      .insertInto('projects')
      .values({ key, name: body.name, description: body.description })
      .returningAll()
      .executeTakeFirstOrThrow();
    return toProject(project);
  } catch (error) {
    if (isUniqueViolation(error, PROJECTS_KEY_UNIQUE)) throw new ApiError(409, 'key_taken');
    throw error;
  }
}

/** Edits a project's name and description. A different key is refused with `key_immutable`. */
export async function updateProject(
  db: Kysely<Database>,
  projectId: string,
  input: unknown,
): Promise<ProjectResponse> {
  const project = await findProject(db, projectId);
  const body = parse(updateProjectBody, input);
  if (body.key !== undefined && normalizeKey(body.key) !== project.key) {
    throw new ApiError(409, 'key_immutable');
  }
  if (body.name === undefined && body.description === undefined) return toProject(project);
  const updated = await db
    .updateTable('projects')
    .set({ name: body.name, description: body.description })
    .where('id', '=', project.id)
    .returningAll()
    .executeTakeFirstOrThrow();
  return toProject(updated);
}

/** Deletes a project and, through the foreign key, all its tasks. */
export async function deleteProject(db: Kysely<Database>, projectId: string): Promise<void> {
  const project = await findProject(db, projectId);
  await db.deleteFrom('projects').where('id', '=', project.id).execute();
}
