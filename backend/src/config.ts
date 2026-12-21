import { z } from 'zod';

const configSchema = z.object({
  DATABASE_URL: z.string({ error: 'DATABASE_URL is required' }).min(1, 'DATABASE_URL is required'),
  PORT: z.preprocess(
    (value) => (value === '' ? undefined : value),
    z.coerce.number().int().min(1).max(65535).default(3000),
  ),
});

export interface Config {
  databaseUrl: string;
  port: number;
}

export class ConfigError extends Error {
  override name = 'ConfigError';
}

/** Parses runtime configuration from environment variables, failing with the offending names. */
export function loadConfig(env: NodeJS.ProcessEnv = process.env): Config {
  const result = configSchema.safeParse(env);
  if (!result.success) {
    const problems = result.error.issues.map(
      (issue) => `${issue.path.join('.')}: ${issue.message}`,
    );
    throw new ConfigError(`Invalid configuration:\n  ${problems.join('\n  ')}`);
  }
  return { databaseUrl: result.data.DATABASE_URL, port: result.data.PORT };
}
