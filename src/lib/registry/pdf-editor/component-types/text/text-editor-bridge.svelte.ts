import { writable } from 'svelte/store';

const editorElements = writable<Map<string, HTMLDivElement>>(new Map());

export function registerTextEditor(id: string, element: HTMLDivElement) {
  editorElements.update((current) => {
    const next = new Map(current);
    next.set(id, element);
    return next;
  });
}

export function unregisterTextEditor(id: string, element: HTMLDivElement) {
  editorElements.update((current) => {
    if (current.get(id) !== element) return current;
    const next = new Map(current);
    next.delete(id);
    return next;
  });
}

export { editorElements as textEditorElements };
