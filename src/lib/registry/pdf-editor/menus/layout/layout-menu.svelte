<script lang="ts">
  import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '#lib/components/ui/select';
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
      <Select value={[String(component.props.direction ?? 'column')]} onValueChange={(next) => update('direction', next[0])}>
        <SelectTrigger class="w-full"><SelectValue /></SelectTrigger>
        <SelectContent>
          <SelectItem value="column">Colonne</SelectItem>
          <SelectItem value="row">Ligne</SelectItem>
        </SelectContent>
      </Select>
    </label>
    <label class="block space-y-1.5">
      <span class="text-xs font-medium">Alignement transversal</span>
      <Select value={[String(component.props.alignItems ?? 'stretch')]} onValueChange={(next) => update('alignItems', next[0])}>
        <SelectTrigger class="w-full"><SelectValue /></SelectTrigger>
        <SelectContent>
          <SelectItem value="stretch">Étendre</SelectItem>
          <SelectItem value="flex-start">Début</SelectItem>
          <SelectItem value="center">Centre</SelectItem>
          <SelectItem value="flex-end">Fin</SelectItem>
        </SelectContent>
      </Select>
    </label>
    <label class="block space-y-1.5">
      <span class="text-xs font-medium">Justification</span>
      <Select value={[String(component.props.justifyContent ?? 'flex-start')]} onValueChange={(next) => update('justifyContent', next[0])}>
        <SelectTrigger class="w-full"><SelectValue /></SelectTrigger>
        <SelectContent>
          <SelectItem value="flex-start">Début</SelectItem>
          <SelectItem value="center">Centre</SelectItem>
          <SelectItem value="flex-end">Fin</SelectItem>
          <SelectItem value="space-between">Espace entre</SelectItem>
          <SelectItem value="space-around">Espace autour</SelectItem>
          <SelectItem value="space-evenly">Espace uniforme</SelectItem>
        </SelectContent>
      </Select>
    </label>
  </div>
{/if}
