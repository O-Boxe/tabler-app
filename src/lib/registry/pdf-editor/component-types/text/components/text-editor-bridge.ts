import type { RichTextToolbarProps } from '#lib/registry/rich-text-engine';

const editors = new Map<number, HTMLDivElement>();
const toolbarStates = new Map<number, RichTextToolbarProps>();

export function registerPdfTextEditor(componentId: number, element: HTMLDivElement) {
  editors.set(componentId, element);
  return () => {
    if (editors.get(componentId) === element) editors.delete(componentId);
  };
}

export function getPdfTextEditor(componentId: number): HTMLDivElement | null {
  return editors.get(componentId) ?? null;
}

export function notifyPdfTextEditorSelectionChange(componentId: number) {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(new CustomEvent('pdf-text-editor-selection-change', {
    detail: { componentId }
  }));
}

export function getPdfTextEditorToolbar(componentId: number): RichTextToolbarProps | null {
  return toolbarStates.get(componentId) ?? null;
}

export function notifyPdfTextEditorToolbarChange(
  componentId: number,
  props: RichTextToolbarProps | null
) {
  if (props) toolbarStates.set(componentId, props);
  else toolbarStates.delete(componentId);
  if (typeof window === 'undefined') return;
  window.dispatchEvent(new CustomEvent('pdf-text-editor-toolbar-change', {
    detail: { componentId, props }
  }));
}
