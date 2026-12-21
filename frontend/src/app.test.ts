import { describe, expect, it, vi } from 'vitest';
import { API, fakeApi, task, WEB, WEB_ID, type FakeRoute } from './test/fixtures';
import { mountApp, settle } from './test/mountApp';

const HEALTHY: Record<string, FakeRoute> = {
  'GET /api/health': { status: 200, body: { status: 'ok', database: 'ok' } },
};

function api(routes: Record<string, FakeRoute> = {}) {
  return fakeApi({ ...HEALTHY, ...routes });
}

describe('layout', () => {
  it('redirects / to /projects', async () => {
    api({ 'GET /api/projects': { status: 200, body: [] } });
    const app = await mountApp('/');
    expect(app.path()).toBe('/projects');
    expect(app.wrapper.find('[data-test="health-banner"]').exists()).toBe(false);
  });

  it('warns when the backend is unavailable', async () => {
    fakeApi({
      'GET /api/health': { status: 503, body: { status: 'error', database: 'error' } },
      'GET /api/projects': 'network-error',
    });
    const app = await mountApp('/projects');
    expect(app.wrapper.find('[data-test="health-banner"]').exists()).toBe(true);
    expect(app.wrapper.text()).toContain("The server can't be reached");
  });

  it('shows the not found page for unknown paths', async () => {
    api();
    const app = await mountApp('/nothing-here');
    expect(app.wrapper.find('[data-test="not-found"]').exists()).toBe(true);
  });
});

describe('projects page', () => {
  it('lists the projects', async () => {
    api({ 'GET /api/projects': { status: 200, body: [API, WEB] } });
    const app = await mountApp('/projects');
    expect(app.wrapper.find('[data-test="project-WEB"] a').attributes('href')).toBe(
      `/projects/${WEB_ID}`,
    );
  });

  it('suggests a key from the name until the key is edited', async () => {
    api({ 'GET /api/projects': { status: 200, body: [] } });
    const { wrapper } = await mountApp('/projects');
    const key = () => (wrapper.find('[data-test="project-key"]').element as HTMLInputElement).value;
    await wrapper.find('[data-test="project-name"]').setValue('Website');
    expect(key()).toBe('WE');
    await wrapper.find('[data-test="project-key"]').setValue('SITE');
    await wrapper.find('[data-test="project-name"]').setValue('Company website');
    expect(key()).toBe('SITE');
  });

  it('creates a project and opens it', async () => {
    const fake = api({
      'GET /api/projects': { status: 200, body: [] },
      'POST /api/projects': { status: 201, body: WEB },
      [`GET /api/projects/${WEB_ID}`]: { status: 200, body: WEB },
      [`GET /api/projects/${WEB_ID}/tasks`]: { status: 200, body: [] },
    });
    const app = await mountApp('/projects');
    await app.wrapper.find('[data-test="project-name"]').setValue('Website');
    await app.wrapper.find('[data-test="project-key"]').setValue('WEB');
    await app.wrapper.find('[data-test="project-form"]').trigger('submit');
    await settle();
    expect(fake.calls('POST /api/projects')[0]!.body).toEqual({
      key: 'WEB',
      name: 'Website',
      description: '',
    });
    expect(app.path()).toBe(`/projects/${WEB_ID}`);
  });

  it('keeps the form when the key is taken', async () => {
    api({
      'GET /api/projects': { status: 200, body: [] },
      'POST /api/projects': { status: 409, body: { error: 'key_taken' } },
    });
    const app = await mountApp('/projects');
    await app.wrapper.find('[data-test="project-name"]').setValue('Website');
    await app.wrapper.find('[data-test="project-form"]').trigger('submit');
    await settle();
    expect(app.path()).toBe('/projects');
    expect(app.wrapper.find('[data-test="project-error"]').text()).toMatch(/already used/);
  });
});

