import type { PdfEditorComponent } from './pdf-editor-types';
import { pdfComponentTypeRegistry } from './pdf-component-type-registry';
import {
  pdfComponentsRegistry,
  createPdfComponentsRegistry
} from './pdf-components-registry';

export function createPdfEditorRepository(
  components = createPdfComponentsRegistry()
) {
  function create(
    type: string,
    props: Record<string, unknown> = {}
  ): number {
    if (!pdfComponentTypeRegistry.has(type)) {
      throw new Error(`Unknown PDF component type: ${type}`);
    }

    return components.create({ type, props, children: [] });
  }

  function addChild(parentId: number, childId: number) {
    const parent = components.get(parentId);
    const child = components.get(childId);

    if (!parent) throw new Error(`PDF parent component not found: ${parentId}`);
    if (!child) throw new Error(`PDF child component not found: ${childId}`);
    if (parentId === childId) throw new Error('A component cannot be its own child.');
    if (parent.children.includes(childId)) return;

    components.update(parentId, {
      children: [...parent.children, childId]
    });
  }

  function removeChild(parentId: number, childId: number) {
    const parent = components.get(parentId);
    if (!parent) return;

    components.update(parentId, {
      children: parent.children.filter((id) => id !== childId)
    });
  }

  return {
    ...components,
    create,
    addChild,
    removeChild
  };
}

/** Default document repository backed by the shared component instances registry. */
export const pdfEditorRepository = createPdfEditorRepository(pdfComponentsRegistry);
