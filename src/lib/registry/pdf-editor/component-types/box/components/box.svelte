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

