<script lang="ts">
  import type { PdfComponentViewProps } from '../../../pdf-editor-types';

  let { component, children }: PdfComponentViewProps = $props();

  const direction = $derived(String(component.props.direction ?? 'column'));
  const gap = $derived(Number(component.props.gap ?? 0));
</script>

<div
  class="pdf-box"
  style:display="flex"
  style:flex-direction={direction}
  style:gap={`${gap}px`}
>
  {@render children?.()}
</div>
