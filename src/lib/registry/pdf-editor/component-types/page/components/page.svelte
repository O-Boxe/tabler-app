<script lang="ts">
  import { onMount } from 'svelte';
  import type { PdfComponentRuntimeProps } from '../../../pdf-editor-types';

  let { id, repository, restProps, children }: PdfComponentRuntimeProps = $props();

  const componentStore = repository.select(id);
  const component = $derived($componentStore);

  let pageElement = $state<HTMLElement | undefined>();
  let pageHeight = $state(1123);
  let contentHeight = $state(0);

  const format = $derived(String(component?.props.format ?? 'A4'));
  const orientation = $derived(String(component?.props.orientation ?? 'portrait'));
  const padding = $derived(Number(component?.props.padding ?? 40));
  const margin = $derived(Number(component?.props.margin ?? 0));
  const background = $derived(String(component?.props.background ?? '#ffffff'));
  const borderWidth = $derived(Number(component?.props.borderWidth ?? 0));
  const borderStyle = $derived(String(component?.props.borderStyle ?? 'solid'));
  const borderColor = $derived(String(component?.props.borderColor ?? '#d1d5db'));
  const borderRadius = $derived(Number(component?.props.borderRadius ?? 0));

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
    {...restProps}
    class:has-page-breaks={pageBreaks > 0}
    class:pdf-padding-preview={repository.paddingPreviewId === id}
    data-format={format}
    data-orientation={orientation}
    style:--page-height={`${pageHeight}px`}
    style:min-height={`${pageHeight}px`}
    style:--pdf-padding={`${padding}px`}
    style:padding={`${padding}px`}
    style:margin={`${margin}px`}
    style:background-color={background}
    style:border-width={`${borderWidth}px`}
    style:border-style={borderStyle}
    style:border-color={borderColor}
    style:border-radius={`${borderRadius}px`}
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


  .pdf-page.pdf-padding-preview {
    position: relative;
  }

  .pdf-page.pdf-padding-preview::before {
    position: absolute;
    z-index: 5;
    inset: 0;
    border: var(--pdf-padding) solid hsl(var(--accent) / 0.55);
    content: '';
    pointer-events: none;
  }
</style>
