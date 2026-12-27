<script lang="ts">
  import { Input } from '#lib/components/ui/input';
  import type { PdfComponentVariable } from '../pdf-editor-types';
  import VariableInjectionContext, { type PdfVariableRepeatContext, type PdfVariableRepeatRow } from './variable-injection-context.svelte';

  export interface PdfVariableInjectionField {
    variable: PdfComponentVariable;
    componentName: string;
    contextName: string;
  }

  export type PdfVariableRepeatRow = {
    values: Record<string, string>;
    children: Record<string, PdfVariableRepeatRow[]>;
  };
  export type PdfVariableRepeatRows = Record<string, PdfVariableRepeatRow[]>;

  let {
    fields,
    contexts,
    values = $bindable(),
    repeatRows = $bindable()
  }: {
    fields: PdfVariableInjectionField[];
    contexts: PdfVariableRepeatContext[];
    values: Record<string, string>;
    repeatRows: PdfVariableRepeatRows;
  } = $props();

  const globalFields = $derived(fields.filter((field) => !field.variable.contextId));
  const rootContexts = $derived(contexts.filter((context) => !context.parentContextId));
</script>

{#if fields.length === 0 && contexts.length === 0}
  <p class="rounded-md border border-dashed p-5 text-center text-xs text-muted-foreground">Aucune variable à renseigner. Déclarez d’abord des variables dans les blocs Texte.</p>
{:else}
  <div class="max-h-[72vh] overflow-y-auto pr-1">
    {#if globalFields.length > 0}
      <section class="border-b">
        <div class="border-b py-2">
          <h3 class="text-xs font-semibold">Données globales</h3>
          <p class="text-[11px] text-muted-foreground">Valeurs communes au document</p>
        </div>
        {#each globalFields as field (field.variable.id)}
          <label class="grid grid-cols-[minmax(9rem,0.8fr)_minmax(0,2fr)] items-center gap-3 border-b py-2 last:border-b-0">
            <span class="min-w-0">
              <span class="block truncate text-xs font-medium">{field.variable.name}</span>
              <span class="block truncate text-[10px] text-muted-foreground">{field.componentName}</span>
            </span>
            <Input value={values[field.variable.id] ?? ''} oninput={(event) => values = { ...values, [field.variable.id]: (event.currentTarget as HTMLInputElement).value }} placeholder={field.variable.name} class="h-8 text-xs" />
          </label>
        {/each}
      </section>
    {/if}
    {#each rootContexts as context (context.id)}
      <VariableInjectionContext
        {context}
        {contexts}
        {fields}
        rows={repeatRows[context.id] ?? []}
        onChange={(nextRows) => repeatRows = { ...repeatRows, [context.id]: nextRows }}
      />
    {/each}
  </div>
{/if}
