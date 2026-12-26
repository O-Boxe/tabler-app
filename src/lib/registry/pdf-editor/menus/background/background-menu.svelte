<script lang="ts">
  import { Minus, Plus } from '@lucide/svelte';
  import ColorPicker from '../../components/color-picker/color-picker.svelte';
  import type { PdfEditorMenuRuntimeProps } from '../../pdf-editor-types';

  let { componentId, repository, onUpdate }: PdfEditorMenuRuntimeProps = $props();
  const componentStore = repository.select(componentId);
  const component = $derived($componentStore);
  const hasBackground = $derived(
    component?.props.background !== undefined &&
    component?.props.background !== null &&
    component?.props.background !== 'transparent'
  );
  const background = $derived(String(component?.props.background ?? '#ffffff'));
</script>

<div class="space-y-3">
  <div class="flex items-center justify-between">
    <span class="text-xs font-medium">Fond</span>
    {#if hasBackground}
      <button
        type="button"
        aria-label="Supprimer le fond"
        title="Supprimer le fond"
        class="inline-flex size-6 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
        onclick={() => onUpdate({ background: 'transparent' })}
      >
        <Minus class="size-3" />
      </button>
    {:else}
      <button
        type="button"
        aria-label="Ajouter un fond"
        title="Ajouter un fond"
        class="inline-flex size-6 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
        onclick={() => onUpdate({ background: '#ffffff' })}
      >
        <Plus class="size-3" />
      </button>
    {/if}
  </div>

  {#if hasBackground}
    <ColorPicker value={background} onValueChange={(next) => onUpdate({ background: next })} />
  {/if}
</div>
