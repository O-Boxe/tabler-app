<script lang="ts">
  import { onMount } from 'svelte';
  import { goto } from '$app/navigation';
  import { localizeHref } from '#lib/path.js';
  import { Button } from '#lib/components/ui/button/index.js';
  import { dashboardApi } from '../dashboard-api';
  import type { DashboardRow, DashboardSheet } from '../dashboard-types';
  import DashboardRowEditor from './dashboard-row-editor.svelte';
  import Plus from '@lucide/svelte/icons/plus';
  import Trash2 from '@lucide/svelte/icons/trash-2';
  import Pencil from '@lucide/svelte/icons/pencil';
  import Eye from '@lucide/svelte/icons/eye';
  import DashboardSheetDialog from './dashboard-sheet-dialog.svelte';

  let { sheetId }: { sheetId: string } = $props();
  let sheet = $state<DashboardSheet|null>(null);
  let rows = $state<DashboardRow[]>([]);
  let loading = $state(true);
  let error = $state('');
  let editOpen = $state(false);
  async function load() {
    loading=true; error='';
    try {
      const [currentSheet, nextRows] = await Promise.all([dashboardApi.sheet(sheetId), dashboardApi.rows(sheetId)]);
      sheet=currentSheet;
      rows=nextRows.sort((a,b)=>a.position-b.position);
      if (!sheet) error='Cette feuille est introuvable.';
    } catch { error='Impossible de charger cette feuille de dashboard.'; }
    finally { loading=false; }
  }
  onMount(() => { void load(); });
  async function addRow() {
    try { await dashboardApi.createRow(sheetId,rows.length,2); await load(); }
    catch { error='Impossible d’ajouter une ligne.'; }
  }
  async function removeSheet() {
    if (!confirm('Supprimer cette feuille ainsi que toutes ses lignes et widgets ?')) return;
    try { await dashboardApi.deleteSheet(sheetId); await goto(localizeHref('/workspace')); }
    catch { error='Suppression de la feuille impossible.'; }
  }
</script>
<div class="mx-auto w-full max-w-6xl space-y-6 p-6">
  {#if loading}
    <div class="py-16 text-center text-sm text-muted-foreground">Chargement de la feuille…</div>
  {:else if sheet}
    <header class="flex flex-wrap items-start justify-between gap-4">
      <div><p class="text-sm text-muted-foreground">Tableau de bord</p><h1 class="text-2xl font-semibold tracking-tight">{sheet.name}</h1><p class="mt-1 text-sm text-muted-foreground">Organisez vos indicateurs en lignes et emplacements.</p></div>
      <div class="flex gap-2"><Button variant="outline" onclick={()=>goto(localizeHref(`/workspace/dashboards/${sheetId}/view`))}><Eye class="mr-2 size-4"/>Consulter</Button><Button variant="outline" onclick={()=>editOpen=true}><Pencil class="mr-2 size-4"/>Renommer</Button><Button variant="destructive" onclick={removeSheet}><Trash2 class="mr-2 size-4"/>Supprimer</Button></div>
    </header>
    {#if error}<p class="text-sm text-destructive" role="alert">{error}</p>{/if}
    <div class="space-y-4">
      {#each rows as row (row.uuid)}
        <DashboardRowEditor {row} onChanged={load} onDeleted={load}/>
      {/each}
      <Button variant="outline" class="w-full border-dashed" onclick={addRow}><Plus class="mr-2 size-4"/>Ajouter une ligne</Button>
      {#if rows.length===0}<div class="rounded-xl border border-dashed p-8 text-center text-sm text-muted-foreground">Cette feuille est vide. Ajoutez une ligne pour commencer à placer vos widgets.</div>{/if}
    </div>
    <DashboardSheetDialog bind:open={editOpen} {sheet} onSaved={load}/>
  {:else}
    <div class="py-16 text-center text-sm text-muted-foreground">{error || 'Feuille introuvable.'}</div>
  {/if}
</div>
