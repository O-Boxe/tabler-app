<script lang="ts">
  import ColorPicker from '../../components/color-picker/color-picker.svelte';
  import type { PdfEditorMenuRuntimeProps } from '../../pdf-editor-types';

  let { componentId, repository, onUpdate }: PdfEditorMenuRuntimeProps = $props();
  const componentStore = repository.select(componentId);
  const component = $derived($componentStore);
  const background = $derived(String(component?.props.background ?? '#ffffff'));
</script>

<div class="space-y-3 p-3">
  {#if component?.props.background !== undefined && component?.props.background !== null && component?.props.background !== 'transparent'}
    <ColorPicker value={background} onValueChange={(next) => onUpdate({ background: next })} />
  {/if}
</div>
