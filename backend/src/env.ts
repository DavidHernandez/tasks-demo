import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { parseEnv } from 'node:util';

/** Repository root `.env`, shared by Compose and host-run tools. */
export const rootEnvPath = resolve(import.meta.dirname, '../../.env');

/**
 * Loads variables from the root `.env` file into `process.env` when the file exists.
 * Variables already set in the environment win, so Compose-provided values are kept.
 */
export function loadDotEnv(path: string = rootEnvPath): void {
  if (!existsSync(path)) return;
  const parsed = parseEnv(readFileSync(path, 'utf8'));
  for (const [key, value] of Object.entries(parsed)) {
    if (process.env[key] === undefined && value !== undefined) process.env[key] = value;
  }
}
