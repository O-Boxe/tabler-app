<script lang="ts">
  import NumericExpressionInput from '../../components/numeric-expression-input.svelte';
  import type { PdfEditorMenuRuntimeProps } from '../../pdf-editor-types';

  let { componentId, repository, onUpdate }: PdfEditorMenuRuntimeProps = $props();
  const componentStore = repository.select(componentId);
  const component = $derived($componentStore);

  function value(key: string, fallback = 0) {
    return Number(component?.props[key] ?? fallback);
  }

  function update(key: string, nextValue: number) {
    onUpdate({ [key]: nextValue });
  }

  function setPaddingPreview(focused: boolean) {
    repository.setPaddingPreview(focused ? componentId : null);
  }
</script>

<div class="space-y-3">
  <label class="block space-y-1.5">
    <span class="text-xs font-medium">Marge intérieure</span>
    <NumericExpressionInput value={value('padding')} min={0} max={200} onValueChange={(next) => update('padding', next)} onFocusChange={setPaddingPreview} />
  </label>
  {#if component?.type === 'box'}
    <label class="block space-y-1.5">
      <span class="text-xs font-medium">Espacement entre enfants</span>
      <NumericExpressionInput value={value('gap', 8)} min={0} max={200} onValueChange={(next) => update('gap', next)} />
    </label>
  {/if}
  <label class="block space-y-1.5">
    <span class="text-xs font-medium">Marge extérieure</span>
    <NumericExpressionInput value={value('margin')} min={0} max={200} onValueChange={(next) => update('margin', next)} />
  </label>
</div>
