<script lang="ts">
  import NumericExpressionInput from '#lib/registry/pdf-editor/components/numeric-expression-input.svelte';
  import * as ButtonGroup from '#lib/components/ui/button-group';
  import * as Select from '#lib/components/ui/select';
  import * as DropdownMenu from '#lib/components/ui/dropdown-menu';
  import { Plus, X } from '@lucide/svelte';
  import type { PdfEditorMenuRuntimeProps } from '../../../pdf-editor-types';

  let { componentId, repository, onUpdate }: PdfEditorMenuRuntimeProps = $props();
  const componentStore = repository.select(componentId);
  const component = $derived($componentStore);

  const units = [
    { value: 'px', label: 'px' },
    { value: '%', label: '%' },
    { value: 'max-content', label: 'max-content' }
  ];
  const baseFields = [
    { key: 'width', label: 'Largeur' },
    { key: 'height', label: 'Hauteur' }
  ] as const;
  const optionalFields = [
    { key: 'minWidth', label: 'Largeur minimale' },
    { key: 'maxWidth', label: 'Largeur maximale' },
    { key: 'minHeight', label: 'Hauteur minimale' },
    { key: 'maxHeight', label: 'Hauteur maximale' }
  ] as const;

  const visibleOptionalFields = $derived(
    optionalFields.filter((field) => component?.props[field.key] !== undefined)
  );
  const availableOptionalFields = $derived(
    optionalFields.filter((field) => component?.props[field.key] === undefined)
  );

  function fieldValue(key: string): number {
    return Number(component?.props[key] ?? 0);
  }

  function fieldUnit(key: string): string {
    return String(component?.props[`${key}Unit`] ?? 'px');
  }

  function isContentSize(key: string): boolean {
    return fieldUnit(key) === 'max-content';
  }

  function isFillSize(key: string): boolean {
    return fieldUnit(key) === 'fill';
  }

  function updateValue(key: string, value: number) {
    onUpdate({ [key]: value });
  }

  function updateUnit(key: string, unit: string) {
    onUpdate({ [`${key}Unit`]: unit });
  }

  function addField(key: string) {
    onUpdate({ [key]: 0, [`${key}Unit`]: 'px' });
  }

  function removeField(key: string) {
    onUpdate({ [key]: undefined, [`${key}Unit`]: undefined });
  }
</script>

<section>
  <div class="sticky top-[33px] z-10 flex items-center justify-between border-b bg-muted px-4 py-3">
    <div class="min-w-0">
      <h3 class="text-xs font-semibold">Dimensions</h3>
      <p class="mt-0.5 text-[11px] text-muted-foreground">Largeur et hauteur du conteneur.</p>
    </div>
    <DropdownMenu.Root>
      <DropdownMenu.Trigger
        class="inline-flex size-7 shrink-0 items-center justify-center rounded-md border bg-background text-muted-foreground hover:bg-accent hover:text-foreground disabled:pointer-events-none disabled:opacity-50"
        disabled={availableOptionalFields.length === 0}
        aria-label="Ajouter une contrainte de dimension"
        title="Ajouter une contrainte"
      >
        <Plus class="size-4" />
      </DropdownMenu.Trigger>
      <DropdownMenu.Content align="end" class="w-48">
        {#each availableOptionalFields as field}
          <DropdownMenu.Item onSelect={() => addField(field.key)}>
            {field.label}
          </DropdownMenu.Item>
        {/each}
      </DropdownMenu.Content>
    </DropdownMenu.Root>
  </div>

  <div class="space-y-3 p-3">
    <div class="grid grid-cols-2 gap-2">
      {#each baseFields as field}
        <label class="block min-w-0 space-y-1.5">
          <span class="text-xs font-medium">{field.label}</span>
          <ButtonGroup.Root class="w-full">
            {#if isContentSize(field.key) || isFillSize(field.key)}
                <span class="flex min-w-0 flex-1 items-center px-3 text-xs text-muted-foreground">
                  {isFillSize(field.key) ? 'Prendre toute la place' : 'max-content'}
                </span>
              {:else}
                <NumericExpressionInput
                  value={fieldValue(field.key)}
                  min={0}
                  max={10000}
                  placeholder="Auto"
                  class="min-w-0 flex-1"
                  onValueChange={(value) => updateValue(field.key, value)}
                />
              {/if}
            <Select.Root
              type="single"
              value={fieldUnit(field.key)}
              onValueChange={(unit) => unit && updateUnit(field.key, unit)}
            >
              <Select.Trigger size="sm" class="w-auto min-w-14 shrink-0 rounded-l-none px-2 text-xs">
                <Select.Value />
              </Select.Trigger>
              <Select.Content align="end" class="min-w-14">
                {#each units.slice(0, 2) as unit}
                  <Select.Item value={unit.value} label={unit.label} class="text-xs">{unit.label}</Select.Item>
                {/each}
                <Select.Separator />
                <Select.Item value="max-content" label="max-content" class="text-xs">max-content</Select.Item>
                <Select.Item value="fill" label="Prendre toute la place" class="text-xs">
                  Prendre toute la place
                </Select.Item>
              </Select.Content>
            </Select.Root>
          </ButtonGroup.Root>
        </label>
      {/each}
    </div>

    {#if visibleOptionalFields.length > 0}
      <div class="space-y-2 border-t pt-3">
        {#each visibleOptionalFields as field}
          <label class="block min-w-0 space-y-1.5">
            <span class="flex items-center justify-between gap-2 text-xs font-medium">
              {field.label}
              <button
                type="button"
                class="inline-flex size-5 items-center justify-center rounded text-muted-foreground hover:bg-muted hover:text-foreground"
                aria-label={`Retirer ${field.label.toLowerCase()}`}
                title="Retirer"
                onclick={() => removeField(field.key)}
              >
                <X class="size-3" />
              </button>
            </span>
            <ButtonGroup.Root class="w-full">
              {#if isContentSize(field.key)}
                <span class="flex min-w-0 flex-1 items-center px-3 text-xs text-muted-foreground">max-content</span>
              {:else}
                <NumericExpressionInput
                  value={fieldValue(field.key)}
                  min={0}
                  max={10000}
                  placeholder="Aucune limite"
                  class="min-w-0 flex-1"
                  onValueChange={(value) => updateValue(field.key, value)}
                />
              {/if}
              <Select.Root
                type="single"
                value={fieldUnit(field.key)}
                onValueChange={(unit) => unit && updateUnit(field.key, unit)}
              >
                <Select.Trigger size="sm" class="w-14 shrink-0 rounded-l-none px-1.5 text-xs">
                  <Select.Value />
                </Select.Trigger>
                <Select.Content align="end" class="min-w-14">
                  {#each units.slice(0, 2) as unit}
                    <Select.Item value={unit.value} label={unit.label} class="text-xs">{unit.label}</Select.Item>
                  {/each}
                  <Select.Separator />
                  <Select.Item value="max-content" label="max-content" class="text-xs">max-content</Select.Item>
                </Select.Content>
              </Select.Root>
            </ButtonGroup.Root>
          </label>
        {/each}
      </div>
    {/if}
  </div>
</section>
