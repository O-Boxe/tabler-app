<script lang="ts">
  import NumericExpressionInput from '../../components/numeric-expression-input.svelte';
  import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '#lib/components/ui/select';
  import ColorPicker from '../../components/color-picker/color-picker.svelte';
  import type { PdfEditorMenuRuntimeProps } from '../../pdf-editor-types';

  let { componentId, repository, onUpdate }: PdfEditorMenuRuntimeProps = $props();
  const componentStore = repository.select(componentId);
  const component = $derived($componentStore);
  const style = $derived(String(component?.props.borderStyle ?? 'solid'));
</script>

<div class="space-y-3">
  <label class="block space-y-1.5">
    <span class="text-xs font-medium">Épaisseur</span>
    <NumericExpressionInput value={Number(component?.props.borderWidth ?? 0)} min={0} max={30} onValueChange={(value) => onUpdate({ borderWidth: value })} />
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
    <NumericExpressionInput value={Number(component?.props.borderRadius ?? 0)} min={0} max={100} onValueChange={(value) => onUpdate({ borderRadius: value })} />
  </label>
</div>
