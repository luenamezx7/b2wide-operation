/** Runs `start` once, when `element` comes within about two screens; returns a cancel. */
export function whenNear(element: Element, start: () => void) {
  const observer = new IntersectionObserver(([entry]) => {
    if (!entry.isIntersecting) return;
    observer.disconnect();
    start();
  }, { rootMargin: '200% 0px' });
  observer.observe(element);
  return () => observer.disconnect();
}
