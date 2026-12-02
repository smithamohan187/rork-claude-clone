// Turn technical network errors into plain words. Backend messages are already readable,
// so they are passed through as they are.
export function toPlainMessage(err: unknown, fallback: string): string {
  const message = err instanceof Error ? err.message : "";
  if (/network error|timeout/i.test(message)) {
    return "We can't reach TouchPoints right now. Check your connection and try again.";
  }
  return message || fallback;
}
