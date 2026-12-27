const root = document.documentElement;
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
let latest: ViewTransition | undefined;

/** Apply a page-wide change behind a view transition that starts from the pressed button. */
export function transition(kind: 'theme' | 'language', button: Element, update: () => void) {
  if (!document.startViewTransition || reduced.matches) return update();
  const rect = button.getBoundingClientRect();
  const x = rect.left + rect.width / 2,
    y = rect.top + rect.height / 2;
  root.style.setProperty('--from-x', x + 'px');
  root.style.setProperty('--from-y', y + 'px');
  root.style.setProperty(
    '--reach',
    Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y)) + 'px',
  );
  // Also turns off the small colour transitions, which would lag behind the new picture.
  root.dataset.switching = kind;
  const current = document.startViewTransition(update);
  latest = current;
  // Pressing again skips the running transition. That rejection is expected.
  current.ready.catch(() => {});
  void current.finished.finally(() => {
    if (latest === current) delete root.dataset.switching;
  });
}
