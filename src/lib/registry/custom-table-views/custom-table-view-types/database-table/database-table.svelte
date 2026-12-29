<script>
	import { onMount, setContext } from 'svelte';
	import { get } from '../../../../../lib/api';
	import DatabaseTableBottomBar from './database-table-bottom-bar.svelte';
	import DatabaseTableContent from './database-table-content.svelte';
	import DatabaseTableTopBar from './database-table-top-bar.svelte';
	import { serializeApiFilter } from '#lib/registry/custom-tables/components/advanced-filter-types.ts';
	import RelationRecordPickerDialog from '#lib/registry/custom-table-fields/field-types/relation/components/RelationRecordPickerDialog.svelte';
	import { RELATION_PICKER_CONTEXT } from '#lib/registry/custom-table-fields/field-types/relation/components/relation-picker-context';

	let { table } = $props();

	let relationPickerOpen = $state(false);
	let relationPickerRequest = $state(null);

	setContext(RELATION_PICKER_CONTEXT, {
		openPicker(request) {
			relationPickerRequest = request;
			relationPickerOpen = true;
		}
	});

	function selectRelationRecord(record) {
		const request = relationPickerRequest;
		if (!request) return;
		request.onSelect(record);
		if (!request.multiple) relationPickerOpen = false;
	}

	let addMode = $state(false);

	let rows = $state(null);

	let edited = $state({});
	let columnWidths = $state({});
	let columnWidthsLoaded = $state(false);
	let simpleFilters = $state([]);
	let advancedFilter = $state(null);
	let advancedFilterEnabled = $state(false);
	let reloadSequence = 0;

	$effect(() => {
		for (const field of table.custom_fields) {
			if (columnWidths[field.uuid] === undefined) {
				columnWidths[field.uuid] = field.width ?? 100;
			}
		}
	});

	const pageSizeOptions = [10, 25, 50, 100];

	let ctx = $state({
		table,
		columns: table.custom_fields,
		offset: 0,
		limit: 50,
		total: 0,
		pageSizeOptions,
		setLimit: async (limit) => {
			ctx.limit = limit;
			ctx.offset = 0;
			localStorage.setItem(`database-table-page-size:${table.uuid}`, String(limit));
			await ctx.reload();
		},
		reload: async () => {
			const requestId = ++reloadSequence;
			const filter = advancedFilterEnabled
				? advancedFilter
				: serializeApiFilter(
						{ kind: 'group', id: 'simple-filters', mode: 'and', children: simpleFilters },
						table.custom_fields
					);
			const params = {
				offset: ctx.offset,
				limit: ctx.limit
			};
			if (filter) params['$filters'] = JSON.stringify(filter);

			const request = await get(`/custom-tables/${table.uuid}/records`, {
				params
			});

			if (requestId !== reloadSequence) return;

			rows = [...request.records];
			ctx.total = request.total;
		}
	});

	onMount(() => {
		const storageKey = `custom_table_${table.uuid}`;
		const defaultWidths = Object.fromEntries(
			table.custom_fields.map((field) => [field.uuid, field.width ?? 100])
		);

		try {
			const savedWidths = JSON.parse(localStorage.getItem(storageKey) ?? 'null');
			if (savedWidths && typeof savedWidths === 'object' && !Array.isArray(savedWidths)) {
				for (const field of table.custom_fields) {
					const width = savedWidths[field.uuid];
					if (typeof width === 'number' && Number.isFinite(width) && width > 0) {
						defaultWidths[field.uuid] = width;
					}
				}
			}
		} catch {
			// Ignore invalid localStorage data and use the default column widths.
		}

		columnWidths = defaultWidths;
		columnWidthsLoaded = true;

		const savedLimit = Number(localStorage.getItem(`database-table-page-size:${table.uuid}`));
		if (pageSizeOptions.includes(savedLimit)) {
			ctx.limit = savedLimit;
		}
		ctx.reload();
	});

	$effect(() => {
		if (!columnWidthsLoaded) return;
		localStorage.setItem(`custom_table_${table.uuid}`, JSON.stringify(columnWidths));
	});
</script>

<DatabaseTableTopBar
	bind:ctx
	bind:addMode
	bind:edited
	bind:columnWidths
	bind:simpleFilters
	{advancedFilterEnabled}
></DatabaseTableTopBar>

<DatabaseTableContent bind:ctx bind:rows bind:edited bind:columnWidths></DatabaseTableContent>

<DatabaseTableBottomBar
	bind:ctx
	bind:addMode
	bind:edited
	bind:rows
	bind:simpleFilters
	bind:advancedFilter
	bind:advancedFilterEnabled
	tableName={table.plural_name}
></DatabaseTableBottomBar>

<RelationRecordPickerDialog
	bind:open={relationPickerOpen}
	tableUuid={relationPickerRequest?.tableUuid ?? ''}
	multiple={relationPickerRequest?.multiple ?? false}
	required={relationPickerRequest?.required ?? false}
	selectedRecordIds={relationPickerRequest?.selectedRecordIds ?? []}
	onSelect={selectRelationRecord}
/>
