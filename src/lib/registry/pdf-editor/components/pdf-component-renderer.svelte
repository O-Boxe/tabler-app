<script lang="ts">
  import { pdfComponentTypeRegistry } from '../pdf-component-type-registry';
  import PdfComponentRenderer from './pdf-component-renderer.svelte';
  import type { PdfEditorRepository } from '../pdf-editor-repository';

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

  // The renderer only resolves the component type. The rendered component
  // subscribes to its own instance by ID, keeping its state reactive.
  const componentStore = repository.select(componentId);
</script>

{#if $componentStore}
  {@const definition = pdfComponentTypeRegistry.get($componentStore.type)}
  {#if definition}
    {@const View = definition.component}
    <View
      id={componentId}
      {selectedId}
      {onSelect}
      {onMove}
      {repository}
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
