<script lang="ts">
  import type { PdfComponentViewProps } from '../../../pdf-editor-types';

  let { component, children }: PdfComponentViewProps = $props();

  const format = $derived(String(component.props.format ?? 'A4'));
  const orientation = $derived(String(component.props.orientation ?? 'portrait'));
  const padding = $derived(Number(component.props.padding ?? 40));
</script>

<section
  class="pdf-page relative mx-auto overflow-hidden bg-white text-black shadow-md"
  data-format={format}
  data-orientation={orientation}
  style:aspect-ratio={orientation === 'landscape' ? '297 / 210' : '210 / 297'}
  style:padding={`${padding}px`}
>
  {@render children?.()}
</section>

<style>
  .pdf-page {
    width: 100%;
    max-width: 794px;
    min-height: 0;
  }
</style>
