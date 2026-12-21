import { isValidKey } from './domain.js';

/** Key used when the name doesn't give a valid one. */
const LAST_RESORT_KEY = 'PR';

const MAX_KEY_LENGTH = 5;

function keyFrom(text: string): string {
  const words = text
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .split(/[^A-Za-z0-9]+/)
    .filter((word) => word.length > 0);
  // Keys start with a letter: drop leading digits (and words made only of digits).
  while (words.length > 0) {
    const stripped = words[0]!.replace(/^[0-9]+/, '');
    if (stripped.length > 0) {
      words[0] = stripped;
      break;
    }
    words.shift();
  }
  const raw = words.length === 1 ? words[0]!.slice(0, 2) : words.map((word) => word[0]).join('');
  return raw.toUpperCase().slice(0, MAX_KEY_LENGTH);
}

/**
 * Suggests a project key from a name: accents stripped, the first letter or digit of each word,
 * uppercased, at most 5 characters (a one-word name gives its first two characters). Falls back
 * to `PR` when the name gives no valid key.
 */
export function suggestKey(name: string): string {
  const key = keyFrom(name);
  return isValidKey(key) ? key : LAST_RESORT_KEY;
}
