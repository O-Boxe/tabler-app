import { createRegistry } from '../registry';
import type { PdfEditorComponent } from './pdf-editor-types';

/**
 * Stores every component instance belonging to the PDF document.
 * Components are indexed by ID; parent/child relationships are stored as IDs.
 */
export const pdfComponentsRegistry = createRegistry<PdfEditorComponent>();

export function createPdfComponentsRegistry() {
  return createRegistry<PdfEditorComponent>();
}
