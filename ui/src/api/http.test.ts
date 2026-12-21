import { describe, expect, it, vi } from 'vitest';
import { fakeApi } from '../testing';
import { ApiError } from './http';
import { createHttpTasksApi } from './tasksApi';

describe('createHttpTasksApi', () => {
  it('requests the same origin by default', async () => {
    const api = fakeApi({ 'GET /api/tasks/WEB-0001': { status: 200, body: { id: 'WEB-0001' } } });
    expect(await createHttpTasksApi().getTask('WEB-0001')).toEqual({ id: 'WEB-0001' });
    expect(api.calls('GET /api/tasks/WEB-0001')).toHaveLength(1);
  });

  it('prepends baseUrl', async () => {
    fakeApi({ 'GET /api/projects': { status: 200, body: [] } });
    await createHttpTasksApi({ baseUrl: 'http://localhost:3000/' }).listProjects();
    expect(String(vi.mocked(fetch).mock.calls[0]![0])).toBe('http://localhost:3000/api/projects');
  });

  it('sends JSON bodies and answers undefined for 204', async () => {
    const api = fakeApi({
      'PATCH /api/tasks/WEB-0001': { status: 200, body: { id: 'WEB-0001' } },
      'DELETE /api/tasks/WEB-0001': { status: 204 },
    });
    const http = createHttpTasksApi();
    await http.updateTask('WEB-0001', { status: 'done' });
    expect(api.calls('PATCH /api/tasks/WEB-0001')[0]!.body).toEqual({ status: 'done' });
    expect(await http.deleteTask('WEB-0001')).toBeUndefined();
  });

  it('rejects with the API error code', async () => {
    fakeApi({ 'POST /api/projects': { status: 409, body: { error: 'key_taken' } } });
    const error = await createHttpTasksApi()
      .createProject({ key: 'WEB', name: 'Web', description: '' })
      .catch((caught: unknown) => caught);
    expect(error).toBeInstanceOf(ApiError);
    expect(error).toMatchObject({ status: 409, code: 'key_taken' });
  });

  it('rejects with network_error when the server is unreachable', async () => {
    fakeApi({ 'GET /api/projects': 'network-error' });
    await expect(createHttpTasksApi().listProjects()).rejects.toMatchObject({
      status: 0,
      code: 'network_error',
    });
  });
});
