import type { PdfEditorRepository } from '../pdf-editor-repository.svelte';
import type { PdfIteration } from '../pdf-editor-types';

export interface PdfVariableContextOption {
  id: string | null;
  name: string;
  depth: number;
}

/** Returns repetition contexts inherited from the component's ancestors. */
export function getAncestorRepetitionContexts(
  repository: PdfEditorRepository,
  componentId: number
): PdfVariableContextOption[] {
  const ancestors: number[] = [];
  let parentId = repository.findParentId(componentId);

  while (parentId !== undefined) {
    ancestors.unshift(parentId);
    parentId = repository.findParentId(parentId);
  }

  const contexts: PdfVariableContextOption[] = [
    { id: null, name: 'Données globales', depth: 0 }
  ];

  for (const ancestorId of ancestors) {
    const ancestor = repository.get(ancestorId);
    if (ancestor?.type !== 'box') continue;

    const repetition = ancestor.props.repetition as PdfIteration | undefined;
    if (!repetition?.id) continue;

    contexts.push({
      id: repetition.id,
      name: repetition.contextName || 'Répétition sans nom',
      depth: contexts.length
    });
  }

  return contexts;
}

/** Keeps a context reference only when it is globally or structurally accessible. */
export function isContextAccessible(
  contexts: PdfVariableContextOption[],
  contextId: string | null
): boolean {
  return contexts.some((context) => context.id === contextId);
}
