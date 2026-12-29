<script lang="ts">
	import {
		customTableViews,
		customTableViewTypes
	} from '../custom-table-views-registry';
	import { customTables } from '#lib/registry/custom-tables/custom-tables-registry';
	import {
		createDefaultCustomTableView,
		DEFAULT_CUSTOM_TABLE_VIEW_UUID
	} from '../custom-table-view-type';

	interface Props {
		viewUuid: string;
		tableUuid?: string;
	}

	let { viewUuid, tableUuid }: Props = $props();

	const configuredViewsStore = customTableViews.selectAll();
	const viewTypesStore = customTableViewTypes.selectAll();
	const tablesStore = customTables.selectAll();

	let view = $derived(
		viewUuid === DEFAULT_CUSTOM_TABLE_VIEW_UUID
			? (tableUuid ? createDefaultCustomTableView(tableUuid) : undefined)
			: $configuredViewsStore.find((item) => item.uuid === viewUuid)
	);
	let table = $derived(
		view ? $tablesStore.find((item) => item.uuid === view.table_uuid) : undefined
	);
	let viewType = $derived(
		view ? $viewTypesStore.find((item) => item.type === view.type) : undefined
	);
</script>

{#if view && table && viewType}
	{@const ViewComponent = viewType.Component}
	<ViewComponent {...view.props} {table} />
{:else if view && !table}
	<div class="flex min-h-32 items-center justify-center text-sm text-muted-foreground">
		Le tableau associé à cette vue est introuvable.
	</div>
{:else if view && !viewType}
	<div class="flex min-h-32 items-center justify-center text-sm text-muted-foreground">
		Le type de cette vue n'est pas disponible.
	</div>
{/if}
