import type { Kysely } from 'kysely';
import type { Database } from '../db/types.js';
import { createProject } from '../projects/service.js';
import { createTask } from '../tasks/service.js';

const SAMPLE = [
  {
    key: 'WEB',
    name: 'Company website',
    description: 'The public website: new design and content.',
    tasks: [
      { title: 'Collect content from every team', status: 'done', priority: 'medium' },
      { title: 'Design the home page', status: 'in-progress', priority: 'high' },
      { title: 'Set up the contact form', status: 'open', priority: 'medium' },
      { title: 'Launch', status: 'open', priority: 'urgent', dueDate: '2027-03-01' },
    ],
  },
  {
    key: 'APP',
    name: 'Mobile app',
    description: 'A companion app for **iOS** and **Android**.',
    tasks: [
      { title: 'Write the product brief', status: 'done', priority: 'high' },
      { title: 'Pick a cross-platform framework', status: 'blocked', priority: 'medium' },
      { title: 'Prototype the onboarding flow', status: 'open', priority: 'low' },
    ],
  },
] as const;

/**
 * Adds the sample projects and their tasks. Projects whose key already exists are skipped, so
 * running it twice adds nothing. Returns the keys of the projects it added.
 */
export async function seedDev(db: Kysely<Database>): Promise<string[]> {
  const added: string[] = [];
  for (const { tasks, ...project } of SAMPLE) {
    const exists = await db
      .selectFrom('projects')
      .select('id')
      .where('key', '=', project.key)
      .executeTakeFirst();
    if (exists) continue;
    const created = await createProject(db, project);
    for (const task of tasks) await createTask(db, created.id, task);
    added.push(created.key);
  }
  return added;
}
