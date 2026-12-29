<script lang="ts">
	import { onMount } from 'svelte';
	import { get, put } from '#lib/api.js';
	import Button from '#lib/components/ui/button/button.svelte';
	import { customTableFieldTypes } from '#lib/registry/custom-table-fields/custom-table-field-types-registry.ts';
	import { optionValue, optionLabel } from '#lib/registry/custom-table-fields/field-types/select/types.ts';
	import CustomTableRecordCard from '#lib/registry/custom-tables/components/custom-table-record-card.svelte';
	import CustomTableRecordDetailDialog from '#lib/registry/custom-tables/components/custom-table-record-detail-dialog.svelte';
	import ViewRowCountControl from '../../components/view-row-count-control.svelte';
	import UnsavedChangesBar from '../../components/unsaved-changes-bar.svelte';
	import TableSettingsDropdown from '../../components/table-settings-dropdown.svelte';
	import { customTableViews } from '../../custom-table-views-registry';
	import { Pencil, CreditCard, Eye, Filter, X, LoaderCircle, GripVertical } from '@lucide/svelte';
	import { getColor } from '#lib/registry/custom-table-fields/field-types/shared/index.ts';
	import * as Dialog from '#lib/components/ui/dialog/index.js';
	import AdvancedFilter from '#lib/registry/custom-tables/components/advanced-filter.svelte';
	import AdvancedFilterCondition from '#lib/registry/custom-tables/components/advanced-filter-condition.svelte';
	import { constants } from '#lib/registry/constants/constant-registry.ts';
	import {
		createFilterGroup,
		createFilterRule,
		parseApiFilter,
		serializeApiFilter
	} from '#lib/registry/custom-tables/components/advanced-filter-types.ts';

	let { table, props = {}, viewUuid } = $props();
	let columnStates = $state({});
	let advancedFilterOpen = $state(false);
	let advancedFilterEnabled = $state(Boolean(props.advanced_filter));
	let advancedFilter = $state(props.advanced_filter ?? null);
	let simpleFilters = $state([]);
	let draftAdvancedFilter = $state(createFilterGroup());
	let reloadSequence = 0;
	const allConstants = constants.selectAll();
	const bindableValues = $derived(($allConstants ?? []).map((constant) => ({
		field_type: constant.field_type,
		bind_type: 'constant',
		name: constant.name,
		uuid: constant.uuid
	})));
	let selectedFieldUuid = $state(props.select_field ?? null);
	let displayMode = $state(props.display_mode === 'card' ? 'card' : 'edit');
	let edited = $state({});
	let detailOpen = $state(false);
	let selectedRecordId = $state(null);
	let saving = $state(false);
	let draggingRecordId = $state(null);
	let dropColumnKey = $state(null);
	let movingRecord = $state(false);

	const selectFields = $derived(table.custom_fields.filter((field) => field.field_type === 'select'));
	const suggestedField = $derived(selectFields[0] ?? null);
	const selectedField = $derived(selectFields.find((field) => field.uuid === selectedFieldUuid) ?? null);

	let ctx = $state({
		limit: 50,
		pageSizeOptions: [10, 25, 50, 100],
		setLimit: async (limit) => {
			ctx.limit = limit;
			await reloadColumns();
		}
	});

	function getColumnKey(option) {
		return String(optionValue(option));
	}

	function getColumnFilter(option) {
		const clauses = [];
		if (advancedFilterEnabled && advancedFilter) clauses.push(advancedFilter);
		else if (simpleFilters.length) {
			const simpleFilter = serializeApiFilter(
				{ kind: 'group', id: 'simple-filters', mode: 'and', children: simpleFilters },
				table.custom_fields
			);
			if (simpleFilter) clauses.push(simpleFilter);
		}
		clauses.push({ [selectedField.normalized_name]: { eq: optionValue(option) } });
		return { $and: clauses };
	}

	async function loadColumn(option, reset = false) {
		const key = getColumnKey(option);
		const current = columnStates[key] ?? { records: [], total: 0, offset: 0, loading: false, initialized: false };
		if (!reset && (current.loading || (current.initialized && (current.records.length >= current.total || current.lastPageEmpty)))) return;
		const offset = reset ? 0 : current.offset;
		const requestId = (current.requestId ?? 0) + 1;
		columnStates = {
			...columnStates,
			[key]: { ...current, loading: true, requestId, ...(reset ? { records: [], total: 0, offset: 0, initialized: false } : {}) }
		};
		try {
			const response = await get(`/custom-tables/${table.uuid}/records`, {
				params: {
					offset,
					limit: ctx.limit,
					'$filters': JSON.stringify(getColumnFilter(option))
				}
			});
			const latest = columnStates[key];
			if (latest?.requestId !== requestId) return;
			columnStates = {
				...columnStates,
				[key]: {
					records: reset ? (response.records ?? []) : [...latest.records, ...(response.records ?? [])],
					total: response.total ?? 0,
					offset: offset + (response.records?.length ?? 0),
					loading: false,
					initialized: true,
					lastPageEmpty: (response.records?.length ?? 0) === 0,
					requestId
				}
			};
		} catch (error) {
			const latest = columnStates[key];
			if (latest?.requestId === requestId) columnStates = { ...columnStates, [key]: { ...latest, loading: false } };
			console.error('Impossible de charger la colonne Kanban.', error);
		}
	}

	async function reloadColumns() {
		await Promise.all((selectedField?.props?.options ?? []).map((option) => loadColumn(option, true)));
	}

	function handleBoardScroll(event) {
		const element = event.currentTarget;
		if (element.scrollHeight - element.scrollTop - element.clientHeight > 24) return;

		for (const option of selectedField?.props?.options ?? []) {
			const state = columnStates[getColumnKey(option)];
			if (state && !state.loading && !state.lastPageEmpty && state.records.length < state.total) {
				loadColumn(option);
			}
		}
	}

	function quickFilter(field) {
		advancedFilterEnabled = false;
		advancedFilter = null;
		simpleFilters = [...simpleFilters, createFilterRule(field)];
		reloadColumns();
	}

	function updateSimpleFilter(updatedFilter) {
		simpleFilters = simpleFilters.map((filter) =>
			filter.id === updatedFilter.id ? updatedFilter : filter
		);
		reloadColumns();
	}

	function removeSimpleFilter(filterId) {
		simpleFilters = simpleFilters.filter((filter) => filter.id !== filterId);
		reloadColumns();
	}

	function openAdvancedFilterDialog() {
		draftAdvancedFilter = advancedFilter
			? parseApiFilter(advancedFilter, table.custom_fields, $allConstants ?? [])
			: createFilterGroup();
		advancedFilterOpen = true;
	}

	async function applyAdvancedFilter() {
		advancedFilter = serializeApiFilter(draftAdvancedFilter, table.custom_fields, $allConstants ?? []);
		advancedFilterEnabled = Boolean(advancedFilter);
		updateViewProps({ advanced_filter: advancedFilter });
		advancedFilterOpen = false;
		await reloadColumns();
	}

	async function disableAdvancedFilter() {
		advancedFilter = null;
		advancedFilterEnabled = false;
		updateViewProps({ advanced_filter: null });
		await reloadColumns();
	}

	function updateViewProps(nextProps) {
		props = { ...props, ...nextProps };
		if (viewUuid && !viewUuid.startsWith('default:')) {
			customTableViews.update(viewUuid, { props });
			put(`/custom-tables/${table.uuid}/saved-views/${viewUuid}`, { config: props }).catch((error) => {
				console.error('Impossible d’enregistrer la configuration de la vue.', error);
			});
		}
	}


	function setDisplayMode(mode) {
		displayMode = mode;
		updateViewProps({ display_mode: mode });
	}

	function handleChange(row, field, value) {
		const actual = row.values?.[field.normalized_name];
		if (actual === value || (actual == null && value === '')) {
			if (edited[row.id]) {
				const next = { ...edited[row.id] };
				delete next[field.normalized_name];
				edited = { ...edited, [row.id]: next };
			}
			return;
		}
		edited = {
			...edited,
			[row.id]: { ...(edited[row.id] ?? {}), [field.normalized_name]: value }
		};
	}

	async function saveChanges() {
		if (saving) return;
		saving = true;
		try {
			await Promise.all(
				Object.entries(edited)
					.filter(([, values]) => Object.keys(values).length > 0)
					.map(([id, values]) => put(`/custom-tables/${table.uuid}/records/${id}`, values))
			);
			edited = {};
			await reloadColumns();
		} finally {
			saving = false;
		}
	}

	function startCardDrag(event, row, sourceColumnKey) {
		if (movingRecord) { event.preventDefault(); return; }
		draggingRecordId = row.id;
		event.dataTransfer.effectAllowed = 'move';
		event.dataTransfer.setData('text/plain', JSON.stringify({ recordId: row.id, sourceColumnKey }));
	}

	function allowCardDrop(event, targetColumnKey) {
		event.preventDefault();
		if (draggingRecordId !== null) { event.dataTransfer.dropEffect = 'move'; dropColumnKey = targetColumnKey; }
	}

	async function dropCard(event, option, targetColumnKey) {
		event.preventDefault();
		dropColumnKey = null;
		let payload;
		try { payload = JSON.parse(event.dataTransfer.getData('text/plain')); }
		catch { draggingRecordId = null; return; }
		const { recordId, sourceColumnKey } = payload ?? {};
		if (recordId == null || sourceColumnKey === targetColumnKey || movingRecord) { draggingRecordId = null; return; }
		const sourceOption = selectedField.props.options.find((item) => getColumnKey(item) === sourceColumnKey);
		if (!sourceOption) { draggingRecordId = null; return; }
		movingRecord = true;
		try {
			await put('/custom-tables/' + table.uuid + '/records/' + recordId, { ...(edited[recordId] ?? {}), [selectedField.normalized_name]: optionValue(option) });
			const nextEdited = { ...edited };
			delete nextEdited[recordId];
			edited = nextEdited;
			await Promise.all([loadColumn(sourceOption, true), loadColumn(option, true)]);
		} catch (error) { console.error('Impossible de déplacer cet enregistrement.', error); }
		finally { movingRecord = false; draggingRecordId = null; dropColumnKey = null; }
	}

	function endCardDrag() { draggingRecordId = null; dropColumnKey = null; }
	function openRecord(recordId) {
		selectedRecordId = recordId;
		detailOpen = true;
	}

	onMount(() => { if (selectedField) reloadColumns(); });
