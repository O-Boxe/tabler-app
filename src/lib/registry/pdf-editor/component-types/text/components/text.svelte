<script lang="ts">
  import type { PdfComponentRuntimeProps } from '../../../pdf-editor-types';

  let { id, repository, restProps }: PdfComponentRuntimeProps = $props();

  const componentStore = repository.select(id);
  const component = $derived($componentStore);
  const content = $derived(String(component?.props.content ?? 'Texte'));
  const fontSize = $derived(Number(component?.props.fontSize ?? 14));
  const textAlign = $derived(String(component?.props.textAlign ?? 'left'));
  const color = $derived(String(component?.props.color ?? '#111827'));
  const paddingBlockStart = $derived(Number(component?.props.paddingBlockStart ?? component?.props.padding ?? 0));
  const paddingBlockEnd = $derived(Number(component?.props.paddingBlockEnd ?? component?.props.padding ?? 0));
  const paddingInlineStart = $derived(Number(component?.props.paddingInlineStart ?? component?.props.padding ?? 0));
  const paddingInlineEnd = $derived(Number(component?.props.paddingInlineEnd ?? component?.props.padding ?? 0));
  const background = $derived(String(component?.props.background ?? 'transparent'));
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
</script>

{#if component}
  <p
    {...restProps}
    style:font-size={`${fontSize}px`}
    style:text-align={textAlign}
    style:color={color}
    style:padding-block-start={`${paddingBlockStart}px`}
    style:padding-block-end={`${paddingBlockEnd}px`}
    style:padding-inline-start={`${paddingInlineStart}px`}
    style:padding-inline-end={`${paddingInlineEnd}px`}
    style:background-color={background}
    style:border-block-start-width={`${borderBlockStartWidth}px`}
    style:border-block-end-width={`${borderBlockEndWidth}px`}
    style:border-inline-start-width={`${borderInlineStartWidth}px`}
    style:border-inline-end-width={`${borderInlineEndWidth}px`}
    style:border-style={borderStyle}
    style:border-color={borderColor}
    style:border-start-start-radius={`${borderStartStartRadius}px`}
    style:border-start-end-radius={`${borderStartEndRadius}px`}
    style:border-end-start-radius={`${borderEndStartRadius}px`}
    style:border-end-end-radius={`${borderEndEndRadius}px`}
  >
    {content}
  </p>
{/if}

