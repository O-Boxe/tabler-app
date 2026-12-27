const editors = new Map<number, HTMLDivElement>();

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
