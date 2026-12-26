<script lang="ts">
  import PdfComponentRenderer from './pdf-component-renderer.svelte';
  import { pdfComponentTypeRegistry } from '../pdf-component-type-registry';
  import { pdfEditorRepository } from '../pdf-editor-repository';

  let { componentId }: { componentId: number } = $props();

  const componentStore = pdfEditorRepository.select(componentId);
</script>

{#if $componentStore}
  {@const definition = pdfComponentTypeRegistry.get($componentStore.type)}
  {#if definition}
    {@const View = definition.component}
    <View component={$componentStore}>
      {#snippet children()}
        {#each $componentStore.children as childId (childId)}
          <PdfComponentRenderer componentId={childId} />
        {/each}
      {/snippet}
    </View>
  {/if}
{/if}
