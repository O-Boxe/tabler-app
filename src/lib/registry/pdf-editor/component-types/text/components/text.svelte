<script lang="ts">
  import type { PdfComponentRuntimeProps } from '../../../pdf-editor-types';

  let {
    id,
    selectedId = null,
    repository,
    onSelect
  }: PdfComponentRuntimeProps = $props();

  const componentStore = repository.select(id);
  const component = $derived($componentStore);
  const content = $derived(String(component?.props.content ?? 'Texte'));
  const fontSize = $derived(Number(component?.props.fontSize ?? 14));
  const textAlign = $derived(String(component?.props.textAlign ?? 'left'));
  const color = $derived(String(component?.props.color ?? '#111827'));
</script>

{#if component}
  <p
    class="pdf-text whitespace-pre-wrap"
    class:pdf-editor-node-selected={selectedId === id}
    style:font-size={`${fontSize}px`}
    style:text-align={textAlign}
    style:color={color}
    role="group"
    tabindex="0"
    aria-label="Sélectionner le texte"
    onclick={(event) => { event.stopPropagation(); onSelect?.(id); }}
    onkeydown={(event) => {
      if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault();
        event.stopPropagation();
        onSelect?.(id);
      }
    }}
  >
    {content}
  </p>
{/if}

<style>
  .pdf-editor-node-selected { outline: 2px solid hsl(var(--primary)); outline-offset: 2px; }
  .pdf-text:hover:not(.pdf-editor-node-selected) { outline: 1px dashed hsl(var(--primary) / 0.55); outline-offset: 1px; }
</style>
