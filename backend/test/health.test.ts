import supertest from 'supertest';
import { describe, expect, it } from 'vitest';
import { createApp } from '../src/app.js';
import { createDb } from '../src/db/index.js';
import { testApi } from './db.js';

describe('GET /api/health', () => {
  it('answers ok when the database is up', async () => {
    const res = await testApi().get('/api/health');
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ status: 'ok', database: 'ok' });
  });

  it('answers 503 when the database is unreachable', async () => {
    const db = createDb('postgres://nobody:nothing@127.0.0.1:1/none', {
      connectionTimeoutMillis: 500,
    });
    try {
      const res = await supertest(createApp({ db, healthTimeoutMs: 1000 })).get('/api/health');
      expect(res.status).toBe(503);
      expect(res.body).toEqual({ status: 'error', database: 'error' });
    } finally {
      await db.destroy();
    }
  });
});

describe('unknown API paths', () => {
  it('answer 404 not_found', async () => {
    const res = await testApi().get('/api/nothing-here');
    expect(res.status).toBe(404);
    expect(res.body).toEqual({ error: 'not_found' });
  });

  it('answer 400 invalid_request for malformed JSON', async () => {
    const res = await testApi()
      .post('/api/projects')
      .set('Content-Type', 'application/json')
      .send('{not json');
    expect(res.status).toBe(400);
    expect(res.body).toEqual({ error: 'invalid_request' });
  });
});
