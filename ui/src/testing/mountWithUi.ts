import { flushPromises, mount, type ComponentMountingOptions } from '@vue/test-utils';
import { vi } from 'vitest';
import type { Component } from 'vue';
import { createHttpTasksApi, type TasksApi } from '../api/tasksApi';
import { createTasksUi, type TasksUiLinks, type TasksUiOptions } from '../plugin';

/** The web app's links, the default in tests. */
export const WEB_LINKS: TasksUiLinks = {
  task: (taskId) => `/tasks/${taskId}`,
  project: (projectId) => `/projects/${projectId}`,
};

export interface MountWithUiOptions extends Partial<Omit<TasksUiOptions, 'api'>> {
  /** Default: the HTTP client over `fetch` (stub it with `fakeApi`). */
  api?: TasksApi;
  props?: Record<string, unknown>;
  slots?: ComponentMountingOptions<Component>['slots'];
  attachTo?: HTMLElement | string;
}

/** Waits for pending promises and re-renders. */
export async function settle(): Promise<void> {
  for (let i = 0; i < 5; i += 1) await flushPromises();
}

/**
 * Mounts `component` with the package installed: the given API (default the HTTP client over
 * `fetch`), the web app's links and a mock `navigate`.
 */
export function mountWithUi(component: Component, options: MountWithUiOptions = {}) {
  const navigate = vi.fn<(href: string) => void>();
  const { props, slots, attachTo, api, ...rest } = options;
  // Options passed as undefined keep their defaults.
  const given = Object.fromEntries(Object.entries(rest).filter(([, value]) => value !== undefined));
  const wrapper = mount(component, {
    props,
    slots,
    attachTo,
    global: {
      plugins: [
        createTasksUi({
          api: api ?? createHttpTasksApi(),
          links: WEB_LINKS,
          navigate,
          ...given,
        }),
      ],
    },
  });
  return { wrapper, navigate };
}
