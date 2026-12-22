<script lang="ts">
  import { Button } from '#lib/components/ui/button/index.js';
  import { Input } from '#lib/components/ui/input/index.js';
  import { dashboardApi } from '../dashboard-api';
  import type { DashboardRow, DashboardWidget } from '../dashboard-types';
  import DashboardWidgetDialog from './dashboard-widget-dialog.svelte';
  import Plus from '@lucide/svelte/icons/plus';
  import Pencil from '@lucide/svelte/icons/pencil';
  import Trash2 from '@lucide/svelte/icons/trash-2';

  let { row, onChanged = () => {}, onDeleted = () => {} }: { row: DashboardRow; onChanged?: () => void; onDeleted?: () => void } = $props();
  let widgets = $state<DashboardWidget[]>([]); let columns = $state(String(row.columns_count));
  let dialogOpen = $state(false); let selected = $state<DashboardWidget|null>(null); let loading = $state(false); let error = $state('');
  async function refresh() { loading=true; try { widgets=await dashboardApi.widgets(row.uuid); } catch { error='Chargement des widgets impossible.'; } finally { loading=false; } }
  $effect(() => { void refresh(); });
  async function saveColumns() { try { await dashboardApi.updateRow(row.uuid,{columns_count:Number(columns)}); onChanged(); } catch { error='Impossible de modifier le nombre de colonnes.'; } }
  async function removeRow() { if (!confirm('Supprimer cette ligne et ses widgets ?')) return; try { await dashboardApi.deleteRow(row.uuid); onDeleted(); } catch { error='Suppression impossible.'; } }
  async function removeWidget(widget: DashboardWidget) { if (!confirm(`Supprimer le widget « ${widget.name} » ?`)) return; try { await dashboardApi.deleteWidget(widget.uuid); await refresh(); onChanged(); } catch { error='Suppression du widget impossible.'; } }
  function edit(widget: DashboardWidget|null) { selected=widget; dialogOpen=true; }
  async function saved() { await refresh(); onChanged(); }
  function typeLabel(type: DashboardWidget['widget_type']) {
    return ({ kpi: 'Indicateur KPI', chart: 'Courbe', bar_chart: 'Barres', area_chart: 'Aire' })[type];
  }
</script>
<section class="rounded-xl border bg-card p-4 space-y-3">
  <header class="flex flex-wrap items-center justify-between gap-3">
    <div class="flex items-center gap-2"><span class="text-sm font-semibold">Ligne {row.position+1}</span><span class="text-xs text-muted-foreground">{widgets.length}/{row.columns_count} widgets</span></div>
    <div class="flex items-center gap-2"><label class="text-xs text-muted-foreground">Colonnes</label><Input class="h-8 w-16" type="number" min="1" max="4" bind:value={columns} onchange={saveColumns}/><Button variant="ghost" size="icon" onclick={removeRow} aria-label="Supprimer la ligne"><Trash2 class="size-4"/></Button></div>
  </header>
  {#if error}<p class="text-sm text-destructive">{error}</p>{/if}
  <div class="grid gap-3" style={`grid-template-columns: repeat(${row.columns_count}, minmax(0, 1fr))`}>
    {#each Array.from({length: row.columns_count}) as _, i}
      {@const widget=widgets.find((item)=>item.position===i)}
      <div class="min-h-28 rounded-lg border border-dashed p-3 flex flex-col justify-between gap-3">
        {#if widget}
          <div><p class="font-medium text-sm">{widget.name}</p><p class="text-xs text-muted-foreground">{typeLabel(widget.widget_type)} · {widget.frequency==='day'?'Jour':widget.frequency==='month'?'Mois':'Année'}</p></div>
          <div class="flex justify-end gap-1"><Button variant="ghost" size="icon" onclick={()=>edit(widget)} aria-label="Configurer"><Pencil class="size-4"/></Button><Button variant="ghost" size="icon" onclick={()=>removeWidget(widget)} aria-label="Supprimer"><Trash2 class="size-4"/></Button></div>
        {:else}
          <p class="text-xs text-muted-foreground">Emplacement {i+1} · Vide</p>
          <Button variant="outline" size="sm" onclick={()=>{selected=null; dialogOpen=true;}} disabled={loading}><Plus class="mr-2 size-4"/>Assigner un widget</Button>
        {/if}
      </div>
    {/each}
  </div>
</section>
<DashboardWidgetDialog bind:open={dialogOpen} rowId={row.uuid} widget={selected} position={Array.from({length: row.columns_count}, (_, i) => i).find((i) => !widgets.some((item) => item.position === i)) ?? widgets.length} onSaved={saved}/>
