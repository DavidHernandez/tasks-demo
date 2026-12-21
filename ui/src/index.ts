// The public API of @tasks/ui. The stylesheet is a separate entry: import '@tasks/ui/style.css'.

// Data
export * from './api';
// The API's response types the components use, so hosts don't need @tasks/shared.
export type { ProjectResponse, TaskPriority, TaskResponse, TaskStatus } from '@tasks/shared';

// Installing
export {
  createTasksUi,
  useTasksUi,
  TASKS_UI_KEY,
  type TasksUiContext,
  type TasksUiLinks,
  type TasksUiOptions,
} from './plugin';

// Helpers
export * from './format/errors';
export * from './format/labels';
export * from './format/markdown';

// Components
export { default as UiLink } from './components/UiLink.vue';
export { default as MarkdownEditor } from './components/MarkdownEditor.vue';
export { default as TaskTable } from './components/TaskTable.vue';
export { default as TaskListView } from './components/TaskListView.vue';
export { default as TaskForm } from './components/TaskForm.vue';
export { default as TaskDetail } from './components/TaskDetail.vue';
export { default as TaskCreateForm } from './components/TaskCreateForm.vue';
export { default as ProjectList } from './components/ProjectList.vue';
