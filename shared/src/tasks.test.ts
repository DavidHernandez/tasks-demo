import { describe, expect, it } from 'vitest';
import { suggestKey } from './keys.js';
import { formatTaskId, parseTaskId } from './tasks.js';

describe('task IDs', () => {
  it('pads the number to 4 digits', () => {
    expect(formatTaskId('WEB', 1)).toBe('WEB-0001');
    expect(formatTaskId('WEB', 12345)).toBe('WEB-12345');
  });

  it('parses in any letter case, with or without padding', () => {
    expect(parseTaskId('web-1')).toEqual({ projectKey: 'WEB', number: 1 });
    expect(parseTaskId('WEB-0001')).toEqual({ projectKey: 'WEB', number: 1 });
  });

  it('refuses malformed IDs', () => {
    for (const value of ['WEB', 'WEB-', 'WEB-0', '1W-1', 'W-1', 'TOOLONG-1', 'WEB-1234567890']) {
      expect(parseTaskId(value)).toBeNull();
    }
  });
});

describe('suggestKey', () => {
  it('takes the initials of several words', () => {
    expect(suggestKey('Company Website Redesign')).toBe('CWR');
  });

  it('takes two letters of a single word, without accents', () => {
    expect(suggestKey('éxito')).toBe('EX');
  });

  it('falls back to PR', () => {
    expect(suggestKey('123')).toBe('PR');
  });
});
