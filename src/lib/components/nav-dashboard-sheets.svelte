<script lang="ts">
  import { onMount } from 'svelte';
  import { goto } from '$app/navigation';
  import { page } from '$app/state';
  import * as Sidebar from '#lib/components/ui/sidebar/index.js';
  import { Button } from '#lib/components/ui/button/index.js';
  import { dashboardApi } from '#lib/registry/dashboard/dashboard-api';
  import type { DashboardSheet } from '#lib/registry/dashboard/dashboard-types';
  import DashboardSheetDialog from '#lib/registry/dashboard/components/dashboard-sheet-dialog.svelte';
  import LayoutDashboard from '@lucide/svelte/icons/layout-dashboard';
  import Plus from '@lucide/svelte/icons/plus';
  import { localizeHref, path } from '#lib/path.js';

  let sheets = $state<DashboardSheet[]>([]);
  let open = $state(false);
  let error = $state('');
  async function load() { try { sheets=await dashboardApi.sheets(); } catch { error='Chargement des feuilles impossible.'; } }
  onMount(() => { void load(); });
  async function created(sheet: DashboardSheet) {
    sheets=[...sheets,sheet];
    await goto(localizeHref(`${path.home}/dashboards/${sheet.uuid}`));
  }
</script>
<Sidebar.Group>
  <div class="flex items-center justify-between">
    <Sidebar.GroupLabel>Feuilles de dashboard</Sidebar.GroupLabel>
    <Button variant="ghost" size="icon-xs" onclick={()=>open=true} aria-label="Créer une feuille" title="Créer une feuille"><Plus class="size-4"/></Button>
  </div>
  <Sidebar.Menu>
    {#each sheets as sheet (sheet.uuid)}
      <Sidebar.MenuItem>
        <Sidebar.MenuButton isActive={page.params.sheet_uuid===sheet.uuid} tooltipContent={sheet.name}>
          {#snippet child({props})}
            <a href={localizeHref(`${path.home}/dashboards/${sheet.uuid}`)} {...props}>
              <LayoutDashboard/><span class="truncate">{sheet.name}</span>
            </a>
          {/snippet}
        </Sidebar.MenuButton>
      </Sidebar.MenuItem>
    {/each}
    {#if sheets.length===0}
      <p class="px-2 py-1 text-xs text-muted-foreground">{error || 'Aucune feuille créée'}</p>
    {/if}
  </Sidebar.Menu>
</Sidebar.Group>
<DashboardSheetDialog bind:open onSaved={created}/>
