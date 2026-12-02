// "Come back here after signing in": the sign-in address carries the page the visitor wanted
// as ?next=/some/path. Only paths on this site are accepted, so the link can't be used to send
// someone to another website after they sign in.

// The sign-in address that returns to `path` (which may include a ?query) afterwards.
export function signInUrlFor(path: string): string {
  return isSafePath(path) ? `/sign-in?next=${encodeURIComponent(path)}` : "/sign-in";
}

// The page to go to after signing in, read from the current address. Null when there is none.
// Browser only (call it from an effect or event handler).
export function readReturnTo(): string | null {
  const next = new URLSearchParams(window.location.search).get("next");
  return next && isSafePath(next) ? next : null;
}

// A path on this site: starts with one "/" (not "//" or "/\"), no scheme, no control characters.
function isSafePath(path: string): boolean {
  if (!path.startsWith("/") || path.startsWith("//") || path.startsWith("/\\")) return false;
  for (const char of path) if (char.charCodeAt(0) < 32) return false;
  return true;
}
