import { ApiError } from '../api/http';

const MESSAGES: Record<string, string> = {
  invalid_request: "Some of the values aren't valid. Check them and try again.",
  invalid_key: 'A key has 2–5 letters or digits and starts with a letter.',
  key_taken: 'That key is already used by another project. Choose another one.',
  key_immutable: "Project keys can't be changed.",
  not_found: "It doesn't exist (it may have been deleted).",
  network_error: "The server can't be reached. Check your connection and try again.",
};

const FALLBACK = 'Something went wrong. Please try again.';

/** A readable message for a failed request. */
export function messageFor(error: unknown): string {
  if (error instanceof ApiError) return MESSAGES[error.code] ?? FALLBACK;
  return FALLBACK;
}

/** The error code of a failed request, or `null` when it isn't an API error. */
export function errorCodeOf(error: unknown): string | null {
  return error instanceof ApiError ? error.code : null;
}
