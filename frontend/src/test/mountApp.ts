import { flushPromises, mount, type VueWrapper } from '@vue/test-utils';
import { onTestFinished } from 'vitest';
import { createMemoryHistory, type Router } from 'vue-router';
import App from '../App.vue';
import { createAppRouter } from '../router';
import { webTasksUi } from '../tasksUi';

export interface MountedApp {
  wrapper: VueWrapper;
  router: Router;
  /** The current route's full path. */
  path(): string;
}

/** Waits for pending promises, navigations and re-renders. */
export async function settle(): Promise<void> {
  for (let i = 0; i < 5; i += 1) await flushPromises();
}

/** Mounts the whole app on memory history at `path`. */
export async function mountApp(path: string): Promise<MountedApp> {
  const router = createAppRouter(createMemoryHistory());
  await router.push(path);
  const wrapper = mount(App, {
    global: { plugins: [router, webTasksUi(router)] },
    attachTo: document.body,
  });
  onTestFinished(() => wrapper.unmount());
  await router.isReady();
  await settle();
  return { wrapper, router, path: () => router.currentRoute.value.fullPath };
}
