<script lang="ts">
  import { page } from '$app/state';
  import DashboardSheetManager from '#lib/registry/dashboard/components/dashboard-sheet-manager.svelte';
</script>

<DashboardSheetManager sheetId={page.params.sheet_uuid}/>
