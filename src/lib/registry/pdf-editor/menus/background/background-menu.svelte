<script lang="ts">
  import type { PdfEditorMenuRuntimeProps } from '../../pdf-editor-types';

  let { componentId, repository, onUpdate }: PdfEditorMenuRuntimeProps = $props();
  const componentStore = repository.select(componentId);
  const component = $derived($componentStore);
  const background = $derived(String(component?.props.background ?? '#ffffff'));
</script>

<div class="space-y-2">
  <label class="block space-y-1.5">
    <span class="text-xs font-medium">Couleur de fond</span>
    <div class="flex h-9 items-center gap-2 rounded-md border px-2">
      <input type="color" class="size-6 cursor-pointer border-0 bg-transparent p-0" value={background === 'transparent' ? '#ffffff' : background} oninput={(event) => onUpdate({ background: event.currentTarget.value })} />
      <span class="text-xs text-muted-foreground">{background}</span>
    </div>
  </label>
  <button class="text-xs text-muted-foreground underline underline-offset-2" onclick={() => onUpdate({ background: 'transparent' })}>Aucun fond</button>
</div>
