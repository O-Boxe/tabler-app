<script lang="ts">
  import { pdfComponentTypeRegistry } from '../pdf-component-type-registry';
  import PdfComponentRenderer from './pdf-component-renderer.svelte';
  import type { PdfEditorRepository } from '../pdf-editor-repository';

  let {
    componentId,
    selectedId = null,
    onSelect,
    repository
  }: {
    componentId: number;
    selectedId?: number | null;
    onSelect?: (id: number) => void;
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
      role="button"
      tabindex="0"
      aria-label={`Sélectionner ${definition.name}`}
      onclick={(event) => { event.stopPropagation(); onSelect?.(componentId); }}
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
            <PdfComponentRenderer componentId={childId} {selectedId} {onSelect} {repository} />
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
  .pdf-editor-node:hover:not(.pdf-editor-node-selected) {
    outline: 1px dashed hsl(var(--primary) / 0.55);
    outline-offset: 1px;
  }
</style>
