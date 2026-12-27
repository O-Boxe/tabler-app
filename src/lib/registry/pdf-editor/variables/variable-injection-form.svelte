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
  <div class="max-h-[72vh] space-y-3 overflow-y-auto pr-1">
    {#if globalFields.length > 0}
      <section class="space-y-2">
        <div class="border-b pb-2">
          <h3 class="text-xs font-semibold">Données globales</h3>
          <p class="text-[11px] text-muted-foreground">Valeurs communes au document</p>
        </div>
        <div class="grid gap-2 sm:grid-cols-3">
          {#each globalFields as field (field.variable.id)}
            <label class="grid min-w-0 gap-1">
              <span class="truncate text-[11px] font-medium">{field.variable.name}</span>
              <Input value={values[field.variable.id] ?? ''} oninput={(event) => values = { ...values, [field.variable.id]: (event.currentTarget as HTMLInputElement).value }} placeholder={field.variable.name} />
              <span class="truncate text-[10px] text-muted-foreground">{field.componentName}</span>
            </label>
          {/each}
        </div>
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
