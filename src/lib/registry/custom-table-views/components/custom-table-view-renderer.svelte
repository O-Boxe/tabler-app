<script lang="ts">
	import {
		customTableViews,
		customTableViewTypes
	} from '../custom-table-views-registry';
	import { customTables } from '#lib/registry/custom-tables/custom-tables-registry';
	import {
		createDefaultCustomTableView,
		DEFAULT_CUSTOM_TABLE_VIEW_UUID_PREFIX
	} from '../custom-table-view-type';

	interface Props {
		tableUuid: string;
		viewUuid: string;
	}

	let { tableUuid, viewUuid }: Props = $props();

	const configuredViewsStore = customTableViews.selectAll();
	const viewTypesStore = customTableViewTypes.selectAll();
	const tablesStore = customTables.selectAll();

	let view = $derived(
		viewUuid.startsWith(DEFAULT_CUSTOM_TABLE_VIEW_UUID_PREFIX)
			? createDefaultCustomTableView(viewUuid.slice(DEFAULT_CUSTOM_TABLE_VIEW_UUID_PREFIX.length))
			: $configuredViewsStore.find((item) => item.uuid === viewUuid)
	);
	let table = $derived($tablesStore.find((item) => item.uuid === tableUuid));
	let viewType = $derived(
		view ? $viewTypesStore.find((item) => item.type === view.type) : undefined
	);
</script>

{#if view && table && viewType}
	{@const ViewComponent = viewType.Component}
	<ViewComponent props={view.props} {table} {viewUuid} />
{:else if view && !table}
	<div class="flex min-h-32 items-center justify-center text-sm text-muted-foreground">
		Le tableau associé à cette vue est introuvable.
	</div>
{:else if view && !viewType}
	<div class="flex min-h-32 items-center justify-center text-sm text-muted-foreground">
		Le type de cette vue n'est pas disponible.
	</div>
{:else}
	<div class="flex min-h-32 items-center justify-center text-sm text-muted-foreground">
		Cette vue est introuvable.
	</div>
{/if}
