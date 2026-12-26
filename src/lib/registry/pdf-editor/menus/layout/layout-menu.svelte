<script lang="ts">
  import type { PdfEditorMenuRuntimeProps } from '../../pdf-editor-types';

  let { componentId, repository, onUpdate }: PdfEditorMenuRuntimeProps = $props();
  const componentStore = repository.select(componentId);
  const component = $derived($componentStore);

  function update(key: string, value: string) {
    onUpdate({ [key]: value });
  }
</script>

{#if component?.type === 'box'}
  <div class="space-y-3">
    <label class="block space-y-1.5">
      <span class="text-xs font-medium">Direction</span>
      <select class="h-9 w-full rounded-md border bg-background px-2 text-sm" value={String(component.props.direction ?? 'column')} onchange={(event) => update('direction', event.currentTarget.value)}>
        <option value="column">Colonne</option>
        <option value="row">Ligne</option>
      </select>
    </label>
    <label class="block space-y-1.5">
      <span class="text-xs font-medium">Alignement transversal</span>
      <select class="h-9 w-full rounded-md border bg-background px-2 text-sm" value={String(component.props.alignItems ?? 'stretch')} onchange={(event) => update('alignItems', event.currentTarget.value)}>
        <option value="stretch">Étendre</option>
        <option value="flex-start">Début</option>
        <option value="center">Centre</option>
        <option value="flex-end">Fin</option>
      </select>
    </label>
    <label class="block space-y-1.5">
      <span class="text-xs font-medium">Justification</span>
      <select class="h-9 w-full rounded-md border bg-background px-2 text-sm" value={String(component.props.justifyContent ?? 'flex-start')} onchange={(event) => update('justifyContent', event.currentTarget.value)}>
        <option value="flex-start">Début</option>
        <option value="center">Centre</option>
        <option value="flex-end">Fin</option>
        <option value="space-between">Espace entre</option>
        <option value="space-around">Espace autour</option>
        <option value="space-evenly">Espace uniforme</option>
      </select>
    </label>
  </div>
{/if}
