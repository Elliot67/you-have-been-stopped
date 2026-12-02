/** Small DOM helpers shared by the in-page UIs. */

/** Runs `callback` once `document.documentElement` exists (immediately in most cases). */
export function whenDocumentElement(callback: (root: HTMLElement) => void): void {
  if (document.documentElement) {
    callback(document.documentElement);
    return;
  }
  const observer = new MutationObserver(() => {
    if (!document.documentElement) return;
    observer.disconnect();
    callback(document.documentElement);
  });
  observer.observe(document, { childList: true });
}

/**
 * Re-appends `host` to `<html>` whenever the page removes it (frameworks re-rendering the
 * whole document, scripts cleaning unknown nodes). `onChange` runs on every child list change
 * of `<html>`, e.g. to react to `<body>` being created. Returns a function that stops watching.
 */
export function keepAttached(host: HTMLElement, onChange?: () => void): () => void {
  const root = document.documentElement;
  const observer = new MutationObserver(() => {
    if (!host.isConnected && document.documentElement) document.documentElement.append(host);
    onChange?.();
  });
  observer.observe(root, { childList: true });
  return () => observer.disconnect();
}

/** Saves an inline style property and forces a value, `restore()` puts the saved one back. */
export function overrideInlineStyle(element: HTMLElement, property: string, value: string): { restore: () => void } {
  const savedValue = element.style.getPropertyValue(property);
  const savedPriority = element.style.getPropertyPriority(property);
  element.style.setProperty(property, value, 'important');
  return {
    restore() {
      if (savedValue) element.style.setProperty(property, savedValue, savedPriority);
      else element.style.removeProperty(property);
    },
  };
}
