import { describe, expect, it } from 'vitest';
import { testApi, testDb, uniqueKey } from '../db.js';

const api = testApi();
const db = testDb();

const UNKNOWN_ID = '00000000-0000-0000-0000-000000000000';

async function newProject() {
  const res = await api.post('/api/projects').send({ key: uniqueKey(), name: 'Website' });
  expect(res.status).toBe(201);
  return res.body as { id: string; key: string };
}

async function newTask(projectId: string, fields: Record<string, unknown> = {}) {
  const res = await api.post(`/api/projects/${projectId}/tasks`).send({ title: 'Task', ...fields });
  expect(res.status).toBe(201);
  return res.body;
}

async function listTasks(projectId: string) {
  const res = await api.get(`/api/projects/${projectId}/tasks`);
  expect(res.status).toBe(200);
  return res.body as { id: string; title: string }[];
}

/** Waits long enough for `updatedAt` (millisecond precision) to move. */
function tick() {
  return new Promise((resolve) => setTimeout(resolve, 10));
}

describe('tasks API: creating', () => {
  it('creates a task with defaults, a trimmed title and a task ID', async () => {
    const project = await newProject();
    const task = await newTask(project.id, { title: '  Write the README ' });
    expect(task).toMatchObject({
      id: `${project.key}-0001`,
      number: 1,
      projectId: project.id,
      projectKey: project.key,
      title: 'Write the README',
      description: '',
      status: 'open',
      priority: 'medium',
      dueDate: null,
    });
  });

  it('does not pad numbers from 10000 on', async () => {
    const project = await newProject();
    await db
      .updateTable('projects')
      .set({ next_task_number: 10000 })
      .where('id', '=', project.id)
      .execute();
    const task = await newTask(project.id);
    expect(task.id).toBe(`${project.key}-10000`);
    expect((await api.get(`/api/tasks/${project.key}-10000`)).body.id).toBe(task.id);
  });

  it('never reuses a number after a delete', async () => {
    const project = await newProject();
    await newTask(project.id);
    const second = await newTask(project.id);
    expect(second.id).toBe(`${project.key}-0002`);
    expect((await api.delete(`/api/tasks/${second.id}`)).status).toBe(204);
    const third = await newTask(project.id);
    expect(third.id).toBe(`${project.key}-0003`);
  });

  it('gives concurrent creates different numbers', async () => {
    const project = await newProject();
    const tasks = await Promise.all(Array.from({ length: 10 }, () => newTask(project.id)));
    const numbers = tasks.map((task) => task.number).sort((a, b) => a - b);
    expect(numbers).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
  });

  it('refuses malformed bodies and creates nothing', async () => {
    const project = await newProject();
    for (const body of [
      {},
      { description: 'No title' },
      { title: 123 },
      { title: 'T', description: 5 },
      { title: 'T', description: 'x'.repeat(10_001) },
      { title: 'T', status: 'doing' },
      { title: 'T', priority: 'critical' },
      { title: 'T', dueDate: '2027-02-30' },
      { title: 'T', dueDate: '15/01/2027' },
      { title: 'T', dueDate: 20270115 },
      { title: 'x'.repeat(256) },
    ]) {
      const res = await api.post(`/api/projects/${project.id}/tasks`).send(body);
      expect(res.status, JSON.stringify(body)).toBe(400);
      expect(res.body).toEqual({ error: 'invalid_request' });
    }
    expect(await listTasks(project.id)).toEqual([]);
  });

  it('accepts a description of exactly 10000 characters', async () => {
    const project = await newProject();
    const task = await newTask(project.id, { description: 'x'.repeat(10_000) });
    expect(task.description).toHaveLength(10_000);
  });

  it('answers 413 invalid_request for a body over 100kb', async () => {
    const project = await newProject();
    const res = await api
      .post(`/api/projects/${project.id}/tasks`)
      .send({ title: 'T', description: 'x'.repeat(200_000) });
    expect(res.status).toBe(413);
    expect(res.body).toEqual({ error: 'invalid_request' });
  });

  it('answers 404 for an unknown or malformed project', async () => {
    for (const projectId of [UNKNOWN_ID, 'nope']) {
      const res = await api.post(`/api/projects/${projectId}/tasks`).send({ title: 'T' });
      expect(res.status, projectId).toBe(404);
      expect(res.body).toEqual({ error: 'not_found' });
    }
  });
});

describe('tasks API: listing', () => {
  it('lists the project tasks by number, and only those', async () => {
    const project = await newProject();
    const other = await newProject();
    await newTask(project.id, { title: 'First' });
    await newTask(project.id, { title: 'Second' });
    await newTask(other.id);
    await newTask(project.id, { title: 'Third' });
    const tasks = await listTasks(project.id);
    expect(tasks.map((task) => task.id)).toEqual([
      `${project.key}-0001`,
      `${project.key}-0002`,
      `${project.key}-0003`,
    ]);
    expect(tasks.map((task) => task.title)).toEqual(['First', 'Second', 'Third']);
  });

  it('ignores filter and paging parameters', async () => {
    const project = await newProject();
    await newTask(project.id, { status: 'open' });
    await newTask(project.id, { status: 'done' });
    const res = await api.get(`/api/projects/${project.id}/tasks?status=done&limit=1&page=2`);
    expect(res.status).toBe(200);
    expect(res.body).toHaveLength(2);
  });

  it('lists a project without tasks as an empty list', async () => {
    const project = await newProject();
    expect(await listTasks(project.id)).toEqual([]);
  });

  it('answers 404 for an unknown or malformed project', async () => {
    for (const projectId of [UNKNOWN_ID, 'nope']) {
      const res = await api.get(`/api/projects/${projectId}/tasks`);
      expect(res.status, projectId).toBe(404);
      expect(res.body).toEqual({ error: 'not_found' });
    }
  });
});

