<script lang="ts">
	import { onMount } from 'svelte';
	import { get, put } from '#lib/api.js';
	import Button from '#lib/components/ui/button/button.svelte';
	import { customTableFieldTypes } from '#lib/registry/custom-table-fields/custom-table-field-types-registry.ts';
	import CustomTableRecordCard from '#lib/registry/custom-tables/components/custom-table-record-card.svelte';
	import CustomTableRecordDetailDialog from '#lib/registry/custom-tables/components/custom-table-record-detail-dialog.svelte';
	import UnsavedChangesBar from '../../components/unsaved-changes-bar.svelte';
	import TableSettingsDropdown from '../../components/table-settings-dropdown.svelte';
	import { customTableViews } from '../../custom-table-views-registry';
	import {
		CalendarDays,
		ChevronLeft,
		ChevronRight,
		Eye,
		Filter,
		X,
		Pencil,
		CreditCard,
		LoaderCircle
	} from '@lucide/svelte';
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
	const dateFields = $derived(
		table.custom_fields.filter(
			(field) => field.field_type === 'date' || field.field_type === 'date_time'
		)
	);
	let selectedFieldUuid = $state(props.date_field ?? null);
	let displayMode = $state(props.display_mode === 'card' ? 'card' : 'edit');
	let calendarMode = $state(props.calendar_mode === 'week' ? 'week' : 'month');
	let anchorDate = $state(new Date());
	let records = $state([]);
	let loading = $state(false);
	let edited = $state({});
	let expandedRecords = $state({});
	let saving = $state(false);
	let detailOpen = $state(false);
	let selectedRecordId = $state(null);
	let advancedFilterOpen = $state(false);
	let advancedFilterEnabled = $state(Boolean(props.advanced_filter));
	let advancedFilter = $state(props.advanced_filter ?? null);
	let simpleFilters = $state([]);
	let draftAdvancedFilter = $state(createFilterGroup());
	const allConstants = constants.selectAll();
	const bindableValues = $derived(
		($allConstants ?? []).map((constant) => ({
			field_type: constant.field_type,
			bind_type: 'constant',
			name: constant.name,
			uuid: constant.uuid
		}))
	);
	const selectedField = $derived(
		dateFields.find((field) => field.uuid === selectedFieldUuid) ?? null
	);

	function startOfDay(date) {
		return new Date(date.getFullYear(), date.getMonth(), date.getDate());
	}
	function addDays(date, amount) {
		const next = new Date(date);
		next.setDate(next.getDate() + amount);
		return next;
	}
	function dateKey(date) {
		return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
	}
	function parseRecordDate(value) {
		if (!value) return null;
		const parsed = new Date(value.length === 10 ? `${value}T00:00:00` : value);
		return Number.isNaN(parsed.getTime()) ? null : parsed;
	}
	function recordDateKey(record) {
		const date = parseRecordDate(record.values?.[selectedField.normalized_name]);
		return date ? dateKey(date) : null;
	}
	function getVisibleDates() {
		if (calendarMode === 'week') {
			const first = startOfDay(anchorDate);
			first.setDate(first.getDate() - ((first.getDay() + 6) % 7));
			return Array.from({ length: 7 }, (_, index) => addDays(first, index));
		}
		const firstOfMonth = new Date(anchorDate.getFullYear(), anchorDate.getMonth(), 1);
		const first = addDays(firstOfMonth, -((firstOfMonth.getDay() + 6) % 7));
		return Array.from({ length: 42 }, (_, index) => addDays(first, index));
	}
	const visibleDates = $derived(getVisibleDates());
	const visibleRecords = $derived.by(() => {
		const grouped = {};
		for (const record of records) {
			const key = recordDateKey(record);
			if (key) (grouped[key] ??= []).push(record);
		}
		return grouped;
	});
	const periodLabel = $derived(
		calendarMode === 'week'
			? (() => {
					const first = visibleDates[0],
						last = visibleDates[6];
					return first.getMonth() === last.getMonth()
						? `${first.getDate()} – ${last.getDate()} ${last.toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' })}`
						: `${first.toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' })} – ${last.toLocaleDateString('fr-FR', { day: 'numeric', month: 'short', year: 'numeric' })}`;
				})()
			: anchorDate.toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' })
	);

	function rangeValue(date, end = false) {
		if (selectedField.field_type === 'date') return dateKey(date);
		const boundary = new Date(
			date.getFullYear(),
			date.getMonth(),
			date.getDate(),
			end ? 23 : 0,
			end ? 59 : 0,
			end ? 59 : 0,
			end ? 999 : 0
		);
		return boundary.toISOString();
	}
	async function loadRecords() {
		if (!selectedField) return;
		loading = true;
		try {
			const first = visibleDates[0],
				last = visibleDates[visibleDates.length - 1];
			const clauses = [
				{ [selectedField.normalized_name]: { gte: rangeValue(first), lte: rangeValue(last, true) } }
			];
			if (advancedFilterEnabled && advancedFilter) clauses.push(advancedFilter);
			else if (simpleFilters.length) {
				const simpleFilter = serializeApiFilter(
					{ kind: 'group', id: 'simple-filters', mode: 'and', children: simpleFilters },
					table.custom_fields
				);
				if (simpleFilter) clauses.push(simpleFilter);
			}
			const all = [];
			let offset = 0;
			while (true) {
				const response = await get(`/custom-tables/${table.uuid}/records`, {
					params: { offset, limit: 100, $filters: JSON.stringify({ $and: clauses }) }
				});
				const page = response.records ?? [];
				all.push(...page);
				offset += page.length;
				if (page.length < 100 || all.length >= (response.total ?? 0)) break;
			}
			records = all;
		} catch (error) {
			console.error('Impossible de charger les enregistrements du calendrier.', error);
		} finally {
			loading = false;
		}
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
	function setCalendarMode(mode) {
		calendarMode = mode;
		updateViewProps({ calendar_mode: mode });
		loadRecords();
	}
	function navigatePeriod(direction) {
		anchorDate =
			calendarMode === 'week'
				? addDays(anchorDate, direction * 7)
				: new Date(anchorDate.getFullYear(), anchorDate.getMonth() + direction, 1);
		loadRecords();
	}
	function handleChange(record, field, value) {
		const actual = record.values?.[field.normalized_name];
		if (actual === value || (actual == null && value === '')) {
			if (edited[record.id]) {
				const next = { ...edited[record.id] };
				delete next[field.normalized_name];
				edited = { ...edited, [record.id]: next };
			}
			return;
		}
		edited = {
			...edited,
			[record.id]: { ...(edited[record.id] ?? {}), [field.normalized_name]: value }
		};
	}
	async function saveChanges() {
		if (saving) return;
		saving = true;
		try {
			await Promise.all(
				Object.entries(edited)
					.filter(([, values]) => Object.keys(values).length)
					.map(([id, values]) => put(`/custom-tables/${table.uuid}/records/${id}`, values))
			);
			edited = {};
			await loadRecords();
		} finally {
			saving = false;
		}
	}
	function quickFilter(field) {
		advancedFilterEnabled = false;
		advancedFilter = null;
		simpleFilters = [...simpleFilters, createFilterRule(field)];
		loadRecords();
	}

	function updateSimpleFilter(updatedFilter) {
		simpleFilters = simpleFilters.map((filter) =>
			filter.id === updatedFilter.id ? updatedFilter : filter
		);
		loadRecords();
	}

	function removeSimpleFilter(filterId) {
		simpleFilters = simpleFilters.filter((filter) => filter.id !== filterId);
		loadRecords();
	}

	function openAdvancedFilterDialog() {
		draftAdvancedFilter = advancedFilter
			? parseApiFilter(advancedFilter, table.custom_fields, $allConstants ?? [])
			: createFilterGroup();
		advancedFilterOpen = true;
	}
	async function applyAdvancedFilter() {
		advancedFilter = serializeApiFilter(
			draftAdvancedFilter,
			table.custom_fields,
			$allConstants ?? []
		);
		advancedFilterEnabled = Boolean(advancedFilter);
		updateViewProps({ advanced_filter: advancedFilter });
		advancedFilterOpen = false;
		await loadRecords();
	}
	async function disableAdvancedFilter() {
		advancedFilter = null;
		advancedFilterEnabled = false;
		updateViewProps({ advanced_filter: null });
		await loadRecords();
	}
	function openRecord(recordId) {
		selectedRecordId = recordId;
		detailOpen = true;
	}
	function formatEventTime(record) {
		if (selectedField?.field_type !== 'date_time') return '';
		const date = parseRecordDate(record.values?.[selectedField.normalized_name]);
		return date ? date.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' }) : '';
	}
	onMount(() => { if (selectedField) loadRecords(); });
</script>

{#if !selectedField}
	<div class="flex min-h-64 flex-col items-center justify-center gap-2 px-6 text-center">
		<CalendarDays class="size-8 text-muted-foreground" />
		<h3 class="text-sm font-medium">Vue calendrier non configurée</h3>
		<p class="text-sm text-muted-foreground">Modifiez la vue pour choisir un champ Date ou Date et heure.</p>
	</div>
{:else}
	<div class="flex min-h-0 flex-1 flex-col overflow-hidden">
		<div class="flex flex-wrap items-center justify-between gap-2 border-b px-3 py-2">
			<div class="flex min-w-0 items-center gap-2">
				<Button
					size="icon-sm"
					variant="outline"
					aria-label="Période précédente"
					onclick={() => navigatePeriod(-1)}><ChevronLeft class="size-4" /></Button
				>
				<Button
					size="icon-sm"
					variant="outline"
					aria-label="Période suivante"
					onclick={() => navigatePeriod(1)}><ChevronRight class="size-4" /></Button
				>
				<Button
					size="sm"
					variant="outline"
					onclick={() => {
						anchorDate = new Date();
						loadRecords();
					}}>Aujourd’hui</Button
				>
				<h3 class="ml-1 truncate text-sm font-semibold capitalize">{periodLabel}</h3>
			</div>
			<div class="flex items-center gap-2">
				<div class="flex items-center rounded-md border p-0.5">
					<Button
						size="sm"
						variant={calendarMode === 'week' ? 'secondary' : 'ghost'}
						onclick={() => setCalendarMode('week')}>Semaine</Button
					>
					<Button
						size="sm"
						variant={calendarMode === 'month' ? 'secondary' : 'ghost'}
						onclick={() => setCalendarMode('month')}>Mois</Button
					>
				</div>
			</div>
		</div>
		<div class="min-h-0 flex-1 overflow-auto border-b">
			<div
				class={`grid grid-cols-7 overflow-visible rounded-lg ${calendarMode === 'week' ? 'min-h-full grid-rows-[auto_repeat(1,minmax(0,1fr))]' : ''}`}
			>
				{#each ['Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi', 'Samedi', 'Dimanche'] as weekday, index}
					<div
						class="sticky top-0 z-20 border-b bg-muted px-2 py-2 text-center text-xs font-medium text-muted-foreground"
					>
						{#if calendarMode === 'week'}
							{weekday}
                            <span class="{dateKey(visibleDates[index]) === dateKey(new Date()) ? "text-primary" : ""}">
                                {visibleDates[index].getDate()}
                            </span>
						{:else}
							{['Lun.', 'Mar.', 'Mer.', 'Jeu.', 'Ven.', 'Sam.', 'Dim.'][index]}
						{/if}
					</div>
				{/each}
				{#each visibleDates as date (dateKey(date))}
					{@const key = dateKey(date)}
					{@const dayRecords = visibleRecords[key] ?? []}
					<div
						class={`min-h-32 min-w-0 border-r border-b p-1.5 ${calendarMode === 'week' ? 'min-h-0' : ''} ${calendarMode === 'month' && date.getMonth() !== anchorDate.getMonth() ? 'bg-muted/20' : ''}`}
					>
						<div class="sticky top-[33px] z-10 mb-1 flex items-center justify-between px-1 py-1 bg-background">
							<span
								class={`text-xs ${key === dateKey(new Date()) ? 'flex size-6 items-center justify-center rounded-full bg-primary font-semibold text-primary-foreground' : 'text-muted-foreground'}`}
								>{date.getDate()}</span
							>
							{#if dayRecords.length}
								<span
									class="rounded px-1 text-[9px] font-normal leading-4 text-muted-foreground/70"
									title={`${dayRecords.length} entrée(s)`}
									aria-label={`${dayRecords.length} entrée(s)`}
								>
									{dayRecords.length}
								</span>
							{/if}
						</div>
						<div class="flex min-w-0 flex-col gap-1">
							{#each dayRecords as record (String(record.id))}
								{@const eventColors = [
									'bg-blue-100 text-blue-950 dark:bg-blue-950 dark:text-blue-100',
									'bg-emerald-100 text-emerald-950 dark:bg-emerald-950 dark:text-emerald-100',
									'bg-violet-100 text-violet-950 dark:bg-violet-950 dark:text-violet-100',
									'bg-amber-100 text-amber-950 dark:bg-amber-950 dark:text-amber-100',
									'bg-rose-100 text-rose-950 dark:bg-rose-950 dark:text-rose-100'
								]}
								{@const eventIndex = records.findIndex((item) => item.id === record.id)}
								<div class={`group min-w-0 rounded-md p-1.5 ${eventColors[eventIndex % eventColors.length]}`}>
									{#if displayMode === 'card'}
										<div class="flex min-w-0 items-start gap-1">
											<div class="min-w-0 flex-1">
												{#if formatEventTime(record)}<div
														class="mb-0.5 text-[10px] font-medium text-muted-foreground"
													>
														{formatEventTime(record)}
													</div>{/if}
												<CustomTableRecordCard tableUuid={table.uuid} {record} />
											</div>
											<Button
												size="icon-xs"
												variant="ghost"
												aria-label="Voir l'enregistrement"
												onclick={() => openRecord(record.id)}><Eye class="size-3" /></Button
											>
										</div>
									{:else}
										<div class="sticky top-[57px] flex min-w-0 items-center gap-1 bg-inherit p-1 z-3">
											<div class="min-w-0 flex-1 overflow-hidden">
												{#if formatEventTime(record)}
													<div class="mb-0.5 truncate text-[10px] text-muted-foreground">
														{formatEventTime(record)}
													</div>
												{/if}
												<div class="min-w-0 max-w-full overflow-hidden">
													<CustomTableRecordCard tableUuid={table.uuid} {record} />
												</div>
											</div>
											<Button
												size="icon-xs"
												variant="ghost"
												aria-label="Voir l'enregistrement"
												onclick={() => openRecord(record.id)}><Eye class="size-3" /></Button
											>
											<Button
												size="icon-xs"
												variant="ghost"
												aria-label={expandedRecords[record.id]
													? 'Réduire les champs'
													: 'Afficher les champs'}
												onclick={() =>
													(expandedRecords = {
														...expandedRecords,
														[record.id]: !expandedRecords[record.id]
													})}
											>
												<ChevronRight
													class={`size-3 transition-transform ${expandedRecords[record.id] ? 'rotate-90' : ''}`}
												/>
											</Button>
										</div>
										{#if expandedRecords[record.id]}
											<div class="mt-2 flex flex-col gap-1.5 rounded-md bg-background p-2">
												{#each table.custom_fields.filter((field) => field.field_type !== 'id') as field (field.uuid)}
													{@const fieldType = customTableFieldTypes.get(field.field_type)}
													{#if fieldType?.InputComponent}
														{@const InputComponent = fieldType.InputComponent}
														<div class="min-w-0">
															<div class="mb-0.5 text-[10px] text-muted-foreground">
																{field.name}
															</div>
															<InputComponent
																config={field.props ?? {}}
																value={Object.hasOwn(edited[record.id] ?? {}, field.normalized_name)
																	? edited[record.id][field.normalized_name]
																	: (record.values?.[field.normalized_name] ?? null)}
																table_uuid={field.table_uuid}
																required={field.is_required}
																onChange={(value) => handleChange(record, field, value)}
															/>
														</div>
													{/if}
												{/each}
											</div>
										{/if}
									{/if}
								</div>
							{/each}
						</div>
					</div>
				{/each}
			</div>
			{#if loading}<div class="flex justify-center py-3 text-xs text-muted-foreground">
					<LoaderCircle class="mr-2 size-3.5 animate-spin" />Chargement du calendrier…
				</div>{/if}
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
							{#if index > 0}
								<span class="text-xs font-medium text-muted-foreground">ET</span>
							{/if}
							<AdvancedFilterCondition
							 rule={filter}
							 fields={[field]}
							 showField={false}
							 onChange={updateSimpleFilter}
							 onRemove={() => removeSimpleFilter(filter.id)}
						/>
						{/if}
					{/each}
				</div>
			</div>
		{/if}
		<div class="grid grid-cols-3 items-center bg-background p-1">
			<div class="flex min-w-0 items-center gap-2">
				<TableSettingsDropdown {table} onQuickFilter={quickFilter} onReload={loadRecords} />
				<h5 class="truncate text-sm font-medium">{table.plural_name}</h5>
				<span class="hidden text-xs text-muted-foreground sm:inline"
					>{records.length} enregistrements</span
				>
			</div>
			<div class="flex items-center justify-center gap-2">
				<Button
					size="xs"
					variant={advancedFilterEnabled ? 'secondary' : 'outline'}
					onclick={openAdvancedFilterDialog}><Filter class="size-3" />Filtres avancés</Button
				>
				{#if advancedFilterEnabled}<Button
						size="icon-xs"
						variant="outline"
						aria-label="Désactiver les filtres avancés"
						onclick={disableAdvancedFilter}><X class="size-3" /></Button
					>{/if}
			</div>
			<div class="flex items-center justify-end">
				<div class="flex items-center rounded-md border p-0.5">
					<Button
						size="icon-xs"
						variant={displayMode === 'card' ? 'secondary' : 'ghost'}
						aria-label="Mode cartes"
						onclick={() => setDisplayMode('card')}><CreditCard class="size-3.5" /></Button
					>
					<Button
						size="icon-xs"
						variant={displayMode === 'edit' ? 'secondary' : 'ghost'}
						aria-label="Mode édition"
						onclick={() => setDisplayMode('edit')}><Pencil class="size-3.5" /></Button
					>
				</div>
			</div>
		</div>
	</div>
{/if}

<Dialog.Root bind:open={advancedFilterOpen}>
	<Dialog.Content class="max-h-[85vh] overflow-y-auto sm:max-w-4xl">
		<Dialog.Header
			><Dialog.Title>Filtres avancés</Dialog.Title><Dialog.Description
				>Les conditions sont appliquées aux enregistrements de la période affichée.</Dialog.Description
			></Dialog.Header
		>
		<AdvancedFilter
			tableUuid={table.uuid}
			filter={draftAdvancedFilter}
			{bindableValues}
			onChange={(filter) => (draftAdvancedFilter = filter)}
		/>
		<Dialog.Footer
			><Button variant="outline" onclick={() => (advancedFilterOpen = false)}>Annuler</Button
			><Button onclick={applyAdvancedFilter}>Appliquer</Button></Dialog.Footer
		>
	</Dialog.Content>
</Dialog.Root>
<CustomTableRecordDetailDialog bind:open={detailOpen} {table} recordId={selectedRecordId} />
