<script lang="ts">
  import { Button } from '#lib/components/ui/button/index.js';
  import { dashboardApi } from '../dashboard-api';
  import type { DashboardCalculation } from '../dashboard-types';
  import DashboardCalculationDialog from './dashboard-calculation-dialog.svelte';
  import Plus from '@lucide/svelte/icons/plus';
  import Trash2 from '@lucide/svelte/icons/trash-2';
  import Pencil from '@lucide/svelte/icons/pencil';

  let { widgetId }: { widgetId: string } = $props();
  let items = $state<DashboardCalculation[]>([]);
  let open = $state(false);
  let selected = $state<DashboardCalculation | null>(null);
  let loading = $state(true);
  let error = $state('');

  const operationLabels: Record<string, string> = {
    sum: 'Somme', average: 'Moyenne', add: 'Addition',
    subtract: 'Soustraction', multiply: 'Multiplication', divide: 'Division'
  };
  async function refresh() {
    loading = true;
    error = '';
    try { items = await dashboardApi.calculations(widgetId); }
    catch { error = 'Impossible de charger les calculs.'; }
    finally { loading = false; }
  }
  $effect(() => { void refresh(); });
  function edit(item: DashboardCalculation | null) { selected = item; open = true; }
  async function remove(item: DashboardCalculation) {
    if (!confirm(`Supprimer le calcul « ${item.name} » ?`)) return;
    try { await dashboardApi.deleteCalculation(widgetId, item.uuid); await refresh(); }
    catch { error = 'Impossible de supprimer ce calcul. Un autre calcul peut en dépendre.'; }
  }
</script>

<section class="space-y-3">
  <div class="flex items-center justify-between gap-2">
    <div><h3 class="text-sm font-semibold">Calculs</h3><p class="text-xs text-muted-foreground">Agrégations et formules utilisées pour produire la valeur du widget.</p></div>
    <Button size="sm" variant="outline" onclick={() => edit(null)}><Plus class="mr-1 size-4"/>Ajouter</Button>
  </div>
  {#if loading}<p class="text-sm text-muted-foreground">Chargement…</p>
  {:else if items.length === 0}<p class="rounded-lg border border-dashed p-4 text-sm text-muted-foreground">Aucun calcul configuré.</p>
  {:else}
    <div class="space-y-2">
      {#each items as item (item.uuid)}
        <div class="flex items-center justify-between gap-3 rounded-lg border p-3">
          <div class="min-w-0"><p class="truncate text-sm font-medium">{item.name}</p><p class="text-xs text-muted-foreground">{operationLabels[item.operation] ?? item.operation}</p></div>
          <div class="flex gap-1"><Button size="icon" variant="ghost" aria-label="Modifier le calcul" onclick={() => edit(item)}><Pencil class="size-4"/></Button><Button size="icon" variant="ghost" aria-label="Supprimer le calcul" onclick={() => remove(item)}><Trash2 class="size-4"/></Button></div>
        </div>
      {/each}
    </div>
  {/if}
  {#if error}<p class="text-sm text-destructive">{error}</p>{/if}
</section>
<DashboardCalculationDialog bind:open widgetId={widgetId} calculation={selected} onSaved={() => { void refresh(); }}/>
