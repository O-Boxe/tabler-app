<script lang="ts">
  import { onMount } from 'svelte';
  import { Button } from '#lib/components/ui/button/index.js';
  import { Input } from '#lib/components/ui/input/index.js';
  import { customTables } from '#lib/registry/custom-tables/custom-tables-registry';
  import { dashboardApi } from '#lib/registry/dashboard/dashboard-api';
  import type { DashboardSheet } from '#lib/registry/dashboard/dashboard-types';
  import { localizeHref, path } from '#lib/path.js';
  import { hiddenCustomTables, navigationGroupContents, navigationGroups, registerNavigation } from '../navigation-registry';
  import { navigationApi } from '../navigation-api';
  import type { NavigationGroup } from '../navigation-types';
  import { Database, GripVertical, LayoutDashboard, Folder, Plus, Pencil, Trash2, Eye, EyeOff, X, Check } from '@lucide/svelte';

  let { mode = 'settings' }: { mode?: 'settings' | 'sidebar' } = $props();
  const groups = navigationGroups.selectAll();
  const tables = customTables.selectAll();
  const hidden = hiddenCustomTables.selectAll();
  const contents = navigationGroupContents.selectAll();
  let sheets = $state<DashboardSheet[]>([]);
  let loading = $state(true);
  let error = $state('');
  let newGroupName = $state('');
  let editingGroup = $state<string | null>(null);
  let editingName = $state('');
  let dragging = $state<{ kind: 'table' | 'sheet'; uuid: string; fromGroup?: string } | null>(null);
  let dropTarget = $state<string | null>(null);
  let dropIndicator = $state<{ groupUuid: string; kind: 'table' | 'sheet'; uuid: string; side: 'before' | 'after' } | null>(null);

  const isSettings = $derived(mode === 'settings');
  const groupedTables = $derived(new Set($contents.flatMap(c => c.tables.map(t => t.table_uuid))));
  const groupedSheets = $derived(new Set($contents.flatMap(c => c.sheets.map(s => s.dashboard_sheet_uuid))));
  const visibleTables = $derived($tables.filter(t => !$hidden.some(h => h.uuid === t.uuid)));
  const ungroupedTables = $derived(visibleTables.filter(t => !groupedTables.has(t.uuid)));
  const ungroupedSheets = $derived(sheets.filter(s => !groupedSheets.has(s.uuid)));

  onMount(() => { void initialize(); });
  async function initialize() {
    try {
      await Promise.all([registerNavigation(), loadSheets()]);
    } catch {
      error = 'Impossible de charger la navigation.';
    } finally {
      loading = false;
    }
  }
  async function loadSheets() { sheets = await dashboardApi.sheets(); }
  function contentFor(groupUuid: string) { return $contents.find(c => c.group_uuid === groupUuid); }
  function startDrag(event: DragEvent, kind: 'table' | 'sheet', uuid: string, fromGroup?: string) {
    dragging = { kind, uuid, fromGroup };
    event.dataTransfer?.setData('text/plain', JSON.stringify({ kind, uuid, fromGroup }));
    if (event.dataTransfer) event.dataTransfer.effectAllowed = 'move';
  }
  function dragOver(event: DragEvent, target: string) {
    event.preventDefault();
    dropTarget = target;
    if (event.dataTransfer) event.dataTransfer.dropEffect = 'move';
  }
  async function dropInGroup(event: DragEvent, groupUuid: string, position = 0) {
    event.preventDefault();
    const raw = event.dataTransfer?.getData('text/plain');
    let item = dragging;
    if (raw) { try { item = JSON.parse(raw); } catch { /* ignore invalid drag payload */ } }
    dragging = null; dropTarget = null; dropIndicator = null;
    if (!item) return;
    try {
      if (item.kind === 'table') await navigationApi.moveTable(item.uuid, { group_uuid: groupUuid, position });
      else await navigationApi.moveSheet(item.uuid, { group_uuid: groupUuid, position });
      await registerNavigation();
    } catch { error = 'Impossible de déplacer cet élément.'; }
  }
  function showEntryDropIndicator(event: DragEvent, groupUuid: string, kind: 'table' | 'sheet', uuid: string) {
    event.preventDefault();
    event.stopPropagation();
    const element = event.currentTarget as HTMLElement;
    const bounds = element.getBoundingClientRect();
    dropIndicator = {
      groupUuid,
      kind,
      uuid,
      side: event.clientY >= bounds.top + bounds.height / 2 ? 'after' : 'before'
    };
    if (event.dataTransfer) event.dataTransfer.dropEffect = 'move';
  }
  async function dropOnEntry(event: DragEvent, groupUuid: string, kind: 'table' | 'sheet', uuid: string, targetIndex: number) {
    event.preventDefault();
    event.stopPropagation();
    const element = event.currentTarget as HTMLElement;
    const bounds = element.getBoundingClientRect();
    const insertAfter = event.clientY >= bounds.top + bounds.height / 2;
    const item = dragging;
    let position = targetIndex + (insertAfter ? 1 : 0);
    if (item?.kind === kind && item.fromGroup === groupUuid) {
      const content = contentFor(groupUuid);
      const sourceIndex = kind === 'table'
        ? (content?.tables ?? []).slice().sort((a, b) => a.position - b.position).findIndex(entry => entry.table_uuid === item.uuid)
        : (content?.sheets ?? []).slice().sort((a, b) => a.position - b.position).findIndex(entry => entry.dashboard_sheet_uuid === item.uuid);
      if (sourceIndex >= 0 && sourceIndex < position) position -= 1;
    }
    dropIndicator = null;
    await dropInGroup(event, groupUuid, position);
  }
  async function dropOutside(event: DragEvent) {
    event.preventDefault();
    const raw = event.dataTransfer?.getData('text/plain');
    let item = dragging;
    if (raw) { try { item = JSON.parse(raw); } catch { /* ignore */ } }
    dragging = null; dropTarget = null;
    if (!item?.fromGroup) return;
    try {
      if (item.kind === 'table') await navigationApi.unlinkTable(item.fromGroup, item.uuid);
      else await navigationApi.unlinkSheet(item.fromGroup, item.uuid);
      await registerNavigation();
    } catch { error = 'Impossible de retirer cet élément du groupe.'; }
  }
  async function createGroup() {
    const name = newGroupName.trim();
    if (!name) return;
    try { await navigationApi.createGroup(name, $groups.length); newGroupName = ''; await registerNavigation(); }
    catch { error = 'Impossible de créer le groupe.'; }
  }
  function beginRename(group: NavigationGroup) { editingGroup = group.uuid; editingName = group.name; }
  async function saveRename(uuid: string) {
    const name = editingName.trim();
    if (!name) return;
    try { await navigationApi.updateGroup(uuid, { name }); editingGroup = null; await registerNavigation(); }
    catch { error = 'Impossible de renommer le groupe.'; }
  }
  async function deleteGroup(group: NavigationGroup) {
    if (!confirm(`Supprimer le groupe « ${group.name} » ? Les éléments seront retirés du groupe, pas supprimés.`)) return;
    try { await navigationApi.deleteGroup(group.uuid); await registerNavigation(); }
    catch { error = 'Impossible de supprimer le groupe.'; }
  }
  async function hideTable(uuid: string) {
    try { await navigationApi.hideTable(uuid); await registerNavigation(); }
    catch { error = 'Impossible de masquer ce tableau.'; }
  }
  async function showTable(uuid: string) {
    try { await navigationApi.showTable(uuid); await registerNavigation(); }
    catch { error = 'Impossible de réafficher ce tableau.'; }
  }
