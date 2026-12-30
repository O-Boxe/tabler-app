import type { EditorView } from 'prosemirror-view';
import { writable } from 'svelte/store';

const editors = new Map<number, EditorView>();
const editorIds = writable<number[]>([]);

export function registerPdfTextEditor(componentId: number, view: EditorView) {
  editors.set(componentId, view);
  editorIds.update((ids) => ids.includes(componentId) ? ids : [...ids, componentId]);
  return () => {
    if (editors.get(componentId) !== view) return;
    editors.delete(componentId);
    editorIds.update((ids) => ids.filter((id) => id !== componentId));
  };
}

export function getPdfTextEditor(componentId: number): EditorView | null {
  return editors.get(componentId) ?? null;
}

export function notifyPdfTextEditorSelectionChange(componentId: number) {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(new CustomEvent('pdf-text-editor-selection-change', { detail: { componentId } }));
}

export { editorIds as pdfTextEditorIds };
