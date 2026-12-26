<script lang="ts">
  import type { PdfComponentViewProps } from '../../../pdf-editor-types';

  let { component }: PdfComponentViewProps = $props();

  const content = $derived(String(component.props.content ?? 'Texte'));
  const fontSize = $derived(Number(component.props.fontSize ?? 14));
  const textAlign = $derived(String(component.props.textAlign ?? 'left'));
</script>

<p
  class="pdf-text"
  style:font-size={`${fontSize}px`}
  style:text-align={textAlign}
>
  {content}
</p>
