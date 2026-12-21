import { Router } from 'express';
import type { Kysely } from 'kysely';
import type { Database } from '../db/types.js';
import { createTask, deleteTask, getTask, listProjectTasks, updateTask } from './service.js';

export function tasksRouter(db: Kysely<Database>): Router {
  const router = Router();

  router.get('/projects/:projectId/tasks', async (req, res) => {
    res.json(await listProjectTasks(db, req.params.projectId));
  });

  router.post('/projects/:projectId/tasks', async (req, res) => {
    res.status(201).json(await createTask(db, req.params.projectId, req.body));
  });

  router.get('/tasks/:taskId', async (req, res) => {
    res.json(await getTask(db, req.params.taskId));
  });

  router.patch('/tasks/:taskId', async (req, res) => {
    res.json(await updateTask(db, req.params.taskId, req.body));
  });

  router.delete('/tasks/:taskId', async (req, res) => {
    await deleteTask(db, req.params.taskId);
    res.status(204).end();
  });

  return router;
}
