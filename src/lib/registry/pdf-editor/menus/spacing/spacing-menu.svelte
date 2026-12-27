<script lang="ts">
  import NumericExpressionInput from '../../components/numeric-expression-input.svelte';
  import type { PdfEditorMenuRuntimeProps } from '../../pdf-editor-types';

  let { componentId, repository, onUpdate }: PdfEditorMenuRuntimeProps = $props();
  const componentStore = repository.select(componentId);
  const component = $derived($componentStore);

  const paddingSides = [
    { key: 'paddingBlockStart', label: 'Haut', fallback: 'padding' },
    { key: 'paddingBlockEnd', label: 'Bas', fallback: 'padding' },
    { key: 'paddingInlineStart', label: 'Début', fallback: 'padding' },
    { key: 'paddingInlineEnd', label: 'Fin', fallback: 'padding' }
  ] as const;

  function value(key: string, fallbackKey?: string, fallback = 0): number {
    const props = component?.props;
    return Number(props?.[key] ?? (fallbackKey ? props?.[fallbackKey] : undefined) ?? fallback);
  }

  function update(key: string, nextValue: number) {
    onUpdate({ [key]: nextValue });
  }

  function setPaddingPreview(focused: boolean) {
    repository.setPaddingPreview(focused ? componentId : null);
  }
</script>

<div class="space-y-4">
  <section class="space-y-2">
    <div class="flex items-center justify-between">
      <span class="text-xs font-medium">Marge intérieure</span>
      <span class="text-[10px] text-muted-foreground">Par côté</span>
    </div>

    <div class="grid grid-cols-2 gap-2">
      {#each paddingSides as side}
        <label class="min-w-0 space-y-1">
          <span class="text-[11px] text-muted-foreground">{side.label}</span>
          <NumericExpressionInput
            value={value(side.key, side.fallback)}
            min={0}
            max={200}
            onValueChange={(next) => update(side.key, next)}
            onFocusChange={setPaddingPreview}
          />
        </label>
      {/each}
    </div>
    <p class="text-[10px] text-muted-foreground">
      Début et fin suivent automatiquement le sens du document (LTR / RTL).
    </p>
  </section>

  {#if component?.type === 'box'}
    <label class="block space-y-1.5">
      <span class="text-xs font-medium">Espacement entre enfants</span>
      <NumericExpressionInput value={value('gap', undefined, 8)} min={0} max={200} onValueChange={(next) => update('gap', next)} />
    </label>
  {/if}
</div>
