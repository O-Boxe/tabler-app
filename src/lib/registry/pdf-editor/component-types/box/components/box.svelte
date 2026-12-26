<script lang="ts">
  import type { PdfComponentViewProps } from '../../../pdf-editor-types';

  let { component, children }: PdfComponentViewProps = $props();

  const direction = $derived(String(component.props.direction ?? 'column'));
  const gap = $derived(Number(component.props.gap ?? 8));
  const padding = $derived(Number(component.props.padding ?? 0));
  const background = $derived(String(component.props.background ?? 'transparent'));
</script>

<div
  class="pdf-box min-w-0"
  style:display="flex"
  style:flex-direction={direction}
  style:gap={`${gap}px`}
  style:padding={`${padding}px`}
  style:background-color={background}
>
  {@render children?.()}
</div>
