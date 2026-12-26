import { createTypeRegistry } from '../registry';
import type { PdfComponentTypeDefinition } from './pdf-editor-types';
import * as PageType from './component-types/page';
import * as BoxType from './component-types/box';
import * as TextType from './component-types/text';

export function createPdfComponentTypeRegistry() {
  const registry = createTypeRegistry<PdfComponentTypeDefinition>();

  PageType.register(registry);
  BoxType.register(registry);
  TextType.register(registry);

  return registry;
}

export const pdfComponentTypeRegistry = createPdfComponentTypeRegistry();