</script>

{#if !selectedField}
	<div class="flex min-h-64 flex-col items-center justify-center gap-2 px-6 text-center">
		<h3 class="text-sm font-medium">Vue Kanban non configurée</h3>
		<p class="text-sm text-muted-foreground">Modifiez la vue pour choisir un champ de type Sélection.</p>
	</div>
{:else}
	<div class="flex min-h-0 flex-1 flex-col overflow-hidden">
		<div class="border-b border min-h-0 flex-1 overflow-auto p-3 pt-0" onscroll={handleBoardScroll}>
			<div class="flex min-h-full w-max min-w-full items-stretch gap-3">
                {#each (selectedField.props?.options ?? []) as option, index}
                    {@const columnKey = getColumnKey(option)}
                    {@const columnState = columnStates[columnKey] ?? { records: [], total: 0, loading: false, initialized: false }}
                    {@const columnRows = columnState.records}
					<section class={`flex min-h-full w-72 shrink-0 flex-col self-stretch rounded-lg border bg-muted/30 mt-3 overflow-clip transition-colors ${dropColumnKey === columnKey ? "border-primary bg-primary/5" : ""}`} ondragover={(event) => allowCardDrop(event, columnKey)} ondragleave={() => (dropColumnKey = null)} ondrop={(event) => dropCard(event, option, columnKey)}>
						<header class="sticky top-0 z-10 flex items-center justify-between border-b bg-background px-3 py-2">
							<h3 class="min-w-0 truncate text-sm font-medium">
								<span class={`inline-flex max-w-full items-center rounded-md px-2 py-0.5 text-xs font-medium ${getColor(String(optionValue(option)))}`}>{optionLabel(option)}</span>
							</h3>
							{#if columnState.loading}
								<LoaderCircle class="size-3.5 shrink-0 animate-spin text-muted-foreground" />
							{:else}
								<span class="text-xs text-muted-foreground">{columnState.total}</span>
							{/if}
						</header>
						<div class="flex min-h-24 flex-1 flex-col gap-2 p-2">
							{#each columnRows as row (String(row.id))}
								<article class={`min-w-0 rounded-md border bg-background p-2 shadow-sm transition-opacity ${String(draggingRecordId) === String(row.id) ? "opacity-40" : ""}`}>
									{#if displayMode === 'card'}
										<div class="flex items-start gap-1">
										<button type="button" draggable="true" class="flex size-6 shrink-0 cursor-grab items-center justify-center rounded text-muted-foreground hover:bg-muted hover:text-foreground active:cursor-grabbing" aria-label="Déplacer la carte" title="Déplacer la carte" ondragstart={(event) => startCardDrag(event, row, columnKey)} ondragend={endCardDrag}>
											<GripVertical class="size-3.5" />
										</button>
										<div class="min-w-0 flex-1">
											<CustomTableRecordCard tableUuid={table.uuid} record={row} />
										</div>
										<Button size="icon-xs" variant="ghost" aria-label="Voir l'enregistrement" onclick={() => openRecord(row.id)}>
											<Eye class="size-3.5" />
										</Button>
									</div>
									{:else}
									<div class="mb-2 flex items-center gap-1">
										<button type="button" draggable="true" class="flex size-6 shrink-0 cursor-grab items-center justify-center rounded text-muted-foreground hover:bg-muted hover:text-foreground active:cursor-grabbing" aria-label="Déplacer la carte" title="Déplacer la carte" ondragstart={(event) => startCardDrag(event, row, columnKey)} ondragend={endCardDrag}>
											<GripVertical class="size-3.5" />
										</button>
										<span class="flex-1 text-xs text-muted-foreground">#{row.id}</span>
										<Button size="icon-xs" variant="ghost" aria-label="Voir l'enregistrement" onclick={() => openRecord(row.id)}>
											<Eye class="size-3.5" />
										</Button>
									</div>
									<div class="flex flex-col gap-2">
										{#each table.custom_fields.filter((field) => field.field_type !== 'id' && field.uuid !== selectedField.uuid) as field (field.uuid)}
											{@const fieldType = customTableFieldTypes.get(field.field_type)}
											{#if fieldType?.InputComponent}
												{@const InputComponent = fieldType.InputComponent}
												<div class="min-w-0">
													<div class="mb-0.5 text-[10px] text-muted-foreground">{field.name}</div>
													<InputComponent
														config={field.props ?? {}}
														value={Object.hasOwn(edited[row.id] ?? {}, field.normalized_name) ? edited[row.id][field.normalized_name] : (row.values?.[field.normalized_name] ?? null)}
														table_uuid={field.table_uuid}
														required={field.is_required}
														onChange={(value) => handleChange(row, field, value)}
													/>
												</div>
											{/if}
										{/each}
									</div>
								{/if}
								</article>
							{/each}
							{#if columnState.loading}
								<div class="py-2 text-center text-xs text-muted-foreground">Chargement…</div>
							{:else if columnRows.length < columnState.total}
								<div class="py-2 text-center text-xs text-muted-foreground">Faites défiler pour charger la suite</div>
							{/if}
						</div>
					</section>
				{/each}
			</div>
		</div>
		<UnsavedChangesBar
			hasChanges={Object.values(edited).some((values) => Object.keys(values).length > 0)}
			{saving}
			onCancel={() => (edited = {})}
			onSave={saveChanges}
		/>
		{#if !advancedFilterEnabled && simpleFilters.length > 0}
			<div class="overflow-x-auto border-t bg-background p-1">
				<div class="flex w-max min-w-full items-center gap-2">
					{#each simpleFilters as filter, index (filter.id)}
						{@const field = table.custom_fields.find((candidate) => candidate.uuid === filter.fieldUuid)}
						{#if field}
							{#if index > 0}<span class="text-xs font-medium text-muted-foreground">ET</span>{/if}
							<AdvancedFilterCondition rule={filter} fields={[field]} showField={false} onChange={updateSimpleFilter} onRemove={() => removeSimpleFilter(filter.id)} />
						{/if}
					{/each}
				</div>
			</div>
		{/if}
		<div class="grid grid-cols-3 items-center bg-background p-1">
			<div class="flex min-w-0 items-center gap-2">
				<TableSettingsDropdown {table} onQuickFilter={quickFilter} onReload={reloadColumns} />
				<h5 class="truncate text-sm font-medium">{table.plural_name}</h5>
				<span class="hidden text-xs text-muted-foreground sm:inline">{(selectedField.props?.options ?? []).reduce((sum, option) => sum + (columnStates[getColumnKey(option)]?.records.length ?? 0), 0)} enregistrements chargés</span>
			</div>
			<div class="flex items-center justify-center gap-2">
				<Button size="xs" variant={advancedFilterEnabled ? 'secondary' : 'outline'} onclick={openAdvancedFilterDialog}>
					<Filter class="size-3" />Filtres avancés
				</Button>
				{#if advancedFilterEnabled}
					<Button size="icon-xs" variant="outline" aria-label="Désactiver les filtres avancés" onclick={disableAdvancedFilter}>
						<X class="size-3" />
					</Button>
				{/if}
				<ViewRowCountControl {ctx} />
			</div>
			<div class="flex items-center justify-end">
				<div class="flex items-center rounded-md border p-0.5">
					<Button size="icon-xs" variant={displayMode === 'card' ? 'secondary' : 'ghost'} aria-label="Mode cartes" onclick={() => setDisplayMode('card')}>
						<CreditCard class="size-3.5" />
					</Button>
					<Button size="icon-xs" variant={displayMode === 'edit' ? 'secondary' : 'ghost'} aria-label="Mode édition" onclick={() => setDisplayMode('edit')}>
						<Pencil class="size-3.5" />
					</Button>
				</div>
			</div>
		</div>

	</div>
{/if}

<Dialog.Root bind:open={advancedFilterOpen}>
	<Dialog.Content class="max-h-[85vh] overflow-y-auto sm:max-w-4xl">
		<Dialog.Header>
			<Dialog.Title>Filtres avancés</Dialog.Title>
			<Dialog.Description>Les conditions seront combinées avec la valeur de chaque colonne Kanban.</Dialog.Description>
		</Dialog.Header>
		<AdvancedFilter
			tableUuid={table.uuid}
			filter={draftAdvancedFilter}
			{bindableValues}
			onChange={(filter) => (draftAdvancedFilter = filter)}
		/>
		<Dialog.Footer>
			<Button variant="outline" onclick={() => (advancedFilterOpen = false)}>Annuler</Button>
			<Button onclick={applyAdvancedFilter}>Appliquer</Button>
		</Dialog.Footer>
	</Dialog.Content>
</Dialog.Root>

<CustomTableRecordDetailDialog bind:open={detailOpen} table={table} recordId={selectedRecordId} />

