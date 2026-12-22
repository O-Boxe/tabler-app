<script lang="ts">
  import { page } from '$app/state';
  import DashboardSheetView from '#lib/registry/dashboard/components/dashboard-sheet-view.svelte';
</script>

<DashboardSheetView sheetId={page.params.sheet_uuid}/>
