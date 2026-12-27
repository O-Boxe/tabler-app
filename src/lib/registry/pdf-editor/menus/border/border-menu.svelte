<script lang="ts">
  import NumericExpressionInput from '../../components/numeric-expression-input.svelte';
  import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '#lib/components/ui/select';
  import { Minus, Plus } from '@lucide/svelte';
  import ColorPicker from '../../components/color-picker/color-picker.svelte';
  import type { PdfEditorMenuRuntimeProps } from '../../pdf-editor-types';

  let { componentId, repository, onUpdate }: PdfEditorMenuRuntimeProps = $props();
  const componentStore = repository.select(componentId);
  const component = $derived($componentStore);
  const style = $derived(String(component?.props.borderStyle ?? 'solid'));
  const hasBorder = $derived(Number(component?.props.borderWidth ?? 0) > 0);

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
      <button
        type="button"
        aria-label="Supprimer la bordure"
        title="Supprimer la bordure"
        class="inline-flex size-6 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
        onclick={() => onUpdate({ borderWidth: 0 })}
      >
        <Minus class="size-3" />
      </button>
    {:else}
      <button
        type="button"
        aria-label="Ajouter une bordure"
        title="Ajouter une bordure"
        class="inline-flex size-6 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
        onclick={addBorder}
      >
        <Plus class="size-3" />
      </button>
    {/if}
  </div>

  {#if hasBorder}
    <div class="space-y-3">
      <label class="block space-y-1.5">
        <span class="text-xs font-medium">Épaisseur</span>
        <div class="flex items-center gap-0 rounded-md border bg-background focus-within:ring-2 focus-within:ring-ring/30">
          <div class="min-w-0 flex-1 [&_input]:border-0 [&_input]:shadow-none [&_input]:focus-visible:ring-0">
            <NumericExpressionInput
              value={numericValue('borderWidth')}
              min={0}
              max={30}
              onValueChange={(value) => onUpdate({ borderWidth: value })}
            />
          </div>
          <div class="flex shrink-0 items-center gap-0.5 pr-1">
            <button
              type="button"
              class="inline-flex size-7 items-center justify-center rounded text-muted-foreground hover:bg-muted hover:text-foreground disabled:pointer-events-none disabled:opacity-40"
              aria-label="Diminuer l'épaisseur"
              disabled={numericValue('borderWidth') <= 0}
              onclick={() => updateNumericValue('borderWidth', -1, 30)}
            ><Minus class="size-3.5" /></button>
            <button
              type="button"
              class="inline-flex size-7 items-center justify-center rounded text-muted-foreground hover:bg-muted hover:text-foreground disabled:pointer-events-none disabled:opacity-40"
              aria-label="Augmenter l'épaisseur"
              disabled={numericValue('borderWidth') >= 30}
              onclick={() => updateNumericValue('borderWidth', 1, 30)}
            ><Plus class="size-3.5" /></button>
          </div>
        </div>
      </label>

      <label class="block space-y-1.5">
        <span class="text-xs font-medium">Style</span>
        <Select value={[style]} onValueChange={(next) => onUpdate({ borderStyle: next[0] })}>
          <SelectTrigger class="w-full"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="solid">Continue</SelectItem>
            <SelectItem value="dashed">Tirets</SelectItem>
            <SelectItem value="dotted">Pointillés</SelectItem>
            <SelectItem value="double">Double</SelectItem>
          </SelectContent>
        </Select>
      </label>

      <div class="space-y-1.5">
        <span class="text-xs font-medium">Couleur</span>
        <ColorPicker
          value={String(component?.props.borderColor ?? '#d1d5db')}
          onValueChange={(next) => onUpdate({ borderColor: next })}
        />
      </div>

      <label class="block space-y-1.5">
        <span class="text-xs font-medium">Arrondi</span>
        <div class="flex items-center gap-0 rounded-md border bg-background focus-within:ring-2 focus-within:ring-ring/30">
          <div class="min-w-0 flex-1 [&_input]:border-0 [&_input]:shadow-none [&_input]:focus-visible:ring-0">
            <NumericExpressionInput
              value={numericValue('borderRadius')}
              min={0}
              max={100}
              onValueChange={(value) => onUpdate({ borderRadius: value })}
            />
          </div>
          <div class="flex shrink-0 items-center gap-0.5 pr-1">
            <button
              type="button"
              class="inline-flex size-7 items-center justify-center rounded text-muted-foreground hover:bg-muted hover:text-foreground disabled:pointer-events-none disabled:opacity-40"
              aria-label="Diminuer l'arrondi"
              disabled={numericValue('borderRadius') <= 0}
              onclick={() => updateNumericValue('borderRadius', -1, 100)}
            ><Minus class="size-3.5" /></button>
            <button
              type="button"
              class="inline-flex size-7 items-center justify-center rounded text-muted-foreground hover:bg-muted hover:text-foreground disabled:pointer-events-none disabled:opacity-40"
              aria-label="Augmenter l'arrondi"
              disabled={numericValue('borderRadius') >= 100}
              onclick={() => updateNumericValue('borderRadius', 1, 100)}
            ><Plus class="size-3.5" /></button>
          </div>
        </div>
      </label>
    </div>
  {/if}
</div>
