import { createTypeRegistry } from '../registry';
import type { PdfEditorMenuDefinition } from './pdf-editor-types';
import * as SpacingMenu from './menus/spacing';
import * as LayoutMenu from './menus/layout';
import * as BackgroundMenu from './menus/background';
import * as BorderMenu from './menus/border';
import * as RepetitionMenu from './menus/repetition';

export function createPdfEditorMenuRegistry() {
  const registry = createTypeRegistry<PdfEditorMenuDefinition>();

  SpacingMenu.register(registry);
  LayoutMenu.register(registry);
  BackgroundMenu.register(registry);
  BorderMenu.register(registry);
  RepetitionMenu.register(registry);

  return registry;
}

export const pdfEditorMenuRegistry = createPdfEditorMenuRegistry();
