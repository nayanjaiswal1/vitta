const KEY = 'fms-return-to';

/** Remembers where to go after sign-in (password or Google, same tab). */
export function rememberReturnPath(path: string): void {
  sessionStorage.setItem(KEY, path);
}

/**
 * The remembered path, once, else '/'. Only same-origin relative paths are honoured, so a
 * planted value can't turn sign-in into an open redirect.
 */
export function takeReturnPath(): string {
  const path = sessionStorage.getItem(KEY);
  sessionStorage.removeItem(KEY);
  return path && /^\/(?![/\\])/.test(path) ? path : '/';
}
