<script lang="ts">
  import NumericExpressionInput from '../../../components/numeric-expression-input.svelte';
  import type { PdfEditorMenuRuntimeProps } from '../../../pdf-editor-types';

  let { componentId, repository, onUpdate }: PdfEditorMenuRuntimeProps = $props();
  const componentStore = repository.select(componentId);
  const component = $derived($componentStore);

  function value(key: string, fallback: string) {
    return String(component?.props[key] ?? fallback);
  }
</script>

<section class="space-y-3">
  <div>
    <h3 class="text-xs font-semibold">Format de page</h3>
    <p class="mt-0.5 text-[11px] text-muted-foreground">Dimensions et orientation du document.</p>
  </div>
  <label class="block space-y-1.5">
    <span class="text-xs font-medium">Format</span>
    <select class="h-9 w-full rounded-md border bg-background px-2 text-sm" value={value('format', 'A4')} onchange={(event) => onUpdate({ format: event.currentTarget.value })}>
      <option value="A4">A4</option>
      <option value="A5">A5</option>
      <option value="Letter">Letter</option>
    </select>
  </label>
  <label class="block space-y-1.5">
    <span class="text-xs font-medium">Orientation</span>
    <select class="h-9 w-full rounded-md border bg-background px-2 text-sm" value={value('orientation', 'portrait')} onchange={(event) => onUpdate({ orientation: event.currentTarget.value })}>
      <option value="portrait">Portrait</option>
      <option value="landscape">Paysage</option>
    </select>
  </label>
  <label class="block space-y-1.5">
    <span class="text-xs font-medium">Marge de page</span>
    <NumericExpressionInput value={Number(component?.props.padding ?? 40)} min={0} max={200} onValueChange={(padding) => onUpdate({ padding })} />
  </label>
</section>