describe('tasks API: reading', () => {
  it('returns the whole task', async () => {
    const project = await newProject();
    const created = await newTask(project.id, {
      title: 'Ship it',
      description: '# Notes',
      status: 'in-progress',
      priority: 'high',
      dueDate: '2027-01-15',
    });
    const res = await api.get(`/api/tasks/${project.key}-0001`);
    expect(res.status).toBe(200);
    expect(res.body).toEqual({
      id: `${project.key}-0001`,
      number: 1,
      projectId: project.id,
      projectKey: project.key,
      title: 'Ship it',
      description: '# Notes',
      status: 'in-progress',
      priority: 'high',
      dueDate: '2027-01-15',
      createdAt: created.createdAt,
      updatedAt: created.updatedAt,
    });
  });

  it('finds a task in any case and padding', async () => {
    const project = await newProject();
    const task = await newTask(project.id);
    const res = await api.get(`/api/tasks/${project.key.toLowerCase()}-1`);
    expect(res.status).toBe(200);
    expect(res.body).toEqual(task);
  });

  it('answers 404 for a malformed ID or a missing task', async () => {
    const project = await newProject();
    await newTask(project.id);
    for (const taskId of ['not-a-task', `${project.key}-0099`, `${project.key}-0`]) {
      const res = await api.get(`/api/tasks/${taskId}`);
      expect(res.status, taskId).toBe(404);
      expect(res.body).toEqual({ error: 'not_found' });
    }
  });
});

describe('tasks API: editing', () => {
  it('closes a task and leaves the other fields unchanged', async () => {
    const project = await newProject();
    const task = await newTask(project.id, { priority: 'high', dueDate: '2027-01-15' });
    await tick();
    const res = await api.patch(`/api/tasks/${task.id}`).send({ status: 'done' });
    expect(res.status).toBe(200);
    const { updatedAt, ...rest } = res.body;
    const { updatedAt: before, ...unchanged } = task;
    expect(rest).toEqual({ ...unchanged, status: 'done' });
    expect(Date.parse(updatedAt)).toBeGreaterThan(Date.parse(before));
  });

  it('accepts the whole task sent back, ignoring unknown and read-only fields', async () => {
    const project = await newProject();
    const other = await newProject();
    const task = await newTask(project.id);
    const res = await api.patch(`/api/tasks/${task.id}`).send({
      ...task,
      title: 'New title',
      id: 'XX-9999',
      number: 42,
      projectId: other.id,
      projectKey: other.key,
      somethingElse: true,
    });
    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({
      id: task.id,
      number: task.number,
      projectId: project.id,
      projectKey: project.key,
      title: 'New title',
    });
    expect(res.body).not.toHaveProperty('somethingElse');
  });

  it('edits several fields at once and clears the due date', async () => {
    const project = await newProject();
    const task = await newTask(project.id, { dueDate: '2027-01-15' });
    const res = await api.patch(`/api/tasks/${task.id}`).send({
      title: '  Renamed ',
      description: '# Notes',
      priority: 'urgent',
      dueDate: null,
    });
    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({
      title: 'Renamed',
      description: '# Notes',
      priority: 'urgent',
      dueDate: null,
    });
  });

  it('lets the last write win', async () => {
    const project = await newProject();
    const task = await newTask(project.id);
    await api.patch(`/api/tasks/${task.id}`).send({ title: 'First' });
    await api.patch(`/api/tasks/${task.id}`).send({ title: 'Second' });
    expect((await api.get(`/api/tasks/${task.id}`)).body.title).toBe('Second');
  });

  it('refuses malformed or empty patches and leaves the task unchanged', async () => {
    const project = await newProject();
    const task = await newTask(project.id, { dueDate: '2027-01-15' });
    for (const body of [
      {},
      { somethingElse: true },
      { title: 123 },
      { description: 'x'.repeat(10_001) },
      { status: 'nope' },
      { priority: 'critical' },
      { dueDate: '2027-02-30' },
      { dueDate: 20270115 },
    ]) {
      const res = await api.patch(`/api/tasks/${task.id}`).send(body);
      expect(res.status, JSON.stringify(body)).toBe(400);
      expect(res.body).toEqual({ error: 'invalid_request' });
    }
    expect((await api.get(`/api/tasks/${task.id}`)).body).toEqual(task);
  });

  it('answers 404 for a malformed ID or a missing task', async () => {
    const project = await newProject();
    for (const taskId of ['not-a-task', `${project.key}-0099`]) {
      const res = await api.patch(`/api/tasks/${taskId}`).send({ status: 'done' });
      expect(res.status, taskId).toBe(404);
      expect(res.body).toEqual({ error: 'not_found' });
    }
  });
});

describe('tasks API: deleting', () => {
  it('deletes a task', async () => {
    const project = await newProject();
    const task = await newTask(project.id);
    expect((await api.delete(`/api/tasks/${task.id}`)).status).toBe(204);
    expect((await api.get(`/api/tasks/${task.id}`)).status).toBe(404);
    expect((await api.delete(`/api/tasks/${task.id}`)).status).toBe(404);
  });

  it('answers 204 to only one of two concurrent deletes', async () => {
    const project = await newProject();
    const task = await newTask(project.id);
    const statuses = await Promise.all([
      api.delete(`/api/tasks/${task.id}`),
      api.delete(`/api/tasks/${task.id}`),
    ]).then((responses) => responses.map((res) => res.status).sort());
    expect(statuses).toEqual([204, 404]);
  });
});
