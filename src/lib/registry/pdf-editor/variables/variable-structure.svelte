<script lang="ts">
  import type { PdfComponentVariable } from '../pdf-editor-types';
  import { Layers3, Variable } from '@lucide/svelte';

  export interface PdfVariableStructureItem {
    variable: PdfComponentVariable;
    componentId: number;
    componentName: string;
    contextName: string;
  }

  let { items, onSelect }: {
    items: PdfVariableStructureItem[];
    onSelect?: (componentId: number) => void;
  } = $props();

  const groupedItems = $derived.by(() => {
    const groups = new Map<string, { name: string; items: PdfVariableStructureItem[] }>();
    for (const item of items) {
      const key = item.variable.contextId ?? 'global';
      const group = groups.get(key) ?? { name: item.contextName, items: [] };
      group.items.push(item);
      groups.set(key, group);
    }
    return [...groups.entries()].map(([id, group]) => ({ id, ...group }));
  });
</script>

<div class="space-y-3">
  {#if items.length === 0}
    <div class="flex flex-col items-center justify-center gap-2 rounded-lg border border-dashed px-4 py-10 text-center">
      <Variable class="size-7 text-muted-foreground" />
      <p class="text-xs font-medium">Aucune variable déclarée</p>
      <p class="max-w-48 text-[11px] text-muted-foreground">Ajoutez des variables depuis les propriétés d’un bloc Texte.</p>
    </div>
  {:else}
    {#each groupedItems as group (group.id)}
      <section class="space-y-1.5">
        <div class="flex items-center gap-2 px-1 text-[11px] font-semibold text-muted-foreground">
          {#if group.id === 'global'}<Variable class="size-3.5" />{:else}<Layers3 class="size-3.5" />{/if}
          <span class="truncate">{group.name}</span>
          <span class="ml-auto tabular-nums">{group.items.length}</span>
        </div>
        <div class="space-y-1">
          {#each group.items as item (item.componentId + '-' + item.variable.id)}
            <button type="button" class="flex w-full items-center gap-2 rounded-md border bg-card px-2.5 py-2 text-left hover:bg-accent" onclick={() => onSelect?.(item.componentId)}>
              <Variable class="size-3.5 shrink-0 text-muted-foreground" />
              <span class="min-w-0 flex-1">
                <span class="block truncate text-xs font-medium">{item.variable.name}</span>
                <span class="block truncate text-[10px] text-muted-foreground">{item.componentName} · {item.variable.type}</span>
              </span>
              <span class="shrink-0 rounded border px-1.5 py-0.5 text-[10px] text-muted-foreground">#{item.componentId}</span>
            </button>
          {/each}
        </div>
      </section>
    {/each}
  {/if}
</div>