</script>

{#if loading}
  <p class="p-4 text-sm text-muted-foreground">Chargement de la navigation…</p>
{:else}
  <div class={isSettings ? 'w-full space-y-5' : 'space-y-3'}>
    {#if error}<p class="text-sm text-destructive" role="alert">{error}</p>{/if}
    {#if isSettings}
      <div class="flex flex-wrap items-center gap-2">
        <Input class="max-w-sm" placeholder="Nom du nouveau groupe" bind:value={newGroupName} onkeydown={e => e.key === 'Enter' && createGroup()} />
        <Button onclick={createGroup} disabled={!newGroupName.trim()}><Plus class="mr-2 size-4"/>Créer un groupe</Button>
      </div>
    {/if}

    {#each $groups as group (group.uuid)}
      {@const content = contentFor(group.uuid)}
      {@const tableEntries = (content?.tables ?? []).slice().sort((a, b) => a.position - b.position)}
      {@const sheetEntries = (content?.sheets ?? []).slice().sort((a, b) => a.position - b.position)}
      <section class="rounded-lg border bg-card" class:ring-2={dropTarget === group.uuid} class:ring-primary={dropTarget === group.uuid}
        ondragover={e => dragOver(e, group.uuid)} ondragleave={() => { if (dropTarget === group.uuid) dropTarget = null; }}
        ondrop={e => dropInGroup(e, group.uuid, (content?.tables.length ?? 0) + (content?.sheets.length ?? 0))}>
        <header class="flex items-center gap-2 border-b px-3 py-2">
          <Folder class="size-4 text-muted-foreground"/>
          {#if editingGroup === group.uuid}
            <Input class="h-8 max-w-xs" bind:value={editingName} onkeydown={e => e.key === 'Enter' && saveRename(group.uuid)}/>
            <Button size="icon" variant="ghost" onclick={() => saveRename(group.uuid)} aria-label="Enregistrer"><Check class="size-4"/></Button>
            <Button size="icon" variant="ghost" onclick={() => editingGroup = null} aria-label="Annuler"><X class="size-4"/></Button>
          {:else}
            <strong class="min-w-0 flex-1 truncate text-sm">{group.name}</strong>
            {#if isSettings}
              <Button size="icon" variant="ghost" onclick={() => beginRename(group)} aria-label="Renommer le groupe"><Pencil class="size-4"/></Button>
              <Button size="icon" variant="ghost" class="text-destructive" onclick={() => deleteGroup(group)} aria-label="Supprimer le groupe"><Trash2 class="size-4"/></Button>
            {/if}
          {/if}
        </header>
        <div class="min-h-12 space-y-1 p-2">
          {#each tableEntries as entry, index (entry.uuid)}
            {@const table = $tables.find(t => t.uuid === entry.table_uuid)}
            {#if table && !$hidden.some(h => h.uuid === table.uuid)}
              <div draggable="true" ondragstart={e => startDrag(e,'table',table.uuid,group.uuid)} ondragend={() => {dragging=null;dropTarget=null;dropIndicator=null;}}
                ondragover={e => showEntryDropIndicator(e,group.uuid,'table',table.uuid)} ondrop={e => dropOnEntry(e,group.uuid,'table',table.uuid,index)}
                class={`relative flex items-center gap-2 rounded-md px-2 py-1.5 text-sm hover:bg-muted ${dropIndicator?.groupUuid === group.uuid && dropIndicator.kind === 'table' && dropIndicator.uuid === table.uuid ? (dropIndicator.side === 'before' ? 'border-t-2 border-t-primary' : 'border-b-2 border-b-primary') : 'border-y-2 border-transparent'}`}>
                <GripVertical class="size-4 shrink-0 cursor-grab text-muted-foreground"/>
                <Database class="size-4 shrink-0"/><a class="min-w-0 flex-1 truncate" href={localizeHref(`${path.home}/tables/${table.uuid}`)}>{table.plural_name}</a>
                {#if isSettings}<Button size="icon" variant="ghost" onclick={() => hideTable(table.uuid)} aria-label="Masquer"><EyeOff class="size-4"/></Button>{/if}
              </div>
            {/if}
          {/each}
          {#each sheetEntries as entry, index (entry.uuid)}
            {@const sheet = sheets.find(s => s.uuid === entry.dashboard_sheet_uuid)}
            {#if sheet}
              <div draggable="true" ondragstart={e => startDrag(e,'sheet',sheet.uuid,group.uuid)} ondragend={() => {dragging=null;dropTarget=null;dropIndicator=null;}}
                ondragover={e => showEntryDropIndicator(e,group.uuid,'sheet',sheet.uuid)} ondrop={e => dropOnEntry(e,group.uuid,'sheet',sheet.uuid,index)}
                class={`relative flex items-center gap-2 rounded-md px-2 py-1.5 text-sm hover:bg-muted ${dropIndicator?.groupUuid === group.uuid && dropIndicator.kind === 'sheet' && dropIndicator.uuid === sheet.uuid ? (dropIndicator.side === 'before' ? 'border-t-2 border-t-primary' : 'border-b-2 border-b-primary') : 'border-y-2 border-transparent'}`}>
                <GripVertical class="size-4 shrink-0 cursor-grab text-muted-foreground"/>
                <LayoutDashboard class="size-4 shrink-0"/><a class="min-w-0 flex-1 truncate" href={localizeHref(`${path.home}/dashboards/${sheet.uuid}`)}>{sheet.name}</a>
              </div>
            {/if}
          {/each}
          {#if !content?.tables.length && !content?.sheets.length}
            <p class="px-2 py-2 text-xs text-muted-foreground">Déposez ici des tableaux ou des feuilles de dashboard.</p>
          {/if}
        </div>
      </section>
    {/each}

    <section class="rounded-lg border border-dashed p-3" ondragover={e => dragOver(e,'ungrouped')} ondrop={dropOutside}>
      <p class="mb-2 text-xs font-medium text-muted-foreground">Éléments sans groupe</p>
      <div class="space-y-1">
        {#each ungroupedTables as table (table.uuid)}
          <div draggable="true" ondragstart={e => startDrag(e,'table',table.uuid)} ondragend={() => {dragging=null;dropTarget=null;}}
            class="flex items-center gap-2 rounded-md px-2 py-1.5 text-sm hover:bg-muted">
            <GripVertical class="size-4 cursor-grab text-muted-foreground"/><Database class="size-4"/><a class="min-w-0 flex-1 truncate" href={localizeHref(`${path.home}/tables/${table.uuid}`)}>{table.plural_name}</a>
            {#if isSettings}<Button size="icon" variant="ghost" onclick={() => hideTable(table.uuid)} aria-label="Masquer"><EyeOff class="size-4"/></Button>{/if}
          </div>
        {/each}
        {#each ungroupedSheets as sheet (sheet.uuid)}
          <div draggable="true" ondragstart={e => startDrag(e,'sheet',sheet.uuid)} ondragend={() => {dragging=null;dropTarget=null;}}
            class="flex items-center gap-2 rounded-md px-2 py-1.5 text-sm hover:bg-muted">
            <GripVertical class="size-4 cursor-grab text-muted-foreground"/><LayoutDashboard class="size-4"/><a class="min-w-0 flex-1 truncate" href={localizeHref(`${path.home}/dashboards/${sheet.uuid}`)}>{sheet.name}</a>
          </div>
        {/each}
        {#if ungroupedTables.length === 0 && ungroupedSheets.length === 0}<p class="px-2 py-2 text-xs text-muted-foreground">Aucun élément sans groupe.</p>{/if}
      </div>
    </section>

    {#if isSettings && $hidden.length > 0}
      <section class="space-y-2">
        <h3 class="text-sm font-semibold">Tableaux masqués</h3>
        <div class="rounded-lg border divide-y">
          {#each $hidden as item (item.uuid)}
            {@const table = $tables.find(t => t.uuid === item.uuid)}
            {#if table}
              <div class="flex items-center gap-2 px-3 py-2 text-sm"><Database class="size-4 text-muted-foreground"/><span class="flex-1">{table.plural_name}</span><Button size="sm" variant="outline" onclick={() => showTable(table.uuid)}><Eye class="mr-2 size-4"/>Afficher</Button></div>
            {/if}
          {/each}
        </div>
      </section>
    {/if}
  </div>
{/if}
