<script lang="ts">
  import type { PdfComponentRuntimeProps } from '../../../pdf-editor-types';

  let { id, repository, restProps, children }: PdfComponentRuntimeProps = $props();

  const componentStore = repository.select(id);
  const component = $derived($componentStore);
  const direction = $derived(String(component?.props.direction ?? 'column'));
  const gap = $derived(Number(component?.props.gap ?? 8));
  const padding = $derived(Number(component?.props.padding ?? 0));
  const background = $derived(String(component?.props.background ?? 'transparent'));
</script>

{#if component}
  <div
    class="pdf-box min-w-0"
    {...restProps}
    style:display="flex"
    style:flex-direction={direction}
    style:gap={`${gap}px`}
    style:padding={`${padding}px`}
    style:background-color={background}
  >
    {@render children?.()}
  </div>
{/if}

<style>
  .pdf-editor-node-selected { outline: 2px solid hsl(var(--primary)); outline-offset: 2px; }
  .pdf-editor-node-drop-target { outline: 2px dashed hsl(var(--primary)); outline-offset: 3px; }
  .pdf-box:hover:not(.pdf-editor-node-selected) { outline: 1px dashed hsl(var(--primary) / 0.55); outline-offset: 1px; }
</style>
