<script lang="ts">
  import ColorPicker from '../../components/color-picker/color-picker.svelte';
  import type { PdfEditorMenuRuntimeProps } from '../../pdf-editor-types';

  let { componentId, repository, onUpdate }: PdfEditorMenuRuntimeProps = $props();
  const componentStore = repository.select(componentId);
  const component = $derived($componentStore);
  const background = $derived(String(component?.props.background ?? '#ffffff'));
</script>

<div class="space-y-3">
  {#if background !== 'transparent'}
    <div class="space-y-1.5">
      <span class="text-xs font-medium">Couleur de fond</span>
      <ColorPicker value={background} onValueChange={(next) => onUpdate({ background: next })} />
    </div>
  {:else}
    <span class="text-xs font-medium">Fond transparent</span>
    <button class="text-xs text-muted-foreground underline underline-offset-2" onclick={() => onUpdate({ background: '#ffffff' })}>Choisir une couleur</button>
  {/if}
  <button class="text-xs text-muted-foreground underline underline-offset-2" onclick={() => onUpdate({ background: 'transparent' })}>Aucun fond</button>
</div>
