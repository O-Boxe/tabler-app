<script lang="ts">
  import * as Button from '#lib/components/ui/button';
  import { Input } from '#lib/components/ui/input';
  import { Plus, Trash2, Repeat2, ChevronRight } from '@lucide/svelte';
  import VariableInjectionContext from './variable-injection-context.svelte';
  import type { PdfVariableInjectionField, PdfVariableRepeatRow } from './variable-injection-form.svelte';

  export interface PdfVariableRepeatContext {
    id: string;
    name: string;
    parentContextId: string | null;
    componentId?: number;
  }

  let { context, contexts, fields, rows, onChange }: {
    context: PdfVariableRepeatContext;
    contexts: PdfVariableRepeatContext[];
    fields: PdfVariableInjectionField[];
    rows: PdfVariableRepeatRow[];
    onChange: (rows: PdfVariableRepeatRow[]) => void;
  } = $props();

  const contextFields = $derived(fields.filter((field) => field.variable.contextId === context.id));
  const childContexts = $derived(contexts.filter((item) => item.parentContextId === context.id));

  function addRow() {
    onChange([...rows, { values: {}, children: {} }]);
  }
  function removeRow(index: number) {
    onChange(rows.filter((_, rowIndex) => rowIndex !== index));
  }
  function updateValue(rowIndex: number, variableId: string, value: string) {
    onChange(rows.map((row, index) => index === rowIndex
      ? { ...row, values: { ...row.values, [variableId]: value } } : row));
  }
  function updateChildRows(rowIndex: number, childId: string, nextRows: PdfVariableRepeatRow[]) {
    onChange(rows.map((row, index) => index === rowIndex
      ? { ...row, children: { ...row.children, [childId]: nextRows } } : row));
  }
</script>

<section class="repeat-group relative transition-colors" class:mb-2={!context.parentContextId} class:rounded-lg={!context.parentContextId} class:border={!context.parentContextId} class:pl-2={!!context.parentContextId}>
  <div class="flex items-center justify-between gap-2 border-b p-1">
    <div class="flex min-w-0 items-center gap-2">
      <Repeat2 class="size-4 shrink-0 text-muted-foreground" />
      <div class="min-w-0">
        <h3 class="truncate text-xs font-semibold">{context.name}</h3>
        <p class="text-[10px] text-muted-foreground">{rows.length} ligne(s)</p>
      </div>
    </div>
    <Button.Root type="button" size="icon-sm" variant="ghost" class="add-row-trigger shrink-0" aria-label="Ajouter une itération" onclick={addRow}>
      <Plus class="size-4" />
    </Button.Root>
  </div>

  {#if rows.length === 0}
    <div class="p-1 pl-2 text-[11px] text-muted-foreground">Aucune ligne. Ajoutez une ligne pour commencer.</div>
  {:else}
    {#each rows as row, rowIndex (rowIndex)}
      <div class="not-last:border-b p-2">
        <div class="mb-1 flex items-center justify-between gap-2">
          <span class="text-[11px] font-medium text-muted-foreground">{context.name} {rowIndex + 1}</span>
          <Button.Root type="button" size="icon" variant="ghost" class="size-6 text-muted-foreground hover:text-destructive" aria-label="Supprimer cette ligne" onclick={() => removeRow(rowIndex)}>
            <Trash2 class="size-3.5" />
          </Button.Root>
        </div>
        {#if contextFields.length > 0}
          <div>
            {#each contextFields as field (field.variable.id)}
              <label class="grid grid-cols-[minmax(9rem,0.8fr)_minmax(0,2fr)] items-center gap-3 border-b py-2 last:border-b-0">
                <span class="truncate text-xs font-medium">{field.variable.name}</span>
                <Input value={row.values[field.variable.id] ?? ''} oninput={(event) => updateValue(rowIndex, field.variable.id, (event.currentTarget as HTMLInputElement).value)} placeholder={field.variable.name} class="h-8 text-xs" />
              </label>
            {/each}
          </div>
        {/if}
        {#if childContexts.length > 0}
          <div class="mt-2">
            {#each childContexts as child (child.id)}
              <div class="flex items-center gap-1 border-b py-2 text-[11px] font-medium text-muted-foreground">
                <ChevronRight class="size-3" />{child.name}
              </div>
              <VariableInjectionContext context={child} {contexts} {fields} rows={row.children[child.id] ?? []} onChange={(nextRows) => updateChildRows(rowIndex, child.id, nextRows)} />
            {/each}
          </div>
        {/if}
      </div>
    {/each}
  {/if}
</section>

<style>
  .repeat-group:has(.add-row-trigger:hover),
  .repeat-group:has(.add-row-trigger:focus-visible) {
    background: hsl(var(--primary-foreground) / 0.08);
  }

  .repeat-group:has(.add-row-trigger:hover)::after,
  .repeat-group:has(.add-row-trigger:focus-visible)::after {
    position: absolute;
    z-index: 2;
    right: 0.5rem;
    bottom: 0;
    left: 0.5rem;
    border-bottom: 2px solid hsl(var(--primary-foreground));
    content: '';
    pointer-events: none;
  }
</style>
