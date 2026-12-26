<script lang="ts">
  import { onMount } from 'svelte';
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

  let pageElement = $state<HTMLElement | undefined>();
  let pageHeight = $state(1123);
  let contentHeight = $state(0);

  const format = $derived(String(component?.props.format ?? 'A4'));
  const orientation = $derived(String(component?.props.orientation ?? 'portrait'));
  const padding = $derived(Number(component?.props.padding ?? 40));

  const pageRatio = $derived.by(() => {
    if (format === 'A5') return orientation === 'landscape' ? 148 / 210 : 210 / 148;
    if (format === 'Letter') return orientation === 'landscape' ? 8.5 / 11 : 11 / 8.5;
    return orientation === 'landscape' ? 210 / 297 : 297 / 210;
  });

  const pageBreaks = $derived(
    pageHeight > 0 ? Math.max(0, Math.ceil(contentHeight / pageHeight) - 1) : 0
  );

  onMount(() => {
    if (!pageElement) return;

    const measure = () => {
      if (!pageElement) return;
      const width = pageElement.getBoundingClientRect().width;
      if (width > 0) pageHeight = width * pageRatio;
      contentHeight = pageElement.scrollHeight;
    };

    const observer = new ResizeObserver(measure);
    observer.observe(pageElement);
    measure();

    return () => observer.disconnect();
  });
</script>

{#if component}
  <section
    bind:this={pageElement}
    class="pdf-page relative mx-auto bg-white text-black"
    class:pdf-editor-node-selected={selectedId === id}
    class:has-page-breaks={pageBreaks > 0}
    data-format={format}
    data-orientation={orientation}
    style:--page-height={`${pageHeight}px`}
    style:min-height={`${pageHeight}px`}
    style:padding={`${padding}px`}
    role="group"
    tabindex="0"
    aria-label="Sélectionner la page"
    onclick={(event) => { event.stopPropagation(); onSelect?.(id); }}
    ondragover={(event) => { event.preventDefault(); event.stopPropagation(); }}
    ondrop={(event) => {
      event.preventDefault();
      event.stopPropagation();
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
  </section>
{/if}

<style>
  .pdf-page {
    width: 100%;
    max-width: 794px;
    box-sizing: border-box;
    isolation: isolate;
    box-shadow: 0 8px 24px rgb(0 0 0 / 0.12);
    background-color: white;
  }

  .pdf-page.has-page-breaks {
    background-image: repeating-linear-gradient(
      to bottom,
      transparent 0,
      transparent calc(var(--page-height) - 2px),
      rgb(234 88 12 / 0.8) calc(var(--page-height) - 2px),
      rgb(234 88 12 / 0.8) var(--page-height)
    );
    background-size: 100% var(--page-height);
  }

  .pdf-editor-node-selected { outline: 2px solid hsl(var(--primary)); outline-offset: 2px; }
</style>
