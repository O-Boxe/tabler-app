<script lang="ts">
  import { Button } from '#lib/components/ui/button/index.js';
  import { dashboardApi } from '../dashboard-api';
  import type { DashboardSearch } from '../dashboard-types';
  import DashboardSearchDialog from './dashboard-search-dialog.svelte';
  import Plus from '@lucide/svelte/icons/plus';
  import Pencil from '@lucide/svelte/icons/pencil';
  import Trash2 from '@lucide/svelte/icons/trash-2';

  let { widgetId }: { widgetId: string } = $props();
  let items = $state<DashboardSearch[]>([]);
  let open = $state(false);
  let selected = $state<DashboardSearch | null>(null);
  let loading = $state(true);
  let error = $state('');

  async function refresh() {
    loading = true;
    error = '';
    try { items = await dashboardApi.searches(widgetId); }
    catch { error = 'Impossible de charger les recherches.'; }
    finally { loading = false; }
  }
  $effect(() => { void refresh(); });
  function edit(item: DashboardSearch | null) { selected = item; open = true; }
  async function remove(item: DashboardSearch) {
    if (!confirm(`Supprimer la recherche « ${item.name} » ? Les calculs qui l’utilisent peuvent devenir invalides.`)) return;
    try { await dashboardApi.deleteSearch(widgetId, item.uuid); await refresh(); }
    catch { error = 'Impossible de supprimer cette recherche.'; }
  }
</script>

<section class="space-y-3">
  <div class="flex items-center justify-between gap-2">
    <div><h3 class="text-sm font-semibold">Recherches</h3><p class="text-xs text-muted-foreground">Sources de données et filtres utilisés par les calculs.</p></div>
    <Button size="sm" variant="outline" onclick={() => edit(null)}><Plus class="mr-1 size-4"/>Ajouter</Button>
  </div>
  {#if loading}<p class="text-sm text-muted-foreground">Chargement…</p>
  {:else if items.length === 0}<p class="rounded-lg border border-dashed p-4 text-sm text-muted-foreground">Aucune recherche configurée.</p>
  {:else}
    <div class="space-y-2">
      {#each items as item (item.uuid)}
        <div class="flex items-center justify-between gap-3 rounded-lg border p-3">
          <div class="min-w-0"><p class="truncate text-sm font-medium">{item.name}</p><p class="text-xs text-muted-foreground">Table : {item.table_uuid} · Position : {item.position + 1}</p></div>
          <div class="flex shrink-0 gap-1">
            <Button size="icon" variant="ghost" aria-label="Modifier la recherche" onclick={() => edit(item)}><Pencil class="size-4"/></Button>
            <Button size="icon" variant="ghost" aria-label="Supprimer la recherche" onclick={() => remove(item)}><Trash2 class="size-4"/></Button>
          </div>
        </div>
      {/each}
    </div>
  {/if}
  {#if error}<p class="text-sm text-destructive">{error}</p>{/if}
</section>
<DashboardSearchDialog bind:open widgetId={widgetId} search={selected} position={items.length} onSaved={() => { void refresh(); }}/>
