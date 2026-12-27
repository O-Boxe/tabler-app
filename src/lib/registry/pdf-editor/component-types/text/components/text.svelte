<script lang="ts">
  import type { PdfComponentRuntimeProps, PdfComponentVariable } from '../../../pdf-editor-types';
  import { renderVariablePreview } from '../../../variables/variable-helpers';

  let { id, repository, restProps }: PdfComponentRuntimeProps = $props();

  const componentStore = repository.select(id);
  const component = $derived($componentStore);
  const variables = $derived((component?.variables ?? []) as PdfComponentVariable[]);
  const content = $derived(
    renderVariablePreview(String(component?.props.content ?? 'Texte'), variables)
  );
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

  function px(value: number): string {
    return `calc(${value} * var(--px) * 1px)`;
  }
</script>

{#if component}
  <p
    {...restProps}
    style:font-family="Arial, Helvetica, sans-serif"
    style:font-size={px(fontSize)}
    style:font-weight="400"
    style:font-style="normal"
    style:line-height="1.2"
    style:letter-spacing="0px"
    style:font-kerning="normal"
    style:text-align={textAlign}
    style:color={color}
    style:font-synthesis="none"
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
    {content}
  </p>
{/if}
