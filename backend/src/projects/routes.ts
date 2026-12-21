import { Router } from 'express';
import type { Kysely } from 'kysely';
import type { Database } from '../db/types.js';
import {
  createProject,
  deleteProject,
  getProject,
  listProjects,
  updateProject,
} from './service.js';

export function projectsRouter(db: Kysely<Database>): Router {
  const router = Router();

  router.get('/projects', async (_req, res) => {
    res.json(await listProjects(db));
  });

  router.post('/projects', async (req, res) => {
    res.status(201).json(await createProject(db, req.body));
  });

  router.get('/projects/:projectId', async (req, res) => {
    res.json(await getProject(db, req.params.projectId));
  });

  router.patch('/projects/:projectId', async (req, res) => {
    res.json(await updateProject(db, req.params.projectId, req.body));
  });

  router.delete('/projects/:projectId', async (req, res) => {
    await deleteProject(db, req.params.projectId);
    res.status(204).end();
  });

  return router;
}
