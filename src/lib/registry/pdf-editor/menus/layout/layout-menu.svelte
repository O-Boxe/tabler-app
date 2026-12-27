<script lang="ts">
  import * as Select from '#lib/components/ui/select';
  import type { PdfEditorMenuRuntimeProps } from '../../pdf-editor-types';

  let { componentId, repository, onUpdate }: PdfEditorMenuRuntimeProps = $props();
  const componentStore = repository.select(componentId);
  const component = $derived($componentStore);

  const directionItems = [
    { value: 'column', label: 'Colonne' },
    { value: 'row', label: 'Ligne' }
  ];
  const alignItems = [
    { value: 'stretch', label: 'Étendre' },
    { value: 'flex-start', label: 'Début' },
    { value: 'center', label: 'Centre' },
    { value: 'flex-end', label: 'Fin' }
  ];
  const justifyItems = [
    { value: 'flex-start', label: 'Début' },
    { value: 'center', label: 'Centre' },
    { value: 'flex-end', label: 'Fin' },
    { value: 'space-between', label: 'Espace entre' },
    { value: 'space-around', label: 'Espace autour' },
    { value: 'space-evenly', label: 'Espace uniforme' }
  ];

  function update(key: string, value: string) {
    onUpdate({ [key]: value });
  }
</script>

{#if component?.type === 'box'}
  <div class="space-y-3 p-3">
    <label class="block space-y-1.5">
      <span class="text-xs font-medium">Direction</span>
      <Select.Root type="single" value={String(component.props.direction ?? 'column')} items={directionItems} onValueChange={(value) => update('direction', value)}>
        <Select.Trigger size="sm" class="w-full text-xs"><Select.Value placeholder="Choisir une direction" /></Select.Trigger>
        <Select.Content class="p-1">
          <Select.Group>
            <Select.Label class="text-[10px]">Direction</Select.Label>
            {#each directionItems as item}
              <Select.Item value={item.value} label={item.label} class="py-1 text-xs">{item.label}</Select.Item>
            {/each}
          </Select.Group>
        </Select.Content>
      </Select.Root>
    </label>
    <label class="block space-y-1.5">
      <span class="text-xs font-medium">Alignement transversal</span>
      <Select.Root type="single" value={String(component.props.alignItems ?? 'stretch')} items={alignItems} onValueChange={(value) => update('alignItems', value)}>
        <Select.Trigger size="sm" class="w-full text-xs"><Select.Value placeholder="Choisir un alignement" /></Select.Trigger>
        <Select.Content class="p-1">
          <Select.Group>
            <Select.Label class="text-[10px]">Alignement</Select.Label>
            {#each alignItems as item}
              <Select.Item value={item.value} label={item.label} class="py-1 text-xs">{item.label}</Select.Item>
            {/each}
          </Select.Group>
        </Select.Content>
      </Select.Root>
    </label>
    <label class="block space-y-1.5">
      <span class="text-xs font-medium">Justification</span>
      <Select.Root type="single" value={String(component.props.justifyContent ?? 'flex-start')} items={justifyItems} onValueChange={(value) => update('justifyContent', value)}>
        <Select.Trigger size="sm" class="w-full text-xs"><Select.Value placeholder="Choisir une justification" /></Select.Trigger>
        <Select.Content class="p-1">
          <Select.Group>
            <Select.Label class="text-[10px]">Justification</Select.Label>
            {#each justifyItems as item}
              <Select.Item value={item.value} label={item.label} class="py-1 text-xs">{item.label}</Select.Item>
            {/each}
          </Select.Group>
        </Select.Content>
      </Select.Root>
    </label>
  </div>
{/if}
