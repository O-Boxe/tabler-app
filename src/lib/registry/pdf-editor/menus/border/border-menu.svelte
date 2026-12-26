<script lang="ts">
  import NumericExpressionInput from '../../components/numeric-expression-input.svelte';
  import type { PdfEditorMenuRuntimeProps } from '../../pdf-editor-types';

  let { componentId, repository, onUpdate }: PdfEditorMenuRuntimeProps = $props();
  const componentStore = repository.select(componentId);
  const component = $derived($componentStore);
  const color = $derived(String(component?.props.borderColor ?? '#d1d5db'));
  const style = $derived(String(component?.props.borderStyle ?? 'solid'));
</script>

<div class="space-y-3">
  <label class="block space-y-1.5">
    <span class="text-xs font-medium">Épaisseur</span>
    <NumericExpressionInput value={Number(component?.props.borderWidth ?? 0)} min={0} max={30} onValueChange={(value) => onUpdate({ borderWidth: value })} />
  </label>
  <label class="block space-y-1.5">
    <span class="text-xs font-medium">Style</span>
    <select class="h-9 w-full rounded-md border bg-background px-2 text-sm" value={style} onchange={(event) => onUpdate({ borderStyle: event.currentTarget.value })}>
      <option value="solid">Continue</option>
      <option value="dashed">Tirets</option>
      <option value="dotted">Pointillés</option>
      <option value="double">Double</option>
    </select>
  </label>
  <label class="block space-y-1.5">
    <span class="text-xs font-medium">Couleur</span>
    <div class="flex h-9 items-center gap-2 rounded-md border px-2">
      <input type="color" class="size-6 cursor-pointer border-0 bg-transparent p-0" value={color} oninput={(event) => onUpdate({ borderColor: event.currentTarget.value })} />
      <span class="text-xs text-muted-foreground">{color}</span>
    </div>
  </label>
  <label class="block space-y-1.5">
    <span class="text-xs font-medium">Arrondi</span>
    <NumericExpressionInput value={Number(component?.props.borderRadius ?? 0)} min={0} max={100} onValueChange={(value) => onUpdate({ borderRadius: value })} />
  </label>
</div>
