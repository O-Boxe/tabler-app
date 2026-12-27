import type { PdfEditorRepository } from '../pdf-editor-repository.svelte';
import type { PdfIteration } from '../pdf-editor-types';

export interface PdfVariableContextOption {
  id: string | null;
  name: string;
  depth: number;
}

/**
 * Returns the logical context chain available at a component location.
 * Physical nesting only identifies the nearest repetition; parentContextId
 * determines which outer contexts are actually inherited.
 */
export function getAncestorRepetitionContexts(
  repository: PdfEditorRepository,
  componentId: number
): PdfVariableContextOption[] {
  repository.contextVersion;
  const ancestors: number[] = [];
  let parentId = repository.findParentId(componentId);

  while (parentId !== undefined) {
    ancestors.unshift(parentId);
    parentId = repository.findParentId(parentId);
  }

  const repetitions = new Map<string, PdfIteration>();
  for (const ancestorId of ancestors) {
    const ancestor = repository.get(ancestorId);
    if (ancestor?.type !== 'box') continue;

    const repetition = ancestor.props.repetition as PdfIteration | undefined;
    if (repetition?.id) repetitions.set(repetition.id, repetition);
  }

  const nearestRepetition = [...ancestors]
    .reverse()
    .map((ancestorId) => repository.get(ancestorId))
    .find((ancestor) => {
      if (ancestor?.type !== 'box') return false;
      const repetition = ancestor.props.repetition as PdfIteration | undefined;
      return !!repetition?.id;
    });

  const nearest = nearestRepetition?.props.repetition as PdfIteration | undefined;
  const chain: PdfIteration[] = [];
  const visited = new Set<string>();
  let current = nearest;

  while (current?.id && !visited.has(current.id)) {
    visited.add(current.id);
    chain.push(current);
    current = current.parentContextId
      ? repetitions.get(current.parentContextId)
      : undefined;
  }

  const orderedChain = chain.reverse();
  return [
    { id: null, name: 'Données globales', depth: 0 },
    ...orderedChain.map((context, index) => ({
      id: context.id,
      name: context.contextName || 'Répétition sans nom',
      depth: index + 1
    }))
  ];
}

/** Keeps a context reference only when it is globally or logically accessible. */
export function isContextAccessible(
  contexts: PdfVariableContextOption[],
  contextId: string | null
): boolean {
  return contexts.some((context) => context.id === contextId);
}
