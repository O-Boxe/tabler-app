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

<section class="space-y-2" class:rounded-lg={!context.parentContextId} class:border={!context.parentContextId} class:p-3={!context.parentContextId} class:pl-4={!!context.parentContextId}>
  <div class="flex items-center justify-between gap-2">
    <div class="flex min-w-0 items-center gap-2">
      <Repeat2 class="size-4 shrink-0 text-muted-foreground" />
      <div class="min-w-0">
        <h3 class="truncate text-xs font-semibold">{context.name}</h3>
        <p class="text-[10px] text-muted-foreground">{rows.length} ligne(s)</p>
      </div>
    </div>
    <Button.Root type="button" size="sm" variant="outline" class="h-7 shrink-0 gap-1 px-2 text-[11px]" onclick={addRow}>
      <Plus class="size-3.5" />Ajouter
    </Button.Root>
  </div>

  {#if rows.length === 0}
    <div class="py-2 pl-2 text-[11px] text-muted-foreground">Aucune ligne. Ajoutez une ligne pour commencer.</div>
  {:else}
    <div class="space-y-1">
      {#each rows as row, rowIndex (rowIndex)}
        <div class="space-y-2 py-2 pl-2">
          <div class="flex items-center justify-between gap-2">
            <span class="text-[11px] font-medium text-muted-foreground">Ligne {rowIndex + 1}</span>
            <Button.Root type="button" size="icon" variant="ghost" class="size-6 text-muted-foreground hover:text-destructive" aria-label="Supprimer cette ligne" onclick={() => removeRow(rowIndex)}>
              <Trash2 class="size-3.5" />
            </Button.Root>
          </div>
          {#if contextFields.length > 0}
            <div class="grid gap-2 sm:grid-cols-3">
              {#each contextFields as field (field.variable.id)}
                <label class="grid min-w-0 gap-1">
                  <span class="truncate text-[11px] font-medium">{field.variable.name}</span>
                  <Input value={row.values[field.variable.id] ?? ''} oninput={(event) => updateValue(rowIndex, field.variable.id, (event.currentTarget as HTMLInputElement).value)} placeholder={field.variable.name} class="h-8 text-xs" />
                </label>
              {/each}
            </div>
          {/if}
          {#if childContexts.length > 0}
            <div class="space-y-2 pl-4">
              {#each childContexts as child (child.id)}
                <div class="flex items-center gap-1 text-[10px] font-medium text-muted-foreground">
                  <ChevronRight class="size-3" />{child.name}
                </div>
                <div class="pl-2">
                  <VariableInjectionContext context={child} {contexts} {fields} rows={row.children[child.id] ?? []} onChange={(nextRows) => updateChildRows(rowIndex, child.id, nextRows)} />
                </div>
              {/each}
            </div>
          {/if}
        </div>
        {#if rowIndex < rows.length - 1}<div class="border-b border-dashed"></div>{/if}
      {/each}
    </div>
  {/if}
</section>
