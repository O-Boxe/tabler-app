<script lang="ts">
  import NumericExpressionInput from '../../components/numeric-expression-input.svelte';
  import * as ButtonGroup from '#lib/components/ui/button-group';
  import { Button } from '#lib/components/ui/button';
  import { Link2, Unlink } from '@lucide/svelte';
  import type { PdfEditorMenuRuntimeProps } from '../../pdf-editor-types';

  let { componentId, repository, onUpdate }: PdfEditorMenuRuntimeProps = $props();
  const componentStore = repository.select(componentId);
  const component = $derived($componentStore);

  let paddingLinked = $state(true);

  const paddingSides = [
    { key: 'paddingBlockStart', label: 'Haut', position: 'col-start-2 row-start-1' },
    { key: 'paddingInlineEnd', label: 'Droite', position: 'col-start-3 row-start-2' },
    { key: 'paddingBlockEnd', label: 'Bas', position: 'col-start-2 row-start-3' },
    { key: 'paddingInlineStart', label: 'Gauche', position: 'col-start-1 row-start-2' }
  ] as const;

  function value(key: string, fallbackKey?: string, fallback = 0): number {
    const props = component?.props;
    return Number(props?.[key] ?? (fallbackKey ? props?.[fallbackKey] : undefined) ?? fallback);
  }

  function update(key: string, nextValue: number) {
    if (paddingLinked && key.startsWith('padding')) {
      onUpdate(Object.fromEntries(paddingSides.map((side) => [side.key, nextValue])));
      return;
    }
    onUpdate({ [key]: nextValue });
  }

  function togglePaddingLinked() {
    if (!paddingLinked) {
      const sharedValue = value('paddingBlockStart', 'padding');
      onUpdate(Object.fromEntries(paddingSides.map((side) => [side.key, sharedValue])));
    }
    paddingLinked = !paddingLinked;
  }

  function setPaddingPreview(focused: boolean) {
    repository.setPaddingPreview(focused ? componentId : null);
  }
</script>

<div class="space-y-4">
  <section class="space-y-2">
    <div class="flex items-center justify-between">
      <span class="text-xs font-medium">Marge intérieure</span>
      <ButtonGroup.Root>
        <div class="flex min-w-0 items-center">
          {#if paddingLinked}
            <NumericExpressionInput
              value={value('paddingBlockStart', 'padding')}
              min={0}
              max={200}
              onValueChange={(next) => update('paddingBlockStart', next)}
              onFocusChange={setPaddingPreview}
            />
          {:else}
            <span class="px-2 text-[10px] text-muted-foreground">Personnalisé</span>
          {/if}
        </div>
        <Button
          variant="outline"
          size="icon"
          class="shrink-0"
          aria-label={paddingLinked ? 'Dissocier les côtés' : 'Lier les côtés'}
          title={paddingLinked ? 'Dissocier les côtés' : 'Lier les côtés'}
          onclick={togglePaddingLinked}
        >
          {#if paddingLinked}<Link2 class="size-3.5" />{:else}<Unlink class="size-3.5" />{/if}
        </Button>
      </ButtonGroup.Root>
    </div>

    {#if !paddingLinked}
      <div class="grid grid-cols-3 grid-rows-3 gap-2">
        {#each paddingSides as side}
          <label class={`min-w-0 space-y-1 ${side.position}`}>
            <span class="block text-center text-[10px] text-muted-foreground">{side.label}</span>
            <NumericExpressionInput
              value={value(side.key, 'padding')}
              min={0}
              max={200}
              onValueChange={(next) => update(side.key, next)}
              onFocusChange={setPaddingPreview}
            />
          </label>
        {/each}
        <div class="col-start-2 row-start-2 flex items-center justify-center text-muted-foreground">
          <span class="rounded-md border px-2 py-1 text-[10px]">PX</span>
        </div>
      </div>
    {/if}
    <p class="text-[10px] text-muted-foreground">
      Les côtés gauche et droit suivent automatiquement le sens du document (LTR / RTL).
    </p>
  </section>

  {#if component?.type === 'box'}
    <label class="block space-y-1.5">
      <span class="text-xs font-medium">Espacement entre enfants</span>
      <NumericExpressionInput value={value('gap', undefined, 8)} min={0} max={200} onValueChange={(next) => update('gap', next)} />
    </label>
  {/if}
</div>
