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

  const borderSides = [
    { key: 'borderBlockStartWidth', label: 'Haut', legacy: 'borderWidth' },
    { key: 'borderBlockEndWidth', label: 'Bas', legacy: 'borderWidth' },
    { key: 'borderInlineStartWidth', label: 'Début', legacy: 'borderWidth' },
    { key: 'borderInlineEndWidth', label: 'Fin', legacy: 'borderWidth' }
  ] as const;

  const radiusCorners = [
    { key: 'borderStartStartRadius', label: 'Haut · début', legacy: 'borderRadius' },
    { key: 'borderStartEndRadius', label: 'Haut · fin', legacy: 'borderRadius' },
    { key: 'borderEndStartRadius', label: 'Bas · début', legacy: 'borderRadius' },
    { key: 'borderEndEndRadius', label: 'Bas · fin', legacy: 'borderRadius' }
  ] as const;

  const style = $derived(String(component?.props.borderStyle ?? 'solid'));
  const hasBorder = $derived(
    borderSides.some((side) => numericValue(side.key, side.legacy) > 0)
  );

  const styleItems = [
    { value: 'solid', label: 'Continue' },
    { value: 'dashed', label: 'Tirets' },
    { value: 'dotted', label: 'Pointillés' },
    { value: 'double', label: 'Double' }
  ];

  function numericValue(key: string, legacy?: string): number {
    return Number(component?.props[key] ?? (legacy ? component?.props[legacy] : undefined) ?? 0);
  }

  function updateNumericValue(key: string, delta: number, max: number, legacy?: string): void {
    const nextValue = Math.min(max, Math.max(0, numericValue(key, legacy) + delta));
    onUpdate({ [key]: nextValue });
  }

  function addBorder(): void {
    onUpdate({
      borderWidth: 1,
      borderStyle: 'solid',
      borderColor: String(component?.props.borderColor ?? '#d1d5db')
    });
  }

  function renderNumericControl(
    key: string,
    label: string,
    max: number,
    legacy?: string
  ) {
    return { key, label, max, legacy };
  }
</script>

<div class="space-y-3">
  <div class="flex items-center justify-between">
    <span class="text-xs font-medium">Bordure</span>
    {#if hasBorder}
      <Button variant="ghost" size="icon" class="size-6" aria-label="Supprimer la bordure" title="Supprimer la bordure" onclick={() => onUpdate({ borderWidth: 0, borderBlockStartWidth: 0, borderBlockEndWidth: 0, borderInlineStartWidth: 0, borderInlineEndWidth: 0 })}>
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
      <section class="space-y-2">
        <span class="text-xs font-medium">Épaisseur par côté</span>
        <div class="grid grid-cols-2 gap-2">
          {#each borderSides as side}
            <label class="min-w-0 space-y-1">
              <span class="text-[11px] text-muted-foreground">{side.label}</span>
              <ButtonGroup.Root class="w-full">
                <NumericExpressionInput value={numericValue(side.key, side.legacy)} min={0} max={30} onValueChange={(value) => onUpdate({ [side.key]: value })} />
                <Button variant="outline" size="icon" class="shrink-0" aria-label="Diminuer" disabled={numericValue(side.key, side.legacy) <= 0} onclick={() => updateNumericValue(side.key, -1, 30, side.legacy)}>
                  <Minus class="size-3" />
                </Button>
                <Button variant="outline" size="icon" class="shrink-0" aria-label="Augmenter" disabled={numericValue(side.key, side.legacy) >= 30} onclick={() => updateNumericValue(side.key, 1, 30, side.legacy)}>
                  <Plus class="size-3" />
                </Button>
              </ButtonGroup.Root>
            </label>
          {/each}
        </div>
        <p class="text-[10px] text-muted-foreground">Début et fin suivent le sens LTR / RTL.</p>
      </section>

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
    </div>
  {/if}

  <section class="space-y-2">
    <span class="text-xs font-medium">Arrondi par coin</span>
    <div class="grid grid-cols-2 gap-2">
      {#each radiusCorners as corner}
        <label class="min-w-0 space-y-1">
          <span class="text-[11px] text-muted-foreground">{corner.label}</span>
          <NumericExpressionInput value={numericValue(corner.key, corner.legacy)} min={0} max={100} onValueChange={(value) => onUpdate({ [corner.key]: value })} />
        </label>
      {/each}
    </div>
    <p class="text-[10px] text-muted-foreground">Les coins utilisent les propriétés logiques CSS pour le support RTL.</p>
  </section>
</div>
