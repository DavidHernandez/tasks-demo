import type { ProjectResponse, TaskResponse } from '@tasks/shared';

export const WEB_ID = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb';
export const API_ID = 'cccccccc-cccc-4ccc-8ccc-cccccccccccc';

export const WEB: ProjectResponse = {
  id: WEB_ID,
  key: 'WEB',
  name: 'Website',
  description: 'The **public** website.',
  createdAt: '2026-12-01T10:00:00.000Z',
  updatedAt: '2026-12-01T10:00:00.000Z',
};

export const API: ProjectResponse = {
  ...WEB,
  id: API_ID,
  key: 'API',
  name: 'Public API',
  description: '',
};

/** A task of project WEB; `fields` override the defaults. */
export function task(number: number, fields: Partial<TaskResponse> = {}): TaskResponse {
  return {
    id: `WEB-${String(number).padStart(4, '0')}`,
    number,
    projectId: WEB_ID,
    projectKey: 'WEB',
    title: `Task ${number}`,
    description: '',
    status: 'open',
    priority: 'medium',
    dueDate: null,
    createdAt: '2026-12-01T10:00:00.000Z',
    updatedAt: '2026-12-01T10:00:00.000Z',
    ...fields,
  };
}
