<script lang="ts">
  import type { PdfComponentViewProps } from '../../../pdf-editor-types';

  let { component }: PdfComponentViewProps = $props();

  const content = $derived(String(component.props.content ?? 'Texte'));
  const fontSize = $derived(Number(component.props.fontSize ?? 14));
  const textAlign = $derived(String(component.props.textAlign ?? 'left'));
  const color = $derived(String(component.props.color ?? '#111827'));
</script>

<p class="pdf-text whitespace-pre-wrap" style:font-size={`${fontSize}px`} style:text-align={textAlign} style:color={color}>
  {content}
</p>
