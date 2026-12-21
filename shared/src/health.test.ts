import { describe, expect, it } from 'vitest';
import { isHealthResponse } from './index.js';

describe('isHealthResponse', () => {
  it('accepts valid health responses', () => {
    expect(isHealthResponse({ status: 'ok', database: 'ok' })).toBe(true);
    expect(isHealthResponse({ status: 'error', database: 'error' })).toBe(true);
  });

  it('rejects anything else', () => {
    expect(isHealthResponse(null)).toBe(false);
    expect(isHealthResponse('ok')).toBe(false);
    expect(isHealthResponse({ status: 'ok' })).toBe(false);
    expect(isHealthResponse({ status: 'up', database: 'ok' })).toBe(false);
  });
});
