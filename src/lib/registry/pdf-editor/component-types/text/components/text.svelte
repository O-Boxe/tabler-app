<script lang="ts">
  import type { PdfComponentRuntimeProps } from '../../../pdf-editor-types';

  let { id, repository, restProps }: PdfComponentRuntimeProps = $props();

  const componentStore = repository.select(id);
  const component = $derived($componentStore);
  const content = $derived(String(component?.props.content ?? 'Texte'));
  const fontSize = $derived(Number(component?.props.fontSize ?? 14));
  const textAlign = $derived(String(component?.props.textAlign ?? 'left'));
  const color = $derived(String(component?.props.color ?? '#111827'));
</script>

{#if component}
  <p
    {...restProps}
    style:font-size={`${fontSize}px`}
    style:text-align={textAlign}
    style:color={color}
  >
    {content}
  </p>
{/if}

