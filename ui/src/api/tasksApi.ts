import type { ProjectResponse, TaskPriority, TaskResponse, TaskStatus } from '@tasks/shared';
import { createHttpRequest, type HttpRequest, type HttpRequestOptions } from './http';

export interface NewProject {
  key: string;
  name: string;
  description: string;
}

export type ProjectPatch = Partial<Pick<NewProject, 'name' | 'description'>>;

export interface NewTask {
  title: string;
  description: string;
  status: TaskStatus;
  priority: TaskPriority;
  dueDate: string | null;
}

export type TaskPatch = Partial<NewTask>;

/**
 * Every API call the package's components make. `createHttpTasksApi` implements it over the
 * REST API; a host may pass its own implementation, such as an in-memory fake.
 * Failures reject with `ApiError` (status and code).
 */
export interface TasksApi {
  /** Every project, ordered by key. */
  listProjects(): Promise<ProjectResponse[]>;
  getProject(projectId: string): Promise<ProjectResponse>;
  createProject(project: NewProject): Promise<ProjectResponse>;
  updateProject(projectId: string, patch: ProjectPatch): Promise<ProjectResponse>;
  /** Deletes the project and all its tasks. */
  deleteProject(projectId: string): Promise<void>;
  /** The project's tasks, ordered by number. */
  listProjectTasks(projectId: string): Promise<TaskResponse[]>;
  getTask(taskId: string): Promise<TaskResponse>;
  createTask(projectId: string, task: NewTask): Promise<TaskResponse>;
  updateTask(taskId: string, patch: TaskPatch): Promise<TaskResponse>;
  deleteTask(taskId: string): Promise<void>;
}

export interface HttpTasksApiOptions extends HttpRequestOptions {
  /** A request function to use instead of one built from the other options. */
  request?: HttpRequest;
}

const enc = encodeURIComponent;
const taskPath = (taskId: string) => `/api/tasks/${enc(taskId)}`;
const projectPath = (projectId: string) => `/api/projects/${enc(projectId)}`;

/** `TasksApi` over the REST API, on the page's own origin unless `baseUrl` is given. */
export function createHttpTasksApi(options: HttpTasksApiOptions = {}): TasksApi {
  const request = options.request ?? createHttpRequest(options);
  return {
    listProjects: () => request('GET', '/api/projects'),
    getProject: (projectId) => request('GET', projectPath(projectId)),
    createProject: (project) => request('POST', '/api/projects', project),
    updateProject: (projectId, patch) => request('PATCH', projectPath(projectId), patch),
    deleteProject: (projectId) => request('DELETE', projectPath(projectId)),
    listProjectTasks: (projectId) => request('GET', `${projectPath(projectId)}/tasks`),
    getTask: (taskId) => request('GET', taskPath(taskId)),
    createTask: (projectId, task) => request('POST', `${projectPath(projectId)}/tasks`, task),
    updateTask: (taskId, patch) => request('PATCH', taskPath(taskId), patch),
    deleteTask: (taskId) => request('DELETE', taskPath(taskId)),
  };
}
