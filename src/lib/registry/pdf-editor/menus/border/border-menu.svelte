<script lang="ts">
  import NumericExpressionInput from '../../components/numeric-expression-input.svelte';
  import * as Select from '#lib/components/ui/select';
  import * as ButtonGroup from '#lib/components/ui/button-group';
  import { Button } from '#lib/components/ui/button';
  import { Minus, Plus } from '@lucide/svelte';
  import ColorPicker from '../../components/color-picker/color-picker.svelte';
  import type { PdfEditorMenuRuntimeProps } from '../../pdf-editor-types';

  let { componentId, repository, onUpdate }: PdfEditorMenuRuntimeProps = $props();
  const componentStore = repository.select(componentId);
  const component = $derived($componentStore);
  const style = $derived(String(component?.props.borderStyle ?? 'solid'));
  const hasBorder = $derived(Number(component?.props.borderWidth ?? 0) > 0);

  const styleItems = [
    { value: 'solid', label: 'Continue' },
    { value: 'dashed', label: 'Tirets' },
    { value: 'dotted', label: 'Pointillés' },
    { value: 'double', label: 'Double' }
  ];

  function numericValue(key: string): number {
    return Number(component?.props[key] ?? 0);
  }

  function updateNumericValue(key: string, delta: number, max: number): void {
    const nextValue = Math.min(max, Math.max(0, numericValue(key) + delta));
    onUpdate({ [key]: nextValue });
  }

  function addBorder(): void {
    onUpdate({
      borderWidth: 1,
      borderStyle: 'solid',
      borderColor: String(component?.props.borderColor ?? '#d1d5db')
    });
  }
</script>

<div class="space-y-3">
  <div class="flex items-center justify-between">
    <span class="text-xs font-medium">Bordure</span>
    {#if hasBorder}
      <Button variant="ghost" size="icon" class="size-6" aria-label="Supprimer la bordure" title="Supprimer la bordure" onclick={() => onUpdate({ borderWidth: 0 })}>
        <Minus class="size-3" />
      </Button>
    {:else}
      <Button variant="ghost" size="icon" class="size-6" aria-label="Ajouter une bordure" title="Ajouter une bordure" onclick={addBorder}>
        <Plus class="size-3" />
      </Button>
    {/if}
  </div>

  {#if hasBorder}
    <div class="space-y-3">
      <label class="block space-y-1.5">
        <span class="text-xs font-medium">Épaisseur</span>
        <ButtonGroup.Root class="w-full">
          <div class="min-w-0 flex-1 [&_input]:border-0 [&_input]:shadow-none [&_input]:focus-visible:ring-0">
            <NumericExpressionInput value={numericValue('borderWidth')} min={0} max={30} onValueChange={(value) => onUpdate({ borderWidth: value })} />
          </div>
          <Button variant="outline" size="icon" class="shrink-0" aria-label="Diminuer l'épaisseur" disabled={numericValue('borderWidth') <= 0} onclick={() => updateNumericValue('borderWidth', -1, 30)}>
            <Minus class="size-3.5" />
          </Button>
          <Button variant="outline" size="icon" class="shrink-0" aria-label="Augmenter l'épaisseur" disabled={numericValue('borderWidth') >= 30} onclick={() => updateNumericValue('borderWidth', 1, 30)}>
            <Plus class="size-3.5" />
          </Button>
        </ButtonGroup.Root>
      </label>

      <label class="block space-y-1.5">
        <span class="text-xs font-medium">Style</span>
        <Select.Root type="single" value={style} items={styleItems} onValueChange={(value) => onUpdate({ borderStyle: value })}>
          <Select.Trigger class="w-full"><Select.Value placeholder="Choisir un style" /></Select.Trigger>
          <Select.Content class="p-1">
            <Select.Group>
              <Select.Label>Style de bordure</Select.Label>
              {#each styleItems as item}
                <Select.Item value={item.value} label={item.label}>{item.label}</Select.Item>
              {/each}
            </Select.Group>
          </Select.Content>
        </Select.Root>
      </label>

      <div class="space-y-1.5">
        <span class="text-xs font-medium">Couleur</span>
        <ColorPicker value={String(component?.props.borderColor ?? '#d1d5db')} onValueChange={(next) => onUpdate({ borderColor: next })} />
      </div>

      <label class="block space-y-1.5">
        <span class="text-xs font-medium">Arrondi</span>
        <ButtonGroup.Root class="w-full">
          <div class="min-w-0 flex-1 [&_input]:border-0 [&_input]:shadow-none [&_input]:focus-visible:ring-0">
            <NumericExpressionInput value={numericValue('borderRadius')} min={0} max={100} onValueChange={(value) => onUpdate({ borderRadius: value })} />
          </div>
          <Button variant="outline" size="icon" class="shrink-0" aria-label="Diminuer l'arrondi" disabled={numericValue('borderRadius') <= 0} onclick={() => updateNumericValue('borderRadius', -1, 100)}>
            <Minus class="size-3.5" />
          </Button>
          <Button variant="outline" size="icon" class="shrink-0" aria-label="Augmenter l'arrondi" disabled={numericValue('borderRadius') >= 100} onclick={() => updateNumericValue('borderRadius', 1, 100)}>
            <Plus class="size-3.5" />
          </Button>
        </ButtonGroup.Root>
      </label>
    </div>
  {/if}
</div>
