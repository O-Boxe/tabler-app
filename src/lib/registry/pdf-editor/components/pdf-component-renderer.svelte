<script lang="ts">
  import { pdfComponentTypeRegistry } from '../pdf-component-type-registry';
  import PdfComponentRenderer from './pdf-component-renderer.svelte';
  import type { PdfEditorRepository } from '../pdf-editor-repository.svelte';

  let {
    componentId,
    selectedId = null,
    onSelect,
    onMove,
    repository
  }: {
    componentId: number;
    selectedId?: number | null;
    onSelect?: (id: number) => void;
    onMove?: (componentId: number, targetParentId: number) => void;
    repository: PdfEditorRepository;
  } = $props();

  // The renderer resolves the instance and owns every editor interaction.
  // The component type only receives the resulting DOM attributes.
  const componentStore = repository.select(componentId);
  let isDropTarget = $state(false);

  function handleClick(event: MouseEvent) {
    event.stopPropagation();

    if (event.ctrlKey) {
      const parentId = repository.findParentId(componentId);
      onSelect?.(parentId ?? componentId);
      return;
    }

    onSelect?.(componentId);
  }

  function handleKeydown(event: KeyboardEvent) {
    if (event.key !== 'Enter' && event.key !== ' ') return;

    event.preventDefault();
    event.stopPropagation();
    onSelect?.(componentId);
  }

  function handleDragStart(event: DragEvent) {
    event.stopPropagation();

    if (!event.dataTransfer) return;

    event.dataTransfer.setData('text/plain', String(componentId));
    event.dataTransfer.effectAllowed = 'move';
  }

  function handleDragOver(event: DragEvent) {
    event.preventDefault();
    event.stopPropagation();
    isDropTarget = true;

    if (event.dataTransfer) event.dataTransfer.dropEffect = 'move';
  }

  function handleDragLeave(event: DragEvent) {
    event.stopPropagation();
    isDropTarget = false;
  }

  function handleDrop(event: DragEvent) {
    event.preventDefault();
    event.stopPropagation();
    isDropTarget = false;

    const sourceId = Number(event.dataTransfer?.getData('text/plain'));
    if (Number.isSafeInteger(sourceId) && sourceId > 0 && sourceId !== componentId) {
      onMove?.(sourceId, componentId);
    }
  }

  function handleDragEnd() {
    isDropTarget = false;
  }

  const componentClass = $derived.by(() => {
    switch ($componentStore?.type) {
      case 'page': return 'pdf-page relative mx-auto bg-white text-black';
      case 'box': return 'pdf-box min-w-0';
      case 'text': return 'pdf-text whitespace-pre-wrap';
      default: return '';
    }
  });

  const restProps = $derived({
    style: repository.paddingPreviewId === componentId
      ? [
          `--pdf-padding-preview-block-start: ${Number($componentStore?.props.paddingBlockStart ?? $componentStore?.props.padding ?? 0)}px`,
          `--pdf-padding-preview-block-end: ${Number($componentStore?.props.paddingBlockEnd ?? $componentStore?.props.padding ?? 0)}px`,
          `--pdf-padding-preview-inline-start: ${Number($componentStore?.props.paddingInlineStart ?? $componentStore?.props.padding ?? 0)}px`,
          `--pdf-padding-preview-inline-end: ${Number($componentStore?.props.paddingInlineEnd ?? $componentStore?.props.padding ?? 0)}px`
        ].join('; ')
      : undefined,
    class: [
      repository.paddingPreviewId === componentId ? 'pdf-padding-preview' : '',
      'pdf-component-node',
      componentClass,
      selectedId === componentId ? 'pdf-editor-node-selected' : '',
      isDropTarget ? 'pdf-editor-node-drop-target' : ''
    ].filter(Boolean).join(' '),
    onclick: handleClick,
    'data-pdf-component-id': componentId,
    onkeydown: handleKeydown,
    ondragstart: handleDragStart,
    ondragover: handleDragOver,
    ondragleave: handleDragLeave,
    ondrop: handleDrop,
    ondragend: handleDragEnd,
    draggable: true,
    tabindex: 0,
    role: 'group',
    'aria-label': 'Sélectionner le composant'
  });
</script>

{#if $componentStore}
  {@const definition = pdfComponentTypeRegistry.get($componentStore.type)}
  {#if definition}
    {@const View = definition.component}
    <View
      id={componentId}
      {repository}
      {restProps}
    >
      {#snippet children()}
        {#if $componentStore}
          {#each $componentStore.children as childId (childId)}
            <PdfComponentRenderer
              componentId={childId}
              {selectedId}
              {onSelect}
              {onMove}
              {repository}
            />
          {/each}
        {/if}
      {/snippet}
    </View>
  {/if}
{/if}

<style>
  :global(.pdf-component-node) {
    position: relative;
  }

  :global(.pdf-component-node.pdf-padding-preview) {
    overflow: clip;
  }

  :global(.pdf-component-node.pdf-padding-preview::before) {
    position: absolute;
    z-index: 5;
    inset: 0;
    box-sizing: border-box;
    border-block-start: var(--pdf-padding-preview-block-start) solid var(--primary);
    border-block-end: var(--pdf-padding-preview-block-end) solid var(--primary);
    border-inline-start: var(--pdf-padding-preview-inline-start) solid var(--primary);
    border-inline-end: var(--pdf-padding-preview-inline-end) solid var(--primary);
    opacity: 0.2;
    content: '';
    pointer-events: none;
  }

  :global(.pdf-component-node.pdf-editor-node-selected) {
    outline: 1.5px solid var(--primary);
    z-index: 1;
  }

  :global(.pdf-component-node.pdf-editor-node-drop-target) {
    outline: 1px dashed var(--primary);
    z-index: 2;
  }

  :global(.pdf-component-node:hover:not(.pdf-editor-node-selected):not(:has(.pdf-component-node:hover))) {
    outline: 1px dashed var(--primary);
  }
</style>
