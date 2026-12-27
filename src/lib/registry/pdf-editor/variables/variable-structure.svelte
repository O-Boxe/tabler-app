<script lang="ts">
  import type { PdfComponentVariable } from '../pdf-editor-types';
  import { Layers3, Variable, Repeat2 } from '@lucide/svelte';

  export interface PdfVariableStructureItem {
    variable: PdfComponentVariable;
    componentId: number;
    componentName: string;
    contextName: string;
  }
  export interface PdfVariableStructureContext {
    id: string;
    name: string;
    componentId?: number;
    parentContextId: string | null;
  }

  let { items, contexts = [], onSelect }: {
    items: PdfVariableStructureItem[];
    contexts?: PdfVariableStructureContext[];
    onSelect?: (componentId: number) => void;
  } = $props();

  const groups = $derived.by(() => {
    const result = new Map<string, {
      id: string; name: string; componentId?: number; parentContextId: string | null;
      items: PdfVariableStructureItem[];
    }>();
    result.set('global', { id: 'global', name: 'Données globales', parentContextId: null, items: [] });
    for (const context of contexts) result.set(context.id, {
      id: context.id, name: context.name, componentId: context.componentId,
      parentContextId: context.parentContextId, items: []
    });
    for (const item of items) {
      const key = item.variable.contextId ?? 'global';
      const group = result.get(key) ?? { id: key, name: item.contextName, parentContextId: null, items: [] };
      group.items.push(item);
      result.set(key, group);
    }
    const depthOf = (id: string, seen = new Set<string>()): number => {
      const group = result.get(id);
      if (!group?.parentContextId || seen.has(id)) return 0;
      seen.add(id);
      return 1 + depthOf(group.parentContextId, seen);
    };
    return [...result.values()]
      .filter((group) => group.id === 'global' || contexts.some((context) => context.id === group.id) || group.items.length > 0)
      .sort((a, b) => a.id === 'global' ? -1 : b.id === 'global' ? 1 : depthOf(a.id) - depthOf(b.id));
  });
</script>

<div class="space-y-0.5">
  {#if groups.length === 1 && groups[0].items.length === 0}
    <div class="flex flex-col items-center justify-center gap-2 rounded-lg border border-dashed px-4 py-10 text-center">
      <Variable class="size-7 text-muted-foreground" />
      <p class="text-xs font-medium">Aucune variable ni répétition</p>
      <p class="max-w-48 text-[11px] text-muted-foreground">Ajoutez des variables depuis les propriétés d’un bloc Texte ou configurez une répétition sur un bloc.</p>
    </div>
  {:else}
    {#each groups as group (group.id)}
      {#if group.id === 'global'}
        {#if group.items.length > 0}
          <div class="flex items-center gap-2 px-2 py-1.5 text-[11px] font-semibold text-muted-foreground">
            <Variable class="size-3.5" /><span>{group.name}</span>
            <span class="ml-auto tabular-nums">{group.items.length}</span>
          </div>
          {#each group.items as item (item.componentId + '-' + item.variable.id)}
            <button type="button" class="flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left text-xs hover:bg-accent" onclick={() => onSelect?.(item.componentId)}>
              <Variable class="size-3.5 shrink-0 text-muted-foreground" />
              <span class="min-w-0 flex-1 truncate">{item.variable.name}</span>
              <span class="text-[10px] text-muted-foreground">#{item.componentId}</span>
            </button>
          {/each}
        {/if}
      {:else}
        {@const depth = (() => {
          let current = group, depth = 0;
          const seen = new Set<string>([group.id]);
          while (current.parentContextId && !seen.has(current.parentContextId)) {
            seen.add(current.parentContextId);
            const parent = groups.find((candidate) => candidate.id === current.parentContextId);
            if (!parent) break;
            current = parent;
            depth++;
          }
          return depth;
        })()}
        <button type="button" class="flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left text-xs hover:bg-accent" style:padding-left={`${8 + depth * 14}px`} onclick={() => group.componentId !== undefined && onSelect?.(group.componentId)}>
          <Repeat2 class="size-3.5 shrink-0 text-muted-foreground" />
          <span class="min-w-0 flex-1 truncate font-medium">{group.name}</span>
          <span class="text-[10px] text-muted-foreground">{group.items.length}</span>
          {#if group.componentId !== undefined}<span class="text-[10px] text-muted-foreground">#{group.componentId}</span>{/if}
        </button>
        {#each group.items as item (item.componentId + '-' + item.variable.id)}
          <button type="button" class="flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left text-xs hover:bg-accent" style:padding-left={`${22 + depth * 14}px`} onclick={() => onSelect?.(item.componentId)}>
            <Variable class="size-3.5 shrink-0 text-muted-foreground" />
            <span class="min-w-0 flex-1 truncate">{item.variable.name}</span>
            <span class="text-[10px] text-muted-foreground">#{item.componentId}</span>
          </button>
        {/each}
      {/if}
    {/each}
  {/if}
</div>
