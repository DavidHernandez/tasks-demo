import { describe, expect, it, vi } from 'vitest';
import { ApiError } from '../api/http';
import { forbidFetch, memoryApi, mountWithUi, settle, task, WEB, WEB_ID, API } from '../testing';
import ProjectList from './ProjectList.vue';
import TaskCreateForm from './TaskCreateForm.vue';
import TaskDetail from './TaskDetail.vue';
import TaskListView from './TaskListView.vue';

describe('ProjectList', () => {
  it('lists projects with links, without any network request', async () => {
    const fetchMock = forbidFetch();
    const api = memoryApi({ listProjects: async () => [API, WEB] });
    const { wrapper } = mountWithUi(ProjectList, { api });
    await settle();
    expect(wrapper.findAll('tbody tr').map((row) => row.find('td').text())).toEqual(['API', 'WEB']);
    expect(wrapper.find('[data-test="project-WEB"] a').attributes('href')).toBe(
      `/projects/${WEB_ID}`,
    );
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('shows an empty state', async () => {
    const { wrapper } = mountWithUi(ProjectList, {
      api: memoryApi({ listProjects: async () => [] }),
    });
    await settle();
    expect(wrapper.find('[data-test="no-projects"]').exists()).toBe(true);
  });
});

describe('TaskListView', () => {
  it("shows the project's tasks with links to their pages", async () => {
    const api = memoryApi({ listProjectTasks: async () => [task(1), task(2)] });
    const { wrapper } = mountWithUi(TaskListView, { api, props: { projectId: WEB_ID } });
    await settle();
    expect(api.listProjectTasks).toHaveBeenCalledWith(WEB_ID);
    expect(wrapper.find('[data-test="task-WEB-0002"] a').attributes('href')).toBe(
      '/tasks/WEB-0002',
    );
  });
});

describe('TaskCreateForm', () => {
  it('requires a title before sending anything', async () => {
    const api = memoryApi({ createTask: vi.fn() });
    const { wrapper } = mountWithUi(TaskCreateForm, { api, props: { projectId: WEB_ID } });
    await wrapper.find('form').trigger('submit');
    expect(wrapper.find('[data-test="title-error"]').exists()).toBe(true);
    expect(api.createTask).not.toHaveBeenCalled();
  });

  it('creates the task with defaults and opens its page', async () => {
    const api = memoryApi({ createTask: async () => task(1, { title: 'Write' }) });
    const { wrapper, navigate } = mountWithUi(TaskCreateForm, {
      api,
      props: { projectId: WEB_ID },
    });
    await wrapper.find('[data-test="task-title"]').setValue(' Write ');
    await wrapper.find('form').trigger('submit');
    await settle();
    expect(api.createTask).toHaveBeenCalledWith(WEB_ID, {
      title: 'Write',
      description: '',
      status: 'open',
      priority: 'medium',
      dueDate: null,
    });
    expect(navigate).toHaveBeenCalledWith('/tasks/WEB-0001');
  });

  it('keeps the input and shows the error when saving fails', async () => {
    const api = memoryApi({
      createTask: async () => {
        throw new ApiError(400, 'invalid_request');
      },
    });
    const { wrapper, navigate } = mountWithUi(TaskCreateForm, {
      api,
      props: { projectId: WEB_ID },
    });
    await wrapper.find('[data-test="task-title"]').setValue('Write');
    await wrapper.find('form').trigger('submit');
    await settle();
    expect(wrapper.find('[data-test="form-error"]').text()).toMatch(/aren't valid/);
    expect((wrapper.find('[data-test="task-title"]').element as HTMLInputElement).value).toBe(
      'Write',
    );
    expect(navigate).not.toHaveBeenCalled();
  });
});

describe('TaskDetail', () => {
  it('shows the task with safely rendered Markdown', async () => {
    const api = memoryApi({
      getTask: async () => task(1, { description: '**bold** <script>x</script>' }),
    });
    const { wrapper } = mountWithUi(TaskDetail, { api, props: { taskId: 'web-1' } });
    await settle();
    expect(wrapper.find('[data-test="task-id"]').text()).toBe('WEB-0001');
    expect(wrapper.find('[data-test="task-description"] strong').text()).toBe('bold');
    expect(wrapper.find('script').exists()).toBe(false);
  });

  it('saves only the changed fields', async () => {
    const api = memoryApi({
      getTask: async () => task(1),
      updateTask: async () => task(1, { status: 'done' }),
    });
    const { wrapper } = mountWithUi(TaskDetail, { api, props: { taskId: 'WEB-0001' } });
    await settle();
    await wrapper.find('[data-test="edit-task"]').trigger('click');
    await wrapper.find('[data-test="task-status"]').setValue('done');
    await wrapper.find('form').trigger('submit');
    await settle();
    expect(api.updateTask).toHaveBeenCalledWith('WEB-0001', { status: 'done' });
    expect(wrapper.find('[data-test="task-status-text"]').text()).toBe('Done');
  });

  it('deletes after confirmation and opens the project', async () => {
    const api = memoryApi({ getTask: async () => task(1), deleteTask: async () => {} });
    const { wrapper, navigate } = mountWithUi(TaskDetail, {
      api,
      props: { taskId: 'WEB-0001' },
      confirm: () => true,
    });
    await settle();
    await wrapper.find('[data-test="delete-task"]').trigger('click');
    await settle();
    expect(api.deleteTask).toHaveBeenCalledWith('WEB-0001');
    expect(navigate).toHaveBeenCalledWith(`/projects/${WEB_ID}`);
  });

  it('does not delete when the confirmation is declined', async () => {
    const api = memoryApi({ getTask: async () => task(1), deleteTask: vi.fn() });
    const { wrapper } = mountWithUi(TaskDetail, {
      api,
      props: { taskId: 'WEB-0001' },
      confirm: async () => false,
    });
    await settle();
    await wrapper.find('[data-test="delete-task"]').trigger('click');
    await settle();
    expect(api.deleteTask).not.toHaveBeenCalled();
  });

  it('emits not-found for an unknown task', async () => {
    const api = memoryApi({
      getTask: async () => {
        throw new ApiError(404, 'not_found');
      },
    });
    const { wrapper } = mountWithUi(TaskDetail, { api, props: { taskId: 'WEB-9999' } });
    await settle();
    expect(wrapper.emitted('not-found')).toHaveLength(1);
  });
});
