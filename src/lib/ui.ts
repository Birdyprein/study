let toastTimer: number | undefined;

/** Small, polite status message shown at the bottom of the screen. */
export function showToast(message: string, duration = 3200): void {
  const toast = document.querySelector<HTMLElement>('#toast');
  if (!toast) return;
  const text = toast.querySelector<HTMLElement>('[data-toast-text]');
  if (text) text.textContent = message;
  toast.classList.add('is-visible');
  window.clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => toast.classList.remove('is-visible'), duration);
}

export function prefersReducedMotion(): boolean {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

export function pad2(n: number): string {
  return String(Math.floor(n)).padStart(2, '0');
}
