<script lang="ts">
  import type { PdfComponentRuntimeProps } from '../../../pdf-editor-types';

  let {
    id,
    selectedId = null,
    repository,
    onSelect,
    onMove,
    children
  }: PdfComponentRuntimeProps = $props();

  const componentStore = repository.select(id);
  const component = $derived($componentStore);
  const direction = $derived(String(component?.props.direction ?? 'column'));
  const gap = $derived(Number(component?.props.gap ?? 8));
  const padding = $derived(Number(component?.props.padding ?? 0));
  const background = $derived(String(component?.props.background ?? 'transparent'));
  let isDropTarget = $state(false);
</script>

{#if component}
  <div
    class="pdf-box min-w-0"
    class:pdf-editor-node-selected={selectedId === id}
    class:pdf-editor-node-drop-target={isDropTarget}
    style:display="flex"
    style:flex-direction={direction}
    style:gap={`${gap}px`}
    style:padding={`${padding}px`}
    style:background-color={background}
    draggable="true"
    role="group"
    tabindex="0"
    aria-label="Sélectionner la box"
    onclick={(event) => { event.stopPropagation(); onSelect?.(id); }}
    ondragstart={(event) => {
      event.dataTransfer?.setData('text/plain', String(id));
      if (event.dataTransfer) event.dataTransfer.effectAllowed = 'move';
    }}
    ondragover={(event) => { event.preventDefault(); event.stopPropagation(); isDropTarget = true; }}
    ondragleave={() => { isDropTarget = false; }}
    ondrop={(event) => {
      event.preventDefault();
      event.stopPropagation();
      isDropTarget = false;
      const sourceId = Number(event.dataTransfer?.getData('text/plain'));
      if (Number.isSafeInteger(sourceId) && sourceId > 0) onMove?.(sourceId, id);
    }}
    onkeydown={(event) => {
      if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault();
        event.stopPropagation();
        onSelect?.(id);
      }
    }}
  >
    {@render children?.()}
  </div>
{/if}

<style>
  .pdf-editor-node-selected { outline: 2px solid hsl(var(--primary)); outline-offset: 2px; }
  .pdf-editor-node-drop-target { outline: 2px dashed hsl(var(--primary)); outline-offset: 3px; }
  .pdf-box:hover:not(.pdf-editor-node-selected) { outline: 1px dashed hsl(var(--primary) / 0.55); outline-offset: 1px; }
</style>
