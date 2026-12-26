<script lang="ts">
  import { pdfComponentTypeRegistry } from '../pdf-component-type-registry';
  import PdfComponentRenderer from './pdf-component-renderer.svelte';
  import type { PdfEditorRepository } from '../pdf-editor-repository';

  let isDropTarget = $state(false);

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

  const componentStore = repository.select(componentId);
</script>

{#if $componentStore}
  {@const definition = pdfComponentTypeRegistry.get($componentStore.type)}
  {#if definition}
    {@const View = definition.component}
    <div
      class="pdf-editor-node relative min-w-0"
      class:pdf-editor-node-selected={selectedId === componentId}
      class:pdf-editor-node-drop-target={isDropTarget}
      draggable={$componentStore.type !== 'page'}
      role="button"
      tabindex="0"
      aria-label={`Sélectionner ${definition.name}`}
      onclick={(event) => { event.stopPropagation(); onSelect?.(componentId); }}
      ondragstart={(event) => {
        event.dataTransfer?.setData('text/plain', String(componentId));
        if (event.dataTransfer) event.dataTransfer.effectAllowed = 'move';
      }}
      ondragover={(event) => {
        if (definition.canHaveChildren) {
          event.preventDefault();
          event.stopPropagation();
          isDropTarget = true;
        }
      }}
      ondragleave={() => { isDropTarget = false; }}
      ondrop={(event) => {
        event.preventDefault();
        event.stopPropagation();
        isDropTarget = false;
        const sourceId = Number(event.dataTransfer?.getData('text/plain'));
        if (Number.isSafeInteger(sourceId) && sourceId > 0) onMove?.(sourceId, componentId);
      }}
      onkeydown={(event) => {
        if (event.key === 'Enter' || event.key === ' ') {
          event.preventDefault();
          event.stopPropagation();
          onSelect?.(componentId);
        }
      }}
    >
      <View component={$componentStore}>
        {#snippet children()}
          {#each $componentStore.children as childId (childId)}
            <PdfComponentRenderer componentId={childId} {selectedId} {onSelect} {onMove} {repository} />
          {/each}
        {/snippet}
      </View>
    </div>
  {/if}
{/if}

<style>
  .pdf-editor-node-selected {
    outline: 2px solid hsl(var(--primary));
    outline-offset: 2px;
  }
  .pdf-editor-node-drop-target {
    outline: 2px dashed hsl(var(--primary));
    outline-offset: 3px;
  }
  .pdf-editor-node:hover:not(.pdf-editor-node-selected) {
    outline: 1px dashed hsl(var(--primary) / 0.55);
    outline-offset: 1px;
  }
</style>
