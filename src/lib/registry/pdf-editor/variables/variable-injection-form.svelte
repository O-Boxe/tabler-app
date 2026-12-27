<script lang="ts">
  import { Input } from '#lib/components/ui/input';
  import type { PdfComponentVariable } from '../pdf-editor-types';

  export interface PdfVariableInjectionField {
    variable: PdfComponentVariable;
    componentName: string;
    contextName: string;
  }

  let { fields, values = $bindable() }: {
    fields: PdfVariableInjectionField[];
    values: Record<string, string>;
  } = $props();

  const groupedFields = $derived.by(() => {
    const groups = new Map<string, { name: string; fields: PdfVariableInjectionField[] }>();
    for (const field of fields) {
      const key = field.variable.contextId ?? 'global';
      const group = groups.get(key) ?? { name: field.contextName, fields: [] };
      group.fields.push(field);
      groups.set(key, group);
    }
    return [...groups.entries()].map(([id, group]) => ({ id, ...group }));
  });
</script>

{#if fields.length === 0}
  <p class="rounded-md border border-dashed p-5 text-center text-xs text-muted-foreground">Aucune variable à renseigner. Déclarez d’abord des variables dans les blocs Texte.</p>
{:else}
  <div class="max-h-[55vh] space-y-5 overflow-y-auto pr-1">
    {#each groupedFields as group (group.id)}
      <section class="space-y-3">
        <div class="border-b pb-2">
          <h3 class="text-xs font-semibold">{group.name}</h3>
          <p class="text-[11px] text-muted-foreground">{group.id === 'global' ? 'Valeurs communes au document' : 'Valeurs de ce contexte de répétition'}</p>
        </div>
        <div class="grid gap-3">
          {#each group.fields as field (field.variable.id + '-' + field.componentName)}
            <div class="grid gap-1.5">
              <label class="text-xs font-medium">{field.variable.name}</label>
              <Input value={values[field.variable.id] ?? ''} oninput={(event) => values = { ...values, [field.variable.id]: (event.currentTarget as HTMLInputElement).value }} placeholder={field.variable.name} />
              <p class="text-[10px] text-muted-foreground">{field.componentName} · {field.variable.type}</p>
            </div>
          {/each}
        </div>
      </section>
    {/each}
  </div>
{/if}
