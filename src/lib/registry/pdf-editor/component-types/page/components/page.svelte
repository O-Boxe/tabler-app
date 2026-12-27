<script lang="ts">
  import { onMount } from 'svelte';
  import type { PdfComponentRuntimeProps } from '../../../pdf-editor-types';

  let { id, repository, restProps, children }: PdfComponentRuntimeProps = $props();

  const componentStore = repository.select(id);
  const component = $derived($componentStore);

  let pageElement = $state<HTMLElement | undefined>();
  let pageHeight = $state(1123);
  let pixelScale = $state(1);
  let contentHeight = $state(0);

  const format = $derived(String(component?.props.format ?? 'A4'));
  const orientation = $derived(String(component?.props.orientation ?? 'portrait'));
  const paddingBlockStart = $derived(Number(component?.props.paddingBlockStart ?? component?.props.padding ?? 40));
  const paddingBlockEnd = $derived(Number(component?.props.paddingBlockEnd ?? component?.props.padding ?? 40));
  const paddingInlineStart = $derived(Number(component?.props.paddingInlineStart ?? component?.props.padding ?? 40));
  const paddingInlineEnd = $derived(Number(component?.props.paddingInlineEnd ?? component?.props.padding ?? 40));
  const background = $derived(String(component?.props.background ?? '#ffffff'));
  const borderBlockStartWidth = $derived(Number(component?.props.borderBlockStartWidth ?? component?.props.borderWidth ?? 0));
  const borderBlockEndWidth = $derived(Number(component?.props.borderBlockEndWidth ?? component?.props.borderWidth ?? 0));
  const borderInlineStartWidth = $derived(Number(component?.props.borderInlineStartWidth ?? component?.props.borderWidth ?? 0));
  const borderInlineEndWidth = $derived(Number(component?.props.borderInlineEndWidth ?? component?.props.borderWidth ?? 0));
  const borderStyle = $derived(String(component?.props.borderStyle ?? 'solid'));
  const borderColor = $derived(String(component?.props.borderColor ?? '#d1d5db'));
  const borderStartStartRadius = $derived(Number(component?.props.borderStartStartRadius ?? component?.props.borderRadius ?? 0));
  const borderStartEndRadius = $derived(Number(component?.props.borderStartEndRadius ?? component?.props.borderRadius ?? 0));
  const borderEndStartRadius = $derived(Number(component?.props.borderEndStartRadius ?? component?.props.borderRadius ?? 0));
  const borderEndEndRadius = $derived(Number(component?.props.borderEndEndRadius ?? component?.props.borderRadius ?? 0));

  const pageRatio = $derived.by(() => {
    if (format === 'A5') return orientation === 'landscape' ? 148 / 210 : 210 / 148;
    if (format === 'Letter') return orientation === 'landscape' ? 8.5 / 11 : 11 / 8.5;
    return orientation === 'landscape' ? 210 / 297 : 297 / 210;
  });

  const referenceWidth = $derived.by(() => {
    if (format === 'A5') return orientation === 'landscape' ? 793.7008 : 559.3701;
    if (format === 'Letter') return orientation === 'landscape' ? 1056 : 816;
    return orientation === 'landscape' ? 1122.5197 : 793.7008;
  });

  function px(value: number): string {
    return `calc(${value} * var(--px) * 1px)`;
  }

  // The first page only reserves its bottom padding because content starts
  // after the top padding. Every following page reserves both vertical paddings.
  const firstPageContentHeight = $derived(Math.max(1, pageHeight - paddingBlockEnd * pixelScale));
  const nextPageContentHeight = $derived(
    Math.max(1, pageHeight - (paddingBlockStart + paddingBlockEnd) * pixelScale)
  );
  const pageBreaks = $derived(
    contentHeight > firstPageContentHeight
      ? Math.ceil((contentHeight - firstPageContentHeight) / nextPageContentHeight)
      : 0
  );

  // Recalculate the page height whenever its format or orientation changes.
  // ResizeObserver alone does not reliably fire when only the ratio changes.
  $effect(() => {
    const element = pageElement;
    const ratio = pageRatio;
    const reference = referenceWidth;
    if (!element) return;

    const updateScale = () => {
      const width = element.getBoundingClientRect().width;
      if (width > 0) {
        pixelScale = width / reference;
        pageHeight = width * ratio;
      }
    };
    updateScale();
    const observer = new ResizeObserver(updateScale);
    observer.observe(element);
    return () => observer.disconnect();
  });

  // Padding changes affect the usable height even when the page's outer size
  // remains unchanged, so recalculate without relying on ResizeObserver.
  $effect(() => {
    paddingBlockStart;
    paddingBlockEnd;
    if (pageElement) {
      contentHeight = Math.max(
        0,
        pageElement.scrollHeight - (paddingBlockStart + paddingBlockEnd) * pixelScale
      );
    }
  });

  onMount(() => {
    if (!pageElement) return;

    const measureContent = () => {
      if (!pageElement) return;

      // scrollHeight includes the page paddings; keep only the rendered content
      // height so the pagination calculation can apply the correct page capacity.
      contentHeight = Math.max(
        0,
        pageElement.scrollHeight - paddingBlockStart - paddingBlockEnd
      );
    };

    const observer = new ResizeObserver(measureContent);
    observer.observe(pageElement);
    measureContent();

    return () => observer.disconnect();
  });
</script>

{#if component}
  <section
    bind:this={pageElement}
    {...restProps}
    class:has-page-breaks={pageBreaks > 0}
    data-format={format}
    data-orientation={orientation}
    style:--page-height={`${pageHeight}px`}
    style:--px={pixelScale}
    style:min-height={`${pageHeight}px`}
    style:padding-block-start={px(paddingBlockStart)}
    style:padding-block-end={px(paddingBlockEnd)}
    style:padding-inline-start={px(paddingInlineStart)}
    style:padding-inline-end={px(paddingInlineEnd)}
    style:background-color={background}
    style:border-block-start-width={px(borderBlockStartWidth)}
    style:border-block-end-width={px(borderBlockEndWidth)}
    style:border-inline-start-width={px(borderInlineStartWidth)}
    style:border-inline-end-width={px(borderInlineEndWidth)}
    style:border-style={borderStyle}
    style:border-color={borderColor}
    style:border-start-start-radius={px(borderStartStartRadius)}
    style:border-start-end-radius={px(borderStartEndRadius)}
    style:border-end-start-radius={px(borderEndStartRadius)}
    style:border-end-end-radius={px(borderEndEndRadius)}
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

</style>
