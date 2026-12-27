<script lang="ts">
  import NumericExpressionInput from '../../components/numeric-expression-input.svelte';
  import * as Select from '#lib/components/ui/select';
  import * as ButtonGroup from '#lib/components/ui/button-group';
  import { Button } from '#lib/components/ui/button';
  import { Minus, Plus, Link2, Unlink } from '@lucide/svelte';
  import ColorPicker from '../../components/color-picker/color-picker.svelte';
  import type { PdfEditorMenuRuntimeProps } from '../../pdf-editor-types';

  let { componentId, repository, onUpdate }: PdfEditorMenuRuntimeProps = $props();
  const componentStore = repository.select(componentId);
  const component = $derived($componentStore);

  let borderLinked = $state(true);
  let radiusLinked = $state(true);

  const borderSides = [
    { key: 'borderBlockStartWidth', label: 'Haut', position: 'col-start-2 row-start-1' },
    { key: 'borderInlineEndWidth', label: 'Droite', position: 'col-start-3 row-start-2' },
    { key: 'borderBlockEndWidth', label: 'Bas', position: 'col-start-2 row-start-3' },
    { key: 'borderInlineStartWidth', label: 'Gauche', position: 'col-start-1 row-start-2' }
  ] as const;

  const radiusCorners = [
    { key: 'borderStartStartRadius', label: 'Haut · gauche' },
    { key: 'borderStartEndRadius', label: 'Haut · droite' },
    { key: 'borderEndStartRadius', label: 'Bas · gauche' },
    { key: 'borderEndEndRadius', label: 'Bas · droite' }
  ] as const;

  const style = $derived(String(component?.props.borderStyle ?? 'solid'));
  const hasBorder = $derived(
    borderSides.some((side) => numericValue(side.key, 'borderWidth') > 0)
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

  function updateSide(key: string, nextValue: number): void {
    if (borderLinked) {
      onUpdate(Object.fromEntries(borderSides.map((side) => [side.key, nextValue])));
      return;
    }
    onUpdate({ [key]: nextValue });
  }

  function updateRadius(key: string, nextValue: number): void {
    if (radiusLinked) {
      onUpdate(Object.fromEntries(radiusCorners.map((corner) => [corner.key, nextValue])));
      return;
    }
    onUpdate({ [key]: nextValue });
  }

  function toggleBorderLinked(): void {
    if (!borderLinked) {
      const sharedValue = numericValue('borderBlockStartWidth', 'borderWidth');
      onUpdate(Object.fromEntries(borderSides.map((side) => [side.key, sharedValue])));
    }
    borderLinked = !borderLinked;
  }

  function toggleRadiusLinked(): void {
    if (!radiusLinked) {
      const sharedValue = numericValue('borderStartStartRadius', 'borderRadius');
      onUpdate(Object.fromEntries(radiusCorners.map((corner) => [corner.key, sharedValue])));
    }
    radiusLinked = !radiusLinked;
  }

  function updateNumericValue(key: string, delta: number, max: number): void {
    updateSide(key, Math.min(max, Math.max(0, numericValue(key, 'borderWidth') + delta)));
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
        <div class="flex items-center justify-between">
          <span class="text-xs font-medium">Épaisseur</span>
          <ButtonGroup.Root>
            {#if borderLinked}
              <div class="min-w-0">
                <NumericExpressionInput
                  value={numericValue('borderBlockStartWidth', 'borderWidth')}
                  min={0}
                  max={30}
                  onValueChange={(next) => updateSide('borderBlockStartWidth', next)}
                />
              </div>
            {:else}
              <span class="px-2 text-[10px] text-muted-foreground">Personnalisé</span>
            {/if}
            <Button variant="outline" size="icon" class="shrink-0" aria-label={borderLinked ? 'Dissocier les côtés' : 'Lier les côtés'} title={borderLinked ? 'Dissocier les côtés' : 'Lier les côtés'} onclick={toggleBorderLinked}>
              {#if borderLinked}<Link2 class="size-3.5" />{:else}<Unlink class="size-3.5" />{/if}
            </Button>
          </ButtonGroup.Root>
        </div>

        {#if !borderLinked}
          <div class="grid grid-cols-3 grid-rows-3 gap-2">
            {#each borderSides as side}
              <label class={`min-w-0 space-y-1 ${side.position}`}>
                <span class="block text-center text-[10px] text-muted-foreground">{side.label}</span>
                <ButtonGroup.Root class="w-full">
                  <NumericExpressionInput value={numericValue(side.key, 'borderWidth')} min={0} max={30} onValueChange={(next) => updateSide(side.key, next)} />
                  <Button variant="outline" size="icon" class="shrink-0" aria-label="Diminuer" disabled={numericValue(side.key, 'borderWidth') <= 0} onclick={() => updateNumericValue(side.key, -1, 30)}>
                    <Minus class="size-3" />
                  </Button>
                  <Button variant="outline" size="icon" class="shrink-0" aria-label="Augmenter" disabled={numericValue(side.key, 'borderWidth') >= 30} onclick={() => updateNumericValue(side.key, 1, 30)}>
                    <Plus class="size-3" />
                  </Button>
                </ButtonGroup.Root>
              </label>
            {/each}
            <div class="col-start-2 row-start-2 flex items-center justify-center text-muted-foreground">
              <span class="rounded-md border px-2 py-1 text-[10px]">PX</span>
            </div>
          </div>
        {/if}
        <p class="text-[10px] text-muted-foreground">Les côtés gauche et droit suivent le sens LTR / RTL.</p>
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
    <div class="flex items-center justify-between">
      <span class="text-xs font-medium">Arrondi</span>
      <ButtonGroup.Root>
        {#if radiusLinked}
          <div class="min-w-0">
            <NumericExpressionInput
              value={numericValue('borderStartStartRadius', 'borderRadius')}
              min={0}
              max={100}
              onValueChange={(next) => updateRadius('borderStartStartRadius', next)}
            />
          </div>
        {:else}
          <span class="px-2 text-[10px] text-muted-foreground">Personnalisé</span>
        {/if}
        <Button variant="outline" size="icon" class="shrink-0" aria-label={radiusLinked ? 'Dissocier les coins' : 'Lier les coins'} title={radiusLinked ? 'Dissocier les coins' : 'Lier les coins'} onclick={toggleRadiusLinked}>
          {#if radiusLinked}<Link2 class="size-3.5" />{:else}<Unlink class="size-3.5" />{/if}
        </Button>
      </ButtonGroup.Root>
    </div>

    {#if !radiusLinked}
      <div class="grid grid-cols-2 gap-2">
        {#each radiusCorners as corner}
          <label class="min-w-0 space-y-1">
            <span class="text-[10px] text-muted-foreground">{corner.label}</span>
            <NumericExpressionInput value={numericValue(corner.key, 'borderRadius')} min={0} max={100} onValueChange={(next) => updateRadius(corner.key, next)} />
          </label>
        {/each}
      </div>
    {/if}
    <p class="text-[10px] text-muted-foreground">Les coins utilisent les propriétés logiques CSS pour le support RTL.</p>
  </section>
</div>
