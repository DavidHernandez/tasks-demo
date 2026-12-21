import { inject, type App, type InjectionKey, type Plugin } from 'vue';
import type { TasksApi } from './api/tasksApi';

/** The hrefs of the host's pages; the components render them as real links. */
export interface TasksUiLinks {
  task(taskId: string): string;
  project(projectId: string): string;
}

export interface TasksUiOptions {
  /** Where every component loads and changes data. */
  api: TasksApi;
  links: TasksUiLinks;
  /** Moves the host app to `href` (one of the `links`), such as `router.push`. */
  navigate: (href: string) => void | Promise<unknown>;
  /** Asks the user to confirm a deletion; default `window.confirm`. */
  confirm?: (message: string) => boolean | Promise<boolean>;
}

/** The options the package was installed with, defaults filled in. */
export type TasksUiContext = Required<TasksUiOptions>;

export const TASKS_UI_KEY: InjectionKey<TasksUiContext> = Symbol('tasks-ui');

/**
 * The Vue plugin that installs the package: `app.use(createTasksUi({ api, links, navigate }))`.
 * Every component of the package reads these options.
 */
export function createTasksUi(options: TasksUiOptions): Plugin {
  const context: TasksUiContext = {
    confirm: (message) => window.confirm(message),
    ...options,
  };
  return {
    install(app: App) {
      app.provide(TASKS_UI_KEY, context);
    },
  };
}

/** The installed options; throws when the plugin wasn't installed. */
export function useTasksUi(): TasksUiContext {
  const context = inject(TASKS_UI_KEY, null);
  if (!context) {
    throw new Error(
      '@tasks/ui is not installed: call app.use(createTasksUi({ api, links, navigate })) ' +
        'before rendering its components.',
    );
  }
  return context;
}
