<script lang="ts">
	import { page } from '$app/state';
	import { customTables } from '#lib/registry/custom-tables/custom-tables-registry';
	import CustomTableViewSelector from '#lib/registry/custom-table-views/components/custom-table-view-selector.svelte';
	import CustomTableViewRenderer from '#lib/registry/custom-table-views/components/custom-table-view-renderer.svelte';
	import { getDefaultCustomTableViewUuid } from '#lib/registry/custom-table-views/custom-table-view-type';

	const targetTable = $derived(customTables.select(page.params.table_uuid));

	let selectedViewUuid = $state(
		getDefaultCustomTableViewUuid(page.params.table_uuid)
	);

	$effect(() => {
		selectedViewUuid = getDefaultCustomTableViewUuid(page.params.table_uuid);
	});
</script>

{#key page.params.table_uuid}
	{#if $targetTable}
		<div class="flex h-full w-full flex-1 flex-col overflow-hidden">
			<div class="flex min-h-0 flex-1 flex-col overflow-hidden">
				<CustomTableViewRenderer viewUuid={selectedViewUuid} />
			</div>
		</div>
	{:else}
		<div class="flex min-h-32 items-center justify-center text-sm text-muted-foreground">
			Ce tableau est introuvable.
		</div>
	{/if}
{/key}
