<script lang="ts">
	import { page } from '$app/state';
	import { customTables } from '#lib/registry/custom-tables/custom-tables-registry';
	import CustomTableViewRenderer from '#lib/registry/custom-table-views/components/custom-table-view-renderer.svelte';
	import { selectedCustomTableViewUuid } from '#lib/registry/custom-table-views/custom-table-views-registry';
	import { getDefaultCustomTableViewUuid } from '#lib/registry/custom-table-views/custom-table-view-type';

	const targetTable = $derived(customTables.select(page.params.table_uuid));
	const selectedViewUuid = $derived(
		$selectedCustomTableViewUuid ?? getDefaultCustomTableViewUuid(page.params.table_uuid)
	);

	$effect(() => {
		selectedCustomTableViewUuid.set(
			getDefaultCustomTableViewUuid(page.params.table_uuid)
		);
	});
</script>

{#key page.params.table_uuid}
	{#if $targetTable}
		<div class="flex h-full w-full flex-1 flex-col overflow-auto">
			<CustomTableViewRenderer tableUuid={page.params.table_uuid} viewUuid={selectedViewUuid} />
		</div>
	{:else}
		<div class="flex min-h-32 items-center justify-center text-sm text-muted-foreground">
			Ce tableau est introuvable.
		</div>
	{/if}
{/key}
