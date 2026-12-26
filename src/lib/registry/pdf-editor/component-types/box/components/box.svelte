<script lang="ts">
  import type { PdfComponentRuntimeProps } from '../../../pdf-editor-types';

  let { id, repository, restProps, children }: PdfComponentRuntimeProps = $props();

  const componentStore = repository.select(id);
  const component = $derived($componentStore);
  const direction = $derived(String(component?.props.direction ?? 'column'));
  const gap = $derived(Number(component?.props.gap ?? 8));
  const padding = $derived(Number(component?.props.padding ?? 0));
  const margin = $derived(Number(component?.props.margin ?? 0));
  const background = $derived(String(component?.props.background ?? 'transparent'));
  const alignItems = $derived(String(component?.props.alignItems ?? 'stretch'));
  const justifyContent = $derived(String(component?.props.justifyContent ?? 'flex-start'));
  const borderWidth = $derived(Number(component?.props.borderWidth ?? 0));
  const borderStyle = $derived(String(component?.props.borderStyle ?? 'solid'));
  const borderColor = $derived(String(component?.props.borderColor ?? '#d1d5db'));
  const borderRadius = $derived(Number(component?.props.borderRadius ?? 0));
</script>

{#if component}
  <div
    {...restProps}
    style:display="flex"
    style:flex-direction={direction}
    style:align-items={alignItems}
    style:justify-content={justifyContent}
    style:gap={`${gap}px`}
    class:pdf-padding-preview={repository.paddingPreviewId === id}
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
  </div>
{/if}

<style>
  .pdf-padding-preview {
    position: relative;
    overflow: clip;
  }

  .pdf-padding-preview::before {
    position: absolute;
    z-index: 5;
    inset: 0;
    border: var(--pdf-padding) solid var(--primary);
    opacity: .2;
    content: '';
    pointer-events: none;
    width: 100%;
    height: 100%;
  }
</style>
