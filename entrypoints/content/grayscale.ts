const FILTER = 'grayscale(100%)';

/**
 * Black and white mode, same approach as LeechBlock `applyFilter()`: a CSS filter on `<html>`.
 * The site's own inline filter is saved and restored, and re-applied if the site overwrites it.
 */
export function createGrayscale(): { set: (applied: boolean) => void } {
  let saved: { value: string; priority: string } | null = null;
  let observer: MutationObserver | null = null;

  function enforce(root: HTMLElement) {
    if (root.style.getPropertyValue('filter') !== FILTER || root.style.getPropertyPriority('filter') !== 'important') {
      root.style.setProperty('filter', FILTER, 'important');
    }
  }

  function apply() {
    const root = document.documentElement;
    if (saved || !root) return;
    saved = { value: root.style.getPropertyValue('filter'), priority: root.style.getPropertyPriority('filter') };
    enforce(root);
    observer = new MutationObserver(() => enforce(root));
    observer.observe(root, { attributes: true, attributeFilter: ['style'] });
  }

  function restore() {
    if (!saved) return;
    observer?.disconnect();
    observer = null;
    const root = document.documentElement;
    if (root) {
      if (saved.value) root.style.setProperty('filter', saved.value, saved.priority);
      else root.style.removeProperty('filter');
    }
    saved = null;
  }

  return { set: (applied) => (applied ? apply() : restore()) };
}
