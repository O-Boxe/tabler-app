<script lang="ts">
  import NumericExpressionInput from '../../../components/numeric-expression-input.svelte';
  import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '#lib/components/ui/select';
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
    <Select value={[value('format', 'A4')]} onValueChange={(next) => onUpdate({ format: next[0] })}>
      <SelectTrigger class="w-full"><SelectValue /></SelectTrigger>
      <SelectContent>
        <SelectItem value="A4">A4</SelectItem>
        <SelectItem value="A5">A5</SelectItem>
        <SelectItem value="Letter">Letter</SelectItem>
      </SelectContent>
    </Select>
  </label>
  <label class="block space-y-1.5">
    <span class="text-xs font-medium">Orientation</span>
    <Select value={[value('orientation', 'portrait')]} onValueChange={(next) => onUpdate({ orientation: next[0] })}>
      <SelectTrigger class="w-full"><SelectValue /></SelectTrigger>
      <SelectContent>
        <SelectItem value="portrait">Portrait</SelectItem>
        <SelectItem value="landscape">Paysage</SelectItem>
      </SelectContent>
    </Select>
  </label>
  <label class="block space-y-1.5">
    <span class="text-xs font-medium">Marge de page</span>
    <NumericExpressionInput value={Number(component?.props.padding ?? 40)} min={0} max={200} onValueChange={(padding) => onUpdate({ padding })} />
  </label>
</section>