describe('project page', () => {
  const routes = {
    [`GET /api/projects/${WEB_ID}`]: { status: 200, body: WEB },
    [`GET /api/projects/${WEB_ID}/tasks`]: { status: 200, body: [task(1), task(2)] },
  };

  it('shows the project and its tasks', async () => {
    api(routes);
    const { wrapper } = await mountApp(`/projects/${WEB_ID}`);
    expect(wrapper.find('[data-test="project-name-text"]').text()).toBe('Website');
    expect(wrapper.find('[data-test="project-description-text"] strong').text()).toBe('public');
    expect(wrapper.findAll('[data-test="task-table"] tbody tr')).toHaveLength(2);
    expect(wrapper.find('[data-test="new-task"]').attributes('href')).toBe(
      `/projects/${WEB_ID}/tasks/new`,
    );
  });

  it('renames the project', async () => {
    const fake = api({
      ...routes,
      [`PATCH /api/projects/${WEB_ID}`]: { status: 200, body: { ...WEB, name: 'Public site' } },
    });
    const { wrapper } = await mountApp(`/projects/${WEB_ID}`);
    await wrapper.find('[data-test="edit-project"]').trigger('click');
    await wrapper.find('[data-test="project-name"]').setValue('Public site');
    await wrapper.find('[data-test="project-edit-form"]').trigger('submit');
    await settle();
    expect(fake.calls(`PATCH /api/projects/${WEB_ID}`)[0]!.body).toMatchObject({
      name: 'Public site',
    });
    expect(wrapper.find('[data-test="project-name-text"]').text()).toBe('Public site');
  });

  it('deletes the project after confirmation', async () => {
    const fake = api({
      ...routes,
      [`DELETE /api/projects/${WEB_ID}`]: { status: 204 },
      'GET /api/projects': { status: 200, body: [] },
    });
    vi.spyOn(window, 'confirm').mockReturnValueOnce(false).mockReturnValueOnce(true);
    const app = await mountApp(`/projects/${WEB_ID}`);
    await app.wrapper.find('[data-test="delete-project"]').trigger('click');
    await settle();
    expect(fake.calls(`DELETE /api/projects/${WEB_ID}`)).toHaveLength(0);
    await app.wrapper.find('[data-test="delete-project"]').trigger('click');
    await settle();
    expect(fake.calls(`DELETE /api/projects/${WEB_ID}`)).toHaveLength(1);
    expect(app.path()).toBe('/projects');
  });

  it('shows not found for an unknown project', async () => {
    api({ [`GET /api/projects/${WEB_ID}`]: { status: 404, body: { error: 'not_found' } } });
    const { wrapper } = await mountApp(`/projects/${WEB_ID}`);
    expect(wrapper.find('[data-test="not-found"]').exists()).toBe(true);
  });
});

describe('tasks', () => {
  it('creates a task and opens its page', async () => {
    api({
      [`GET /api/projects/${WEB_ID}`]: { status: 200, body: WEB },
      [`POST /api/projects/${WEB_ID}/tasks`]: { status: 201, body: task(1) },
      'GET /api/tasks/WEB-0001': { status: 200, body: task(1) },
    });
    const app = await mountApp(`/projects/${WEB_ID}/tasks/new`);
    await app.wrapper.find('[data-test="task-title"]').setValue('Write the README');
    await app.wrapper.find('[data-test="task-form"]').trigger('submit');
    await settle();
    expect(app.path()).toBe('/tasks/WEB-0001');
  });

  it('shows the task page and links to the project', async () => {
    api({ 'GET /api/tasks/WEB-0001': { status: 200, body: task(1, { status: 'done' }) } });
    const { wrapper } = await mountApp('/tasks/WEB-0001');
    expect(wrapper.find('[data-test="task-status-text"]').text()).toBe('Done');
    expect(wrapper.find('[data-test="task-project"]').attributes('href')).toBe(
      `/projects/${WEB_ID}`,
    );
  });

  it('shows not found for an unknown task', async () => {
    api({ 'GET /api/tasks/WEB-9999': { status: 404, body: { error: 'not_found' } } });
    const { wrapper } = await mountApp('/tasks/WEB-9999');
    expect(wrapper.find('[data-test="not-found"]').exists()).toBe(true);
  });
});
