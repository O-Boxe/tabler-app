<script lang="ts">
  import NumericExpressionInput from '../../components/numeric-expression-input.svelte';
  import * as ButtonGroup from '#lib/components/ui/button-group';
  import * as Select from '#lib/components/ui/select';
  import type { PdfEditorMenuRuntimeProps } from '../../pdf-editor-types';

  let { componentId, repository, onUpdate }: PdfEditorMenuRuntimeProps = $props();
  const componentStore = repository.select(componentId);
  const component = $derived($componentStore);

  const units = [
    { value: 'px', label: 'px' },
    { value: '%', label: '%' },
    { value: 'fr', label: 'fr' }
  ];
  const fields = [
    { key: 'width', label: 'Largeur', defaultUnit: 'px' },
    { key: 'height', label: 'Hauteur', defaultUnit: 'px' },
    { key: 'minWidth', label: 'Largeur minimale', defaultUnit: 'px' },
    { key: 'maxWidth', label: 'Largeur maximale', defaultUnit: 'px' },
    { key: 'minHeight', label: 'Hauteur minimale', defaultUnit: 'px' },
    { key: 'maxHeight', label: 'Hauteur maximale', defaultUnit: 'px' }
  ] as const;

  function fieldValue(key: string): number {
    return Number(component?.props[key] ?? 0);
  }

  function fieldUnit(key: string): string {
    return String(component?.props[`${key}Unit`] ?? 'px');
  }

  function updateValue(key: string, value: number) {
    onUpdate({ [key]: value });
  }

  function updateUnit(key: string, unit: string) {
    onUpdate({ [`${key}Unit`]: unit });
  }
</script>

<div class="space-y-3 p-3">
  {#each fields as field}
    <label class="block min-w-0 space-y-1.5">
      <span class="text-xs font-medium">{field.label}</span>
      <ButtonGroup.Root class="w-full">
        <NumericExpressionInput
          value={fieldValue(field.key)}
          min={0}
          max={10000}
          placeholder="Auto"
          class="min-w-0 flex-1"
          onValueChange={(value) => updateValue(field.key, value)}
        />
        <Select.Root
          type="single"
          value={fieldUnit(field.key)}
          items={units}
          onValueChange={(unit) => unit && updateUnit(field.key, unit)}
        >
          <Select.Trigger size="sm" class="w-[4.25rem] shrink-0 rounded-l-none text-xs">
            <Select.Value />
          </Select.Trigger>
          <Select.Content align="end" class="min-w-[4.25rem]">
            {#each units as unit}
              <Select.Item value={unit.value} label={unit.label} class="text-xs">{unit.label}</Select.Item>
            {/each}
          </Select.Content>
        </Select.Root>
      </ButtonGroup.Root>
    </label>
  {/each}
  <p class="text-[10px] text-muted-foreground">
    Laissez une valeur vide ou à 0 pour conserver la dimension automatique. fr répartit l’espace disponible entre les éléments du conteneur.
  </p>
</div>
