<script lang="ts">
  import { Minus, Plus } from '@lucide/svelte';
  import { Button } from '#lib/components/ui/button';
  import type { PdfEditorMenuRuntimeProps } from '../../pdf-editor-types';
  let { componentId, repository, onUpdate }: PdfEditorMenuRuntimeProps = $props();
  const store = repository.select(componentId);
  const component = $derived($store);
  const hasBorder = $derived(['borderBlockStartWidth','borderBlockEndWidth','borderInlineStartWidth','borderInlineEndWidth'].some((key) => Number(component?.props[key] ?? component?.props.borderWidth ?? 0) > 0));
  function toggle() {
    if (hasBorder) onUpdate({ borderWidth: 0, borderBlockStartWidth: 0, borderBlockEndWidth: 0, borderInlineStartWidth: 0, borderInlineEndWidth: 0 });
    else onUpdate({
      borderWidth: 1,
      borderBlockStartWidth: 1,
      borderBlockEndWidth: 1,
      borderInlineStartWidth: 1,
      borderInlineEndWidth: 1,
      borderStyle: 'solid',
      borderColor: String(component?.props.borderColor ?? '#d1d5db')
    });
  }
</script>
{#if hasBorder}
  <Button variant="ghost" size="icon" class="size-6 shrink-0" aria-label="Supprimer la bordure" title="Supprimer la bordure" onclick={toggle}><Minus class="size-3" /></Button>
{:else}
  <Button variant="ghost" size="icon" class="size-6 shrink-0" aria-label="Ajouter une bordure" title="Ajouter une bordure" onclick={toggle}><Plus class="size-3" /></Button>
{/if}
