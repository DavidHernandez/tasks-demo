import { describe, expect, it } from 'vitest';
import { testApi, uniqueKey } from '../db.js';

const api = testApi();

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

describe('tasks API', () => {
  it('creates a task with defaults and a task ID', async () => {
    const project = await newProject();
    const task = await newTask(project.id, { title: '  Write copy  ' });
    expect(task).toMatchObject({
      id: `${project.key}-0001`,
      number: 1,
      projectId: project.id,
      projectKey: project.key,
      title: 'Write copy',
      description: '',
      status: 'open',
      priority: 'medium',
      dueDate: null,
    });
  });

  it('numbers tasks per project and never reuses a number', async () => {
    const project = await newProject();
    await newTask(project.id);
    const second = await newTask(project.id);
    expect((await api.delete(`/api/tasks/${second.id}`)).status).toBe(204);
    const third = await newTask(project.id);
    expect(third.number).toBe(3);
  });

  it('gives concurrent creates different numbers', async () => {
    const project = await newProject();
    const tasks = await Promise.all(Array.from({ length: 10 }, () => newTask(project.id)));
    const numbers = tasks.map((task) => task.number).sort((a, b) => a - b);
    expect(numbers).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
  });

  it('refuses invalid fields', async () => {
    const project = await newProject();
    for (const body of [
      {},
      { title: 'T', status: 'nope' },
      { title: 'T', priority: 'nope' },
      { title: 'T', dueDate: '2027-02-30' },
      { title: 'x'.repeat(256) },
    ]) {
      const res = await api.post(`/api/projects/${project.id}/tasks`).send(body);
      expect(res.status, JSON.stringify(body)).toBe(400);
      expect(res.body).toEqual({ error: 'invalid_request' });
    }
  });

  it('answers 404 for tasks of an unknown project', async () => {
    const res = await api
      .post('/api/projects/00000000-0000-0000-0000-000000000000/tasks')
      .send({ title: 'T' });
    expect(res.status).toBe(404);
    expect((await api.get('/api/projects/nope/tasks')).status).toBe(404);
  });

  it('lists the project tasks by number', async () => {
    const project = await newProject();
    const other = await newProject();
    await newTask(project.id, { title: 'First' });
    await newTask(project.id, { title: 'Second' });
    await newTask(other.id);
    const res = await api.get(`/api/projects/${project.id}/tasks`);
    expect(res.status).toBe(200);
    expect(res.body.map((task: { title: string }) => task.title)).toEqual(['First', 'Second']);
  });

  it('gets a task by ID in any case and padding', async () => {
    const project = await newProject();
    const task = await newTask(project.id);
    expect((await api.get(`/api/tasks/${project.key.toLowerCase()}-1`)).body).toEqual(task);
    expect((await api.get(`/api/tasks/${project.key}-0002`)).status).toBe(404);
    expect((await api.get('/api/tasks/garbage')).body).toEqual({ error: 'not_found' });
  });

  it('edits fields, ignoring unknown ones', async () => {
    const project = await newProject();
    const task = await newTask(project.id, { dueDate: '2027-01-15' });
    const res = await api.patch(`/api/tasks/${task.id}`).send({
      ...task,
      status: 'done',
      priority: 'urgent',
      dueDate: null,
      description: '# Notes',
      somethingElse: true,
    });
    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({
      id: task.id,
      status: 'done',
      priority: 'urgent',
      dueDate: null,
      description: '# Notes',
    });
    expect(res.body.updatedAt >= task.updatedAt).toBe(true);

    expect((await api.patch(`/api/tasks/${task.id}`).send({})).status).toBe(400);
    expect((await api.patch(`/api/tasks/${task.id}`).send({ status: 'nope' })).status).toBe(400);
  });

  it('deletes a task', async () => {
    const project = await newProject();
    const task = await newTask(project.id);
    expect((await api.delete(`/api/tasks/${task.id}`)).status).toBe(204);
    expect((await api.get(`/api/tasks/${task.id}`)).status).toBe(404);
    expect((await api.delete(`/api/tasks/${task.id}`)).status).toBe(404);
  });
});
