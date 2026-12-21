import { createRouter, type RouteRecordRaw, type Router, type RouterHistory } from 'vue-router';
import NotFoundView from './views/NotFoundView.vue';
import ProjectsView from './views/ProjectsView.vue';
import ProjectView from './views/ProjectView.vue';
import TaskCreateView from './views/TaskCreateView.vue';
import TaskView from './views/TaskView.vue';

const routes: RouteRecordRaw[] = [
  { path: '/', redirect: '/projects' },
  { path: '/projects', name: 'projects', component: ProjectsView },
  { path: '/projects/:projectId', name: 'project', component: ProjectView },
  { path: '/projects/:projectId/tasks/new', name: 'task-new', component: TaskCreateView },
  { path: '/tasks/:taskId', name: 'task', component: TaskView },
  { path: '/:pathMatch(.*)*', name: 'not-found', component: NotFoundView },
];

/** The app's router on `history` (web history in the browser, memory history in tests). */
export function createAppRouter(history: RouterHistory): Router {
  return createRouter({ history, routes });
}
