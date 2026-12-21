import { describe, expect, it } from 'vitest';
import { ApiError } from '../api/http';
import { messageFor } from './errors';

describe('messageFor', () => {
  it('has a message for every API error code and network failures', () => {
    for (const code of [
      'invalid_request',
      'invalid_key',
      'key_taken',
      'key_immutable',
      'not_found',
      'network_error',
    ]) {
      expect(messageFor(new ApiError(400, code))).not.toMatch(/Something went wrong/);
    }
    expect(messageFor(new ApiError(409, 'key_taken'))).toMatch(/already used/);
  });

  it('falls back for anything else', () => {
    expect(messageFor(new Error('x'))).toMatch(/Something went wrong/);
  });
});
