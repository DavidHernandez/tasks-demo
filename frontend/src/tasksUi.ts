import { createHttpTasksApi, createTasksUi, type TasksApi, type TasksUiLinks } from '@tasks/ui';
import type { Plugin } from 'vue';
import type { Router } from 'vue-router';

/** The web app's API client: same-origin requests (Vite proxies `/api` in development). */
export const tasksApi: TasksApi = createHttpTasksApi();

/** The web app's pages, as @tasks/ui links to them. */
export const webLinks: TasksUiLinks = {
  task: (taskId) => `/tasks/${taskId}`,
  project: (projectId) => `/projects/${projectId}`,
};

/** Installs @tasks/ui for the web app: the API, links to the app's routes, router navigation. */
export function webTasksUi(router: Router): Plugin {
  return createTasksUi({
    api: tasksApi,
    links: webLinks,
    navigate: (href) => router.push(href),
  });
}
