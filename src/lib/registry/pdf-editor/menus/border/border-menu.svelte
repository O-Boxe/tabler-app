<script lang="ts">
  import NumericExpressionInput from '../../components/numeric-expression-input.svelte';
  import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '#lib/components/ui/select';
  import { Button } from '#lib/components/ui/button';
  import { Plus, Minus } from 'lucide-svelte';
  import ColorPicker from '../../components/color-picker/color-picker.svelte';
  import type { PdfEditorMenuRuntimeProps } from '../../pdf-editor-types';

  let { componentId, repository, onUpdate }: PdfEditorMenuRuntimeProps = $props();
  const componentStore = repository.select(componentId);
  const component = $derived($componentStore);
  const style = $derived(String(component?.props.borderStyle ?? 'solid'));

  function numericValue(key: string): number {
    return Number(component?.props[key] ?? 0);
  }

  function updateNumericValue(key: string, delta: number, max: number): void {
    const nextValue = Math.min(max, Math.max(0, numericValue(key) + delta));
    onUpdate({ [key]: nextValue });
  }
</script>

<div class="space-y-3">
  <label class="block space-y-1.5">
    <span class="text-xs font-medium">Épaisseur</span>
    <div class="flex items-center gap-1.5">
      <Button
        variant="outline"
        size="icon-xs"
        aria-label="Diminuer l'épaisseur de la bordure"
        disabled={numericValue('borderWidth') <= 0}
        onclick={() => updateNumericValue('borderWidth', -1, 30)}
      ><Minus /></Button>
      <div class="min-w-0 flex-1">
        <NumericExpressionInput
          value={numericValue('borderWidth')}
          min={0}
          max={30}
          onValueChange={(value) => onUpdate({ borderWidth: value })}
        />
      </div>
      <Button
        variant="outline"
        size="icon-xs"
        aria-label="Augmenter l'épaisseur de la bordure"
        disabled={numericValue('borderWidth') >= 30}
        onclick={() => updateNumericValue('borderWidth', 1, 30)}
      ><Plus /></Button>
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
    <ColorPicker value={String(component?.props.borderColor ?? '#d1d5db')} onValueChange={(next) => onUpdate({ borderColor: next })} />
  </div>

  <label class="block space-y-1.5">
    <span class="text-xs font-medium">Arrondi</span>
    <div class="flex items-center gap-1.5">
      <Button
        variant="outline"
        size="icon-xs"
        aria-label="Diminuer l'arrondi"
        disabled={numericValue('borderRadius') <= 0}
        onclick={() => updateNumericValue('borderRadius', -1, 100)}
      ><Minus /></Button>
      <div class="min-w-0 flex-1">
        <NumericExpressionInput
          value={numericValue('borderRadius')}
          min={0}
          max={100}
          onValueChange={(value) => onUpdate({ borderRadius: value })}
        />
      </div>
      <Button
        variant="outline"
        size="icon-xs"
        aria-label="Augmenter l'arrondi"
        disabled={numericValue('borderRadius') >= 100}
        onclick={() => updateNumericValue('borderRadius', 1, 100)}
      ><Plus /></Button>
    </div>
  </label>
</div>
