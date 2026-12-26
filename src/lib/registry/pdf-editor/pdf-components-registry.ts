import { createIdRegistry } from '../registry';
import type { PdfEditorComponent } from './pdf-editor-types';

/**
 * Stores every component instance belonging to the PDF document.
 * Components are indexed by numeric ID; parent/child relationships are stored as IDs.
 */
export const pdfComponentsRegistry = createIdRegistry<PdfEditorComponent>();

export function createPdfComponentsRegistry() {
  return createIdRegistry<PdfEditorComponent>();
}
