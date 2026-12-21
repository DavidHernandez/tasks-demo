import { describe, expect, it } from 'vitest';
import { seedDev } from '../src/seed/seed.js';
import { testApi, testDb } from './db.js';

describe('seedDev', () => {
  it('adds the sample projects once', async () => {
    await seedDev(testDb());
    expect(await seedDev(testDb())).toEqual([]);
    const projects = (await testApi().get('/api/projects')).body as { key: string }[];
    expect(projects.map((project) => project.key)).toEqual(expect.arrayContaining(['APP', 'WEB']));
  });
});
