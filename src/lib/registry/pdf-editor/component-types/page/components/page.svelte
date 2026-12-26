<script lang="ts">
  import { onMount } from 'svelte';
  import type { PdfComponentViewProps } from '../../../pdf-editor-types';

  let { component, children }: PdfComponentViewProps = $props();

  let pageElement = $state<HTMLElement | undefined>();
  let contentElement = $state<HTMLElement | undefined>();
  let pageHeight = $state(1123);
  let contentHeight = $state(0);

  const format = $derived(String(component.props.format ?? 'A4'));
  const orientation = $derived(String(component.props.orientation ?? 'portrait'));
  const padding = $derived(Number(component.props.padding ?? 40));

  const pageRatio = $derived.by(() => {
    if (format === 'A5') return orientation === 'landscape' ? 148 / 210 : 210 / 148;
    if (format === 'Letter') return orientation === 'landscape' ? 8.5 / 11 : 11 / 8.5;
    return orientation === 'landscape' ? 210 / 297 : 297 / 210;
  });

  const pageBreaks = $derived(
    pageHeight > 0 ? Math.max(0, Math.ceil(contentHeight / pageHeight) - 1) : 0
  );

  onMount(() => {
    if (!pageElement || !contentElement) return;

    const measure = () => {
      const width = pageElement?.getBoundingClientRect().width ?? 0;
      const height = contentElement?.getBoundingClientRect().height ?? 0;
      if (width > 0) pageHeight = width * pageRatio;
      contentHeight = height;
    };

    const observer = new ResizeObserver(measure);
    observer.observe(pageElement);
    observer.observe(contentElement);
    measure();

    return () => observer.disconnect();
  });
</script>

<section
  bind:this={pageElement}
  class="pdf-page relative mx-auto bg-white text-black shadow-md"
  data-format={format}
  data-orientation={orientation}
  style:--page-height={`${pageHeight}px`}
>
  <div bind:this={contentElement} class="pdf-page-content relative" style:padding={`${padding}px`}>
    {@render children?.()}
  </div>

  <div class="pdf-page-breaks" aria-hidden="true">
    {#each Array.from({ length: pageBreaks }, (_, index) => index + 1) as pageNumber (pageNumber)}
      <div class="pdf-page-break" style:top={`${pageNumber * pageHeight}px`}>
        <span>SAUT DE PAGE ESTIMÉ · PAGE {pageNumber + 1}</span>
      </div>
    {/each}
  </div>
</section>

<style>
  .pdf-page {
    width: 100%;
    max-width: 794px;
    min-height: var(--page-height);
    overflow: visible;
    isolation: isolate;
  }

  .pdf-page-content {
    min-height: var(--page-height);
    box-sizing: border-box;
  }

  .pdf-page-breaks {
    position: absolute;
    inset: 0;
    overflow: visible;
    pointer-events: none;
    z-index: 20;
  }

  .pdf-page-break {
    position: absolute;
    left: 0;
    right: 0;
    border-top: 2px dashed rgb(234 88 12 / 75%);
    height: 0;
  }

  .pdf-page-break span {
    position: absolute;
    top: -11px;
    right: 12px;
    padding: 3px 7px;
    border-radius: 4px;
    background: rgb(234 88 12);
    color: white;
    font: 600 9px/1.2 system-ui, sans-serif;
    letter-spacing: 0.04em;
  }
</style>
