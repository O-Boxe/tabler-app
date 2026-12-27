<script lang="ts">
  import { Minus, Plus } from '@lucide/svelte';
  import { Button } from '#lib/components/ui/button';
  import type { PdfEditorMenuRuntimeProps } from '../../pdf-editor-types';
  let { componentId, repository, onUpdate }: PdfEditorMenuRuntimeProps = $props();
  const store = repository.select(componentId);
  const component = $derived($store);
  const hasBackground = $derived(component?.props.background != null && component.props.background !== 'transparent');
</script>
{#if hasBackground}
  <Button variant="ghost" size="icon" class="size-6 shrink-0" aria-label="Supprimer le fond" title="Supprimer le fond" onclick={() => onUpdate({ background: 'transparent' })}><Minus class="size-3" /></Button>
{:else}
  <Button variant="ghost" size="icon" class="size-6 shrink-0" aria-label="Ajouter un fond" title="Ajouter un fond" onclick={() => onUpdate({ background: '#ffffff' })}><Plus class="size-3" /></Button>
{/if}
