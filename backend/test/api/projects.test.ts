import { describe, expect, it } from 'vitest';
import { testApi, uniqueKey } from '../db.js';

const api = testApi();

async function newProject(fields: Record<string, unknown> = {}) {
  const res = await api
    .post('/api/projects')
    .send({ key: uniqueKey(), name: 'Website', ...fields });
  expect(res.status).toBe(201);
  return res.body;
}

describe('projects API', () => {
  it('creates a project with a normalized key', async () => {
    const key = uniqueKey();
    const res = await api
      .post('/api/projects')
      .send({ key: ` ${key.toLowerCase()} `, name: '  Website  ' });
    expect(res.status).toBe(201);
    expect(res.body).toMatchObject({ key, name: 'Website', description: '' });
    expect(res.body.id).toMatch(/^[0-9a-f-]{36}$/);
  });

  it('refuses invalid keys and bodies', async () => {
    expect((await api.post('/api/projects').send({ key: '1A', name: 'X' })).body).toEqual({
      error: 'invalid_key',
    });
    const missingName = await api.post('/api/projects').send({ key: uniqueKey() });
    expect(missingName.status).toBe(400);
    expect(missingName.body).toEqual({ error: 'invalid_request' });
  });

  it('refuses a key that is taken', async () => {
    const project = await newProject();
    const res = await api.post('/api/projects').send({ key: project.key, name: 'Other' });
    expect(res.status).toBe(409);
    expect(res.body).toEqual({ error: 'key_taken' });
  });

  it('lists projects ordered by key', async () => {
    const a = await newProject();
    const b = await newProject();
    const res = await api.get('/api/projects');
    expect(res.status).toBe(200);
    const keys: string[] = res.body.map((project: { key: string }) => project.key);
    expect(keys).toContain(a.key);
    expect(keys).toContain(b.key);
    expect(keys).toEqual([...keys].sort());
  });

  it('gets a project, and answers 404 for unknown or malformed ids', async () => {
    const project = await newProject();
    expect((await api.get(`/api/projects/${project.id}`)).body).toEqual(project);
    expect((await api.get('/api/projects/00000000-0000-0000-0000-000000000000')).status).toBe(404);
    expect((await api.get('/api/projects/not-a-uuid')).body).toEqual({ error: 'not_found' });
  });

  it('edits name and description but never the key', async () => {
    const project = await newProject();
    const res = await api
      .patch(`/api/projects/${project.id}`)
      .send({ name: 'New name', description: 'Hi', key: project.key.toLowerCase() });
    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ key: project.key, name: 'New name', description: 'Hi' });

    const keyChange = await api.patch(`/api/projects/${project.id}`).send({ key: uniqueKey() });
    expect(keyChange.status).toBe(409);
    expect(keyChange.body).toEqual({ error: 'key_immutable' });

    expect((await api.patch(`/api/projects/${project.id}`).send({})).status).toBe(400);
  });

  it('deletes a project and its tasks', async () => {
    const project = await newProject();
    const task = await api.post(`/api/projects/${project.id}/tasks`).send({ title: 'T' });
    expect((await api.delete(`/api/projects/${project.id}`)).status).toBe(204);
    expect((await api.get(`/api/projects/${project.id}`)).status).toBe(404);
    expect((await api.get(`/api/tasks/${task.body.id}`)).status).toBe(404);
    expect((await api.delete(`/api/projects/${project.id}`)).status).toBe(404);
  });
});
