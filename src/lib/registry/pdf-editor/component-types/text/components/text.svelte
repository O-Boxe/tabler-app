<script lang="ts">
  import type { PdfComponentRuntimeProps } from '../../../pdf-editor-types';

  let { id, repository, restProps }: PdfComponentRuntimeProps = $props();

  const componentStore = repository.select(id);
  const component = $derived($componentStore);
  const content = $derived(String(component?.props.content ?? 'Texte'));
  const fontSize = $derived(Number(component?.props.fontSize ?? 14));
  const textAlign = $derived(String(component?.props.textAlign ?? 'left'));
  const color = $derived(String(component?.props.color ?? '#111827'));
  const padding = $derived(Number(component?.props.padding ?? 0));
  const margin = $derived(Number(component?.props.margin ?? 0));
  const background = $derived(String(component?.props.background ?? 'transparent'));
  const borderWidth = $derived(Number(component?.props.borderWidth ?? 0));
  const borderStyle = $derived(String(component?.props.borderStyle ?? 'solid'));
  const borderColor = $derived(String(component?.props.borderColor ?? '#d1d5db'));
  const borderRadius = $derived(Number(component?.props.borderRadius ?? 0));
</script>

{#if component}
  <p
    {...restProps}
    style:font-size={`${fontSize}px`}
    style:text-align={textAlign}
    style:color={color}
    style:padding={`${padding}px`}
    style:margin={`${margin}px`}
    style:background-color={background}
    style:border-width={`${borderWidth}px`}
    style:border-style={borderStyle}
    style:border-color={borderColor}
    style:border-radius={`${borderRadius}px`}
  >
    {content}
  </p>
{/if}

