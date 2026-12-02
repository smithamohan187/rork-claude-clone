// A one-time "Welcome" message carried from a sign-up page to the dashboard. It lives in
// sessionStorage so it survives the page change but not a new tab, and is read only once.
const KEY = "tp:welcome-toast";

export function queueWelcomeToast(message: string): void {
  try {
    sessionStorage.setItem(KEY, message);
  } catch {
    // Storage blocked (private mode etc.): the message is only a nicety, so skip it.
  }
}

export function takeWelcomeToast(): string | null {
  try {
    const message = sessionStorage.getItem(KEY);
    if (message) sessionStorage.removeItem(KEY);
    return message;
  } catch {
    return null;
  }
}
