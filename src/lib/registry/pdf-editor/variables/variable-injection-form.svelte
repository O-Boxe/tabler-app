<script lang="ts">
  import { Input } from '#lib/components/ui/input';
  import * as Button from '#lib/components/ui/button';
  import { Plus, Trash2, Repeat2 } from '@lucide/svelte';
  import type { PdfComponentVariable } from '../pdf-editor-types';

  export interface PdfVariableInjectionField {
    variable: PdfComponentVariable;
    componentName: string;
    contextName: string;
  }

  export type PdfVariableRepeatRows = Record<string, Array<Record<string, string>>>;

  let {
    fields,
    values = $bindable(),
    repeatRows = $bindable()
  }: {
    fields: PdfVariableInjectionField[];
    values: Record<string, string>;
    repeatRows: PdfVariableRepeatRows;
  } = $props();

  const groupedFields = $derived.by(() => {
    const groups = new Map<string, { name: string; fields: PdfVariableInjectionField[] }>();
    for (const field of fields) {
      const key = field.variable.contextId ?? 'global';
      const group = groups.get(key) ?? { name: field.contextName, fields: [] };
      if (!group.fields.some((item) => item.variable.id === field.variable.id)) group.fields.push(field);
      groups.set(key, group);
    }
    return [...groups.entries()].map(([id, group]) => ({ id, ...group, repeating: id !== 'global' }));
  });

  function updateRepeatValue(contextId: string, rowIndex: number, variableId: string, value: string) {
    const rows = [...(repeatRows[contextId] ?? [])];
    rows[rowIndex] = { ...(rows[rowIndex] ?? {}), [variableId]: value };
    repeatRows = { ...repeatRows, [contextId]: rows };
  }

  function addRow(contextId: string) {
    repeatRows = { ...repeatRows, [contextId]: [...(repeatRows[contextId] ?? [{}]), {}] };
  }

  function removeRow(contextId: string, rowIndex: number) {
    const rows = [...(repeatRows[contextId] ?? [])];
    rows.splice(rowIndex, 1);
    repeatRows = { ...repeatRows, [contextId]: rows };
  }
</script>

{#if fields.length === 0}
  <p class="rounded-md border border-dashed p-5 text-center text-xs text-muted-foreground">Aucune variable à renseigner. Déclarez d’abord des variables dans les blocs Texte.</p>
{:else}
  <div class="max-h-[60vh] space-y-5 overflow-y-auto pr-1">
    {#each groupedFields as group (group.id)}
      <section class="space-y-3">
        <div class="flex items-center justify-between gap-2 border-b pb-2">
          <div class="min-w-0">
            <h3 class="text-xs font-semibold">{group.name}</h3>
            <p class="text-[11px] text-muted-foreground">{group.repeating ? 'Données répétées : ajoutez une ligne par élément.' : 'Valeurs communes au document'}</p>
          </div>
          {#if group.repeating}
            <Button.Root type="button" size="sm" variant="outline" class="h-7 shrink-0 gap-1 px-2 text-[11px]" onclick={() => addRow(group.id)}>
              <Plus class="size-3.5" />Ajouter une ligne
            </Button.Root>
          {/if}
        </div>

        {#if group.repeating}
          {@const rows = repeatRows[group.id] ?? []}
          {#if rows.length === 0}
            <div class="rounded-md border border-dashed p-4 text-center">
              <Repeat2 class="mx-auto mb-2 size-5 text-muted-foreground" />
              <p class="text-xs text-muted-foreground">Aucune ligne. Ajoutez une ligne pour afficher ce bloc répété.</p>
              <Button.Root type="button" size="sm" variant="outline" class="mt-3 h-7 gap-1 text-[11px]" onclick={() => addRow(group.id)}>
                <Plus class="size-3.5" />Ajouter la première ligne
              </Button.Root>
            </div>
          {:else}
            <div class="space-y-3">
              {#each rows as row, rowIndex (rowIndex)}
                <div class="space-y-2 rounded-md border bg-muted/20 p-2.5">
                  <div class="flex items-center justify-between">
                    <span class="text-[11px] font-semibold">Ligne {rowIndex + 1}</span>
                    <Button.Root type="button" size="icon" variant="ghost" class="size-7 text-muted-foreground hover:text-destructive" aria-label="Supprimer cette ligne" onclick={() => removeRow(group.id, rowIndex)}>
                      <Trash2 class="size-3.5" />
                    </Button.Root>
                  </div>
                  <div class="grid gap-2 sm:grid-cols-2">
                    {#each group.fields as field (field.variable.id)}
                      <label class="grid min-w-0 gap-1">
                        <span class="truncate text-[11px] font-medium">{field.variable.name}</span>
                        <Input value={row[field.variable.id] ?? ''} oninput={(event) => updateRepeatValue(group.id, rowIndex, field.variable.id, (event.currentTarget as HTMLInputElement).value)} placeholder={field.variable.name} class="h-8 text-xs" />
                      </label>
                    {/each}
                  </div>
                </div>
              {/each}
            </div>
          {/if}
        {:else}
          <div class="grid gap-3 sm:grid-cols-2">
            {#each group.fields as field (field.variable.id)}
              <label class="grid min-w-0 gap-1.5">
                <span class="truncate text-xs font-medium">{field.variable.name}</span>
                <Input value={values[field.variable.id] ?? ''} oninput={(event) => values = { ...values, [field.variable.id]: (event.currentTarget as HTMLInputElement).value }} placeholder={field.variable.name} />
                <span class="truncate text-[10px] text-muted-foreground">{field.componentName}</span>
              </label>
            {/each}
          </div>
        {/if}
      </section>
    {/each}
  </div>
{/if}
