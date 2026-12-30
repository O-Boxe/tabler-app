<script lang="ts">
	import { onMount, onDestroy, tick } from 'svelte';
	import { get, put } from '#lib/api.js';
	import Button from '#lib/components/ui/button/button.svelte';
	import { Calendar } from '#lib/components/ui/calendar/index.js';
	import * as Popover from '#lib/components/ui/popover/index.js';
	import { CalendarDate, getLocalTimeZone } from '@internationalized/date';
	import * as Select from '#lib/components/ui/select/index.js';
	import { customTableFieldTypes } from '#lib/registry/custom-table-fields/custom-table-field-types-registry.ts';
	import CustomTableRecordCard from '#lib/registry/custom-tables/components/custom-table-record-card.svelte';
	import CustomTableRecordDetailDialog from '#lib/registry/custom-tables/components/custom-table-record-detail-dialog.svelte';
	import UnsavedChangesBar from '../../components/unsaved-changes-bar.svelte';
	import TableSettingsDropdown from '../../components/table-settings-dropdown.svelte';
	import { customTableViews } from '../../custom-table-views-registry';
	import {
		ChevronLeft,
		ChevronRight,
		Eye,
		Filter,
		X,
		LoaderCircle,
		CalendarClock,
		CalendarDays,
		ArrowDownUp,
		ArrowLeftRight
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
	const dateTimeFields = $derived(
		table.custom_fields.filter((field) => field.field_type === 'date_time')
	);
	let startFieldUuid = $state(props.start_field ?? null);
	let endFieldUuid = $state(props.end_field ?? null);
	let draftStartFieldUuid = $state(null);
	let draftEndFieldUuid = $state(null);
	let anchorDate = $state(new Date());
	let calendarValue = $state(
		new CalendarDate(anchorDate.getFullYear(), anchorDate.getMonth() + 1, anchorDate.getDate())
	);
	let datePickerOpen = $state(false);
	let orientation = $state(props.orientation === 'vertical' ? 'vertical' : 'horizontal');
	let records = $state([]);
	let scrollContainer = $state(null);
	let eventElements = {};
	let topIndicators = $state([]);
	let bottomIndicators = $state([]);
	let leftIndicators = $state([]);
	let rightIndicators = $state([]);
	let resizeObserver;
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
	const startField = $derived(
		dateTimeFields.find((field) => field.uuid === startFieldUuid) ?? null
	);
	const endField = $derived(dateTimeFields.find((field) => field.uuid === endFieldUuid) ?? null);
	const hours = Array.from({ length: 24 }, (_, hour) => hour);
	const dayLabel = $derived(
		anchorDate.toLocaleDateString('fr-FR', {
			weekday: 'long',
			day: 'numeric',
			month: 'long',
			year: 'numeric'
		})
	);
	const hasConfiguration = $derived(Boolean(startField && endField));

	function dayStart(date = anchorDate) {
		return new Date(date.getFullYear(), date.getMonth(), date.getDate());
	}
	function dayEnd(date = anchorDate) {
		return new Date(date.getFullYear(), date.getMonth(), date.getDate(), 23, 59, 59, 999);
	}
	function parseDate(value) {
		if (!value) return null;
		const parsed = new Date(value.length === 10 ? `${value}T00:00:00` : value);
		return Number.isNaN(parsed.getTime()) ? null : parsed;
	}
	function minuteOfDay(date) {
		return date.getHours() * 60 + date.getMinutes() + date.getSeconds() / 60;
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
	function configure() {
		if (!draftStartFieldUuid || !draftEndFieldUuid || draftStartFieldUuid === draftEndFieldUuid)
			return;
		startFieldUuid = draftStartFieldUuid;
		endFieldUuid = draftEndFieldUuid;
		updateViewProps({ start_field: startFieldUuid, end_field: endFieldUuid });
		loadRecords();
	}
	async function loadRecords() {
		if (!startField || !endField) return;
		loading = true;
		try {
			const clauses = [
				{ [startField.normalized_name]: { lte: dayEnd().toISOString() } },
				{ [endField.normalized_name]: { gte: dayStart().toISOString() } }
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
			await refreshStickyIndicators();
		} catch (error) {
			console.error('Impossible de charger le planning.', error);
		} finally {
			loading = false;
		}
	}
	const scheduleItems = $derived.by(() => {
		if (!startField || !endField) return [];
		const items = records
			.flatMap((record, index) => {
				const start = parseDate(record.values?.[startField.normalized_name]);
				const end = parseDate(record.values?.[endField.normalized_name]);
				if (!start || !end || end <= start) return [];
				const dayStartMs = dayStart().getTime();
				const dayEndMs = dayEnd().getTime();
				if (end.getTime() < dayStartMs || start.getTime() > dayEndMs) return [];
				const clippedStart = new Date(Math.max(start.getTime(), dayStartMs));
				const clippedEnd = new Date(Math.min(end.getTime(), dayEndMs));
				const top = minuteOfDay(clippedStart);
				const bottom = minuteOfDay(clippedEnd);
				const startHour = Math.floor(top / 60);
				const endHour = Math.min(24, Math.max(startHour + 1, Math.ceil(bottom / 60)));
				// Lane allocation follows the visible hourly grid, not exact minutes.
				const laneStart = startHour * 60;
				const laneEnd = endHour * 60;
				return [
					{
						record,
						index,
						top,
						duration: laneEnd - laneStart,
						laneStart,
						laneEnd,
						startHour,
						endHour,
						start,
						end,
						clippedStart,
						clippedEnd
					}
				];
			})
			.sort((a, b) => a.top - b.top || a.duration - b.duration);
		const laneEnds = [];
		for (const item of items) {
			let lane = laneEnds.findIndex((end) => end <= item.laneStart);
			if (lane < 0) lane = laneEnds.length;
			laneEnds[lane] = item.laneEnd;
			item.lane = lane;
		}
		const laneCount = Math.max(1, laneEnds.length);
		return items.map((item) => ({ ...item, laneCount }));
	});

	function registerEventElement(node, recordId) {
		eventElements[recordId] = node;
		return {
			destroy() {
				if (eventElements[recordId] === node) delete eventElements[recordId];
			}
		};
	}
	function updateStickyIndicators() {
		if (!scrollContainer) return;
		const bounds = scrollContainer.getBoundingClientRect();
		const next = { top: [], bottom: [], left: [], right: [] };
		for (const item of scheduleItems) {
			const node = eventElements[item.record.id];
			if (!node) continue;
			const rect = node.getBoundingClientRect();
			if (orientation === 'vertical') {
				const indicator = item;
				if (rect.bottom <= bounds.top) next.top.push(indicator);
				if (rect.top >= bounds.bottom) next.bottom.push(indicator);
			} else {
				const indicator = item;
				if (rect.right <= bounds.left) next.left.push(indicator);
				if (rect.left >= bounds.right) next.right.push(indicator);
			}
		}
		topIndicators = next.top;
		bottomIndicators = next.bottom;
		leftIndicators = next.left;
		rightIndicators = next.right;
	}
	async function refreshStickyIndicators() {
		await tick();
		updateStickyIndicators();
	}
	function scrollToEvent(recordId) {
		const node = eventElements[recordId];
		if (!node || !scrollContainer) return;
		node.scrollIntoView({ behavior: 'smooth', block: 'start', inline: 'start' });
	}

	function handleEventCardClick(event, recordId) {
		if (
			event.target instanceof Element &&
			event.target.closest(
				'button, a, input, textarea, select, [contenteditable="true"], [role="button"]'
			)
		) return;
		scrollToEvent(recordId);
	}

	function timeLabel(date) {
		return date.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });
	}
	function setAnchorDate(date) {
		anchorDate = date;
		calendarValue = new CalendarDate(date.getFullYear(), date.getMonth() + 1, date.getDate());
		loadRecords();
	}
	function navigateDay(amount) {
		setAnchorDate(
			new Date(anchorDate.getFullYear(), anchorDate.getMonth(), anchorDate.getDate() + amount)
		);
	}
	function setOrientation(mode) {
		orientation = mode;
		updateViewProps({ orientation: mode });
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
	onMount(() => {
		resizeObserver = new ResizeObserver(() => updateStickyIndicators());
		if (scrollContainer) resizeObserver.observe(scrollContainer);
		if (!startFieldUuid || !endFieldUuid) {
			draftStartFieldUuid = startFieldUuid ?? dateTimeFields[0]?.uuid ?? null;
			draftEndFieldUuid =
				endFieldUuid ??
				dateTimeFields.find((field) => field.uuid !== draftStartFieldUuid)?.uuid ??
				null;
		} else loadRecords();
	});
	$effect(() => {
		scheduleItems;
		expandedRecords;
		orientation;
		refreshStickyIndicators();
	});
	onDestroy(() => resizeObserver?.disconnect());
</script>

{#if dateTimeFields.length < 2}
	<div class="flex min-h-64 flex-col items-center justify-center gap-2 px-6 text-center">
		<CalendarClock class="size-8 text-muted-foreground" />
		<h3 class="text-sm font-medium">Deux champs Date et heure sont nécessaires</h3>
		<p class="max-w-md text-sm text-muted-foreground">
			Ajoutez un champ pour le début et un autre pour la fin de chaque événement afin de les
			afficher dans le planning.
		</p>
	</div>
{:else if !hasConfiguration}
	<div class="flex min-h-64 flex-col items-center justify-center gap-4 px-6 text-center">
		<div>
			<h3 class="text-sm font-medium">Configurer le planning</h3>
			<p class="mt-1 text-sm text-muted-foreground">
				Choisissez les champs Date et heure qui définissent le début et la fin des événements.
			</p>
		</div>
		<div class="flex w-full max-w-xl flex-wrap items-center justify-center gap-2">
			<Select.Root type="single" bind:value={draftStartFieldUuid}>
				<Select.Trigger class="w-52"
					>{dateTimeFields.find((field) => field.uuid === draftStartFieldUuid)?.name ??
						'Date et heure de début'}</Select.Trigger
				>
				<Select.Content
					>{#each dateTimeFields as field (field.uuid)}<Select.Item
							value={field.uuid}
							disabled={field.uuid === draftEndFieldUuid}>{field.name}</Select.Item
						>{/each}</Select.Content
				>
			</Select.Root>
			<span class="text-xs text-muted-foreground">→</span>
			<Select.Root type="single" bind:value={draftEndFieldUuid}>
				<Select.Trigger class="w-52"
					>{dateTimeFields.find((field) => field.uuid === draftEndFieldUuid)?.name ??
						'Date et heure de fin'}</Select.Trigger
				>
				<Select.Content
					>{#each dateTimeFields as field (field.uuid)}<Select.Item
							value={field.uuid}
							disabled={field.uuid === draftStartFieldUuid}>{field.name}</Select.Item
						>{/each}</Select.Content
				>
			</Select.Root>
			<Button
				disabled={!draftStartFieldUuid ||
					!draftEndFieldUuid ||
					draftStartFieldUuid === draftEndFieldUuid}
				onclick={configure}>Confirmer</Button
			>
		</div>
	</div>
{:else}
	<div class="flex min-h-0 flex-1 flex-col overflow-hidden">
		<div class="flex flex-wrap items-center justify-between gap-2 border-b px-3 py-2">
			<div class="flex min-w-0 items-center gap-2">
				<Button
					size="icon-sm"
					variant="outline"
					aria-label="Jour précédent"
					onclick={() => navigateDay(-1)}><ChevronLeft class="size-4" /></Button
				>
				<Button
					size="icon-sm"
					variant="outline"
					aria-label="Jour suivant"
					onclick={() => navigateDay(1)}><ChevronRight class="size-4" /></Button
				>
				<Button
					size="sm"
					variant="outline"
					onclick={() => {
						setAnchorDate(new Date());
					}}>Aujourd’hui</Button
				>
				<Popover.Root bind:open={datePickerOpen}>
					<Popover.Trigger id="date">
						{#snippet child({ props })}
							<Button {...props} variant="outline" class="justify-start font-normal">
								{calendarValue
									? calendarValue.toDate(getLocalTimeZone()).toLocaleDateString()
									: 'Select date'}
							</Button>
						{/snippet}
					</Popover.Trigger>
					<Popover.Content class="w-auto overflow-hidden p-0" align="start">
						<Calendar
							type="single"
							bind:value={calendarValue}
							locale="fr-FR"
							captionLayout="dropdown"
							onValueChange={(val) => {
								if (!val) return;
								setAnchorDate(val.toDate(getLocalTimeZone()));
								datePickerOpen = false;
							}}
						/>
					</Popover.Content>
				</Popover.Root>
				<h3 class="ml-1 truncate text-sm font-semibold capitalize">{dayLabel}</h3>
			</div>
			<div class="flex items-center gap-2">
				<div class="flex items-center rounded-md border p-0.5" aria-label="Orientation du planning">
					<Button
						size="icon-xs"
						variant={orientation === 'vertical' ? 'secondary' : 'ghost'}
						aria-label="Affichage vertical"
						onclick={() => setOrientation('vertical')}><ArrowDownUp class="size-3.5" /></Button
					>
					<Button
						size="icon-xs"
						variant={orientation === 'horizontal' ? 'secondary' : 'ghost'}
						aria-label="Affichage horizontal"
						onclick={() => setOrientation('horizontal')}><ArrowLeftRight class="size-3.5" /></Button
					>
				</div>
				<Select.Root
					type="single"
					bind:value={startFieldUuid}
					onValueChange={(value) => {
						startFieldUuid = value;
						updateViewProps({ start_field: value });
						loadRecords();
					}}
				>
					<Select.Trigger class="h-8 w-36 text-xs">{startField.name}</Select.Trigger>
					<Select.Content
						>{#each dateTimeFields as field (field.uuid)}<Select.Item
								value={field.uuid}
								disabled={field.uuid === endFieldUuid}>{field.name}</Select.Item
							>{/each}</Select.Content
					>
				</Select.Root>
				<span class="text-xs text-muted-foreground">→</span>
				<Select.Root
					type="single"
					bind:value={endFieldUuid}
					onValueChange={(value) => {
						endFieldUuid = value;
						updateViewProps({ end_field: value });
						loadRecords();
					}}
				>
					<Select.Trigger class="h-8 w-36 text-xs">{endField.name}</Select.Trigger>
					<Select.Content
						>{#each dateTimeFields as field (field.uuid)}<Select.Item
								value={field.uuid}
								disabled={field.uuid === startFieldUuid}>{field.name}</Select.Item
							>{/each}</Select.Content
					>
				</Select.Root>
			</div>
		</div>
		<div
			bind:this={scrollContainer}
			onscroll={updateStickyIndicators}
			class="relative min-h-0 flex-1 overflow-auto border-b"
		>
			{#if orientation === 'vertical'}
				{@const laneCount = Math.max(1, ...scheduleItems.map((item) => item.lane + 1))}
				<div
					class="grid min-w-max border-t"
					style="grid-template-columns: 4rem 0 repeat({laneCount}, minmax(350px, 1fr)) 0; grid-template-rows: auto repeat(24, minmax(64px, auto)) auto;"
				>
					{#if topIndicators.length}
						<div class="sticky top-0 left-0 z-50 flex min-w-0 flex-wrap items-center justify-end gap-0.5 border-b bg-background px-2 py-1" style="grid-row: 1; grid-column: 1;">
							{#each topIndicators as item (String(item.record.id))}
								{@const indicatorColors = ['bg-blue-500', 'bg-emerald-500', 'bg-violet-500', 'bg-amber-500', 'bg-rose-500']}
								<div class="group relative">
									<button class="h-3 w-3 shrink-0 rounded-sm {indicatorColors[item.index % indicatorColors.length]}" aria-label="Afficher l'événement #{item.record.id}" onclick={() => scrollToEvent(item.record.id)}></button>
									<div class="pointer-events-none absolute top-5 left-full z-[100] ml-2 hidden w-72 rounded-md border bg-background p-2 text-foreground shadow-lg group-hover:block" style="border-color: {['#3b82f6', '#10b981', '#8b5cf6', '#f59e0b', '#f43f5e'][item.index % 5]}">
										<div class="mb-1 text-xs font-semibold">#{item.record.id} · {timeLabel(item.clippedStart)}–{timeLabel(item.clippedEnd)}</div>
										<CustomTableRecordCard tableUuid={table.uuid} record={item.record} />
									</div>
								</div>
							{/each}
						</div>
					{/if}
					{#each hours as hour (hour)}
						<div
							class="select-none pointer-events-none sticky left-0 z-40 flex min-w-0 flex-col items-end justify-start gap-1 border-b bg-background/50 pt-2 pr-2 text-right text-[11px] text-muted-foreground"
							style="grid-row: {hour + 2}; grid-column: 1;"
						>
							<span>{String(hour).padStart(2, '0')}:00</span>
						</div>
					{/each}
					{#if bottomIndicators.length}
						<div class="sticky bottom-0 left-0 z-50 flex min-w-0 flex-wrap items-center justify-end gap-0.5 border-t bg-background px-2 py-1" style="grid-row: 26; grid-column: 1;">
							{#each bottomIndicators as item (String(item.record.id))}
								{@const indicatorColors = ['bg-blue-500', 'bg-emerald-500', 'bg-violet-500', 'bg-amber-500', 'bg-rose-500']}
								<div class="group relative">
									<button class="h-3 w-3 shrink-0 rounded-sm {indicatorColors[item.index % indicatorColors.length]}" aria-label="Afficher l'événement #{item.record.id}" onclick={() => scrollToEvent(item.record.id)}></button>
									<div class="pointer-events-none absolute bottom-5 left-full z-[100] ml-2 hidden w-72 rounded-md border bg-background p-2 text-foreground shadow-lg group-hover:block" style="border-color: {['#3b82f6', '#10b981', '#8b5cf6', '#f59e0b', '#f43f5e'][item.index % 5]}">
										<div class="mb-1 text-xs font-semibold">#{item.record.id} · {timeLabel(item.clippedStart)}–{timeLabel(item.clippedEnd)}</div>
										<CustomTableRecordCard tableUuid={table.uuid} record={item.record} />
									</div>
								</div>
							{/each}
						</div>
					{/if}
					{#each hours as hour (hour)}
						<div
							class="pointer-events-none border-b border-l border-dashed border-muted"
							style="grid-row: {hour + 2}; grid-column: 3 / -2;"
						></div>
					{/each}
					{#each scheduleItems as item (String(item.record.id))}
						{@const colors = [
							'bg-blue-100 text-blue-950 dark:bg-blue-950 dark:text-blue-100',
							'bg-emerald-100 text-emerald-950 dark:bg-emerald-950 dark:text-emerald-100',
							'bg-violet-100 text-violet-950 dark:bg-violet-950 dark:text-violet-100',
							'bg-amber-100 text-amber-950 dark:bg-amber-950 dark:text-amber-100',
							'bg-rose-100 text-rose-950 dark:bg-rose-950 dark:text-rose-100'
						]}
						<div
							use:registerEventElement={item.record.id}
							onclick={(event) => handleEventCardClick(event, item.record.id)}
							class={`z-10 m-1 min-w-0 self-stretch scroll-ml-16 cursor-pointer rounded-md px-2 py-1 ${colors[item.index % colors.length]}`}
							style="grid-row: {item.startHour + 2} / {item.endHour + 2}; grid-column: {item.lane +
								3};"
						>
							<div class="sticky top-0 z-20 flex items-center gap-1 bg-inherit">
								<div class="min-w-0 flex-1">
									<div class="truncate text-[11px] font-semibold">
										{timeLabel(item.clippedStart)} – {timeLabel(item.clippedEnd)}
									</div>
									<div class="mt-1 min-w-0 text-left">
										<CustomTableRecordCard tableUuid={table.uuid} record={item.record} />
									</div>
								</div>
								<div class="sticky right-0 ml-auto flex shrink-0 items-center gap-1 bg-inherit">
									<Button
										size="icon-xs"
										variant="ghost"
										aria-label="Voir l'enregistrement"
										onclick={() => openRecord(item.record.id)}><Eye class="size-3" /></Button
									><Button
										size="icon-xs"
										variant="ghost"
										aria-label="Afficher les champs"
										onclick={() =>
											(expandedRecords = {
												...expandedRecords,
												[item.record.id]: !expandedRecords[item.record.id]
											})}
										><ChevronRight
											class="size-3 {expandedRecords[item.record.id] ? 'rotate-90' : ''}"
										/></Button
									>
								</div>
							</div>
							{#if expandedRecords[item.record.id]}<div
									class="sticky top-[45px] left-0 mt-2 h-fit max-w-[600px] rounded-md bg-white p-2 text-slate-900"
								>
									<div class="flex h-fit flex-col gap-2">
										{#each table.custom_fields.filter((field) => field.field_type !== 'id') as field (field.uuid)}{@const fieldType =
												customTableFieldTypes.get(
													field.field_type
												)}{#if fieldType?.InputComponent}{@const InputComponent =
													fieldType.InputComponent}
												<div class="min-w-0">
													<div class="mb-0.5 text-[10px] opacity-70">{field.name}</div>
													<InputComponent
														config={field.props ?? {}}
														value={Object.hasOwn(
															edited[item.record.id] ?? {},
															field.normalized_name
														)
															? edited[item.record.id][field.normalized_name]
															: (item.record.values?.[field.normalized_name] ?? null)}
														table_uuid={field.table_uuid}
														required={field.is_required}
														onChange={(value) => handleChange(item.record, field, value)}
													/>
												</div>{/if}{/each}
									</div>
								</div>{/if}
						</div>
					{/each}
				</div>
			{:else}
				{@const laneCount = Math.max(1, ...scheduleItems.map((item) => item.lane + 1))}
				<div
					class="grid min-w-max"
					style="grid-template-columns: 0 repeat(24, minmax(160px, max-content)) 0; grid-template-rows: auto 0 repeat({laneCount}, minmax(64px, auto)) 0;"
				>
					{#each hours as hour (hour)}
						<div
							class="sticky top-0 z-30 border-r border-b bg-background/50 px-2 py-2 text-[11px] font-medium text-muted-foreground"
							style="grid-column: {hour + 2}; grid-row: 1;"
						>
							{String(hour).padStart(2, '0')}:00
						</div>
					{/each}
					<div
						class="sticky left-0 top-0 z-40 grid w-max grid-flow-col grid-rows-2 content-start justify-items-center overflow-visible"
						style="grid-column: 1; grid-row: 1;"
					>
						{#each leftIndicators as item, i (String(item.record.id))}
							{@const colors = [
								'bg-blue-500',
								'bg-emerald-500',
								'bg-violet-500',
								'bg-amber-500',
								'bg-rose-500'
							]}
							<div class="group relative flex h-fit">
								<button
									class="size-3.5 rounded-full {colors[item.index % colors.length]}"
									aria-label="Afficher l'événement #{item.record.id}"
									onclick={() => scrollToEvent(item.record.id)}
								></button>
								<div
									class="pointer-events-none absolute top-0 left-full z-[60] ml-2 hidden w-72 rounded-md border bg-background p-2 text-foreground shadow-md group-hover:block"
									style="border-color: {['#3b82f6', '#10b981', '#8b5cf6', '#f59e0b', '#f43f5e'][
										item.index % 5
									]}"
								>
									<div class="mb-1 text-xs font-semibold">
										#{item.record.id} · {timeLabel(item.clippedStart)}–{timeLabel(item.clippedEnd)}
									</div>
									<CustomTableRecordCard tableUuid={table.uuid} record={item.record} />
								</div>
							</div>
						{/each}
					</div>
					<div
						class="sticky right-0 top-0 z-40 grid w-max grid-flow-col grid-rows-2 content-start justify-items-center overflow-visible"
						style="grid-column: -1; grid-row: 1;"
					>
						{#each rightIndicators as item, i (String(item.record.id))}
							{@const colors = [
								'bg-blue-500',
								'bg-emerald-500',
								'bg-violet-500',
								'bg-amber-500',
								'bg-rose-500'
							]}
							<div class="group relative flex h-fit">
								<button
									class="size-3.5 rounded-full {colors[item.index % colors.length]}"
									aria-label="Afficher l'événement #{item.record.id}"
									onclick={() => scrollToEvent(item.record.id)}
								></button>
								<div
									class="pointer-events-none absolute top-0 right-full z-[60] mr-2 hidden w-72 rounded-md border bg-background p-2 text-foreground shadow-md group-hover:block"
									style="border-color: {['#3b82f6', '#10b981', '#8b5cf6', '#f59e0b', '#f43f5e'][
										item.index % 5
									]}"
								>
									<div class="text-xs font-semibold">
										#{item.record.id} · {timeLabel(item.clippedStart)}–{timeLabel(item.clippedEnd)}
									</div>
									<CustomTableRecordCard tableUuid={table.uuid} record={item.record} />
								</div>
							</div>
						{/each}
					</div>
					{#each hours as hour (hour)}
						<div
							class="pointer-events-none border-r border-dashed border-muted"
							style="grid-column: {hour + 2}; grid-row: 2 / -2;"
						></div>
					{/each}
					{#each scheduleItems as item (String(item.record.id))}
						{@const colors = [
							'bg-blue-100 text-blue-950 dark:bg-blue-950 dark:text-blue-100',
							'bg-emerald-100 text-emerald-950 dark:bg-emerald-950 dark:text-emerald-100',
							'bg-violet-100 text-violet-950 dark:bg-violet-950 dark:text-violet-100',
							'bg-amber-100 text-amber-950 dark:bg-amber-950 dark:text-amber-100',
							'bg-rose-100 text-rose-950 dark:bg-rose-950 dark:text-rose-100'
						]}
						<div
							use:registerEventElement={item.record.id}
							onclick={(event) => handleEventCardClick(event, item.record.id)}
							class={`z-10 m-1 min-w-0 self-stretch scroll-mt-[34px] cursor-pointer rounded-md px-2 py-1 ${colors[item.index % colors.length]}`}
							style="grid-column: {item.startHour + 2} / {item.endHour + 2}; grid-row: {item.lane +
								3};"
						>
							<div class="sticky top-0 z-20 flex items-center gap-1 bg-inherit">
								<div class="min-w-0 flex-1">
									<div class="truncate text-[11px] font-semibold">
										{timeLabel(item.clippedStart)} – {timeLabel(item.clippedEnd)}
									</div>
									<div class="mt-1 min-w-0 text-left">
										<CustomTableRecordCard tableUuid={table.uuid} record={item.record} />
									</div>
								</div>
								<div class="sticky right-0 ml-auto flex shrink-0 items-center gap-1 bg-none">
									<Button
										size="icon-xs"
										variant="ghost"
										aria-label="Voir l'enregistrement"
										onclick={() => openRecord(item.record.id)}><Eye class="size-3" /></Button
									>
									<Button
										size="icon-xs"
										variant="ghost"
										aria-label="Afficher les champs"
										onclick={() =>
											(expandedRecords = {
												...expandedRecords,
												[item.record.id]: !expandedRecords[item.record.id]
											})}
										><ChevronRight
											class="size-3 {expandedRecords[item.record.id] ? 'rotate-90' : ''}"
										/></Button
									>
								</div>
							</div>
							{#if expandedRecords[item.record.id]}
								<div
									class="sticky top-0 left-0 mt-2 h-fit max-w-[600px] rounded-md bg-white p-2 text-slate-900"
								>
									<div class="flex h-fit flex-col gap-2">
										{#each table.custom_fields.filter((field) => field.field_type !== 'id') as field (field.uuid)}
											{@const fieldType = customTableFieldTypes.get(field.field_type)}
											{#if fieldType?.InputComponent}
												{@const InputComponent = fieldType.InputComponent}
												<div class="min-w-0">
													<div class="mb-0.5 text-[10px] opacity-70">{field.name}</div>
													<InputComponent
														config={field.props ?? {}}
														value={Object.hasOwn(
															edited[item.record.id] ?? {},
															field.normalized_name
														)
															? edited[item.record.id][field.normalized_name]
															: (item.record.values?.[field.normalized_name] ?? null)}
														table_uuid={field.table_uuid}
														required={field.is_required}
														onChange={(value) => handleChange(item.record, field, value)}
													/>
												</div>
											{/if}
										{/each}
									</div>
								</div>
							{/if}
						</div>
					{/each}
				</div>
			{/if}
			{#if loading}<div class="flex justify-center py-3 text-xs text-muted-foreground">
					<LoaderCircle class="mr-2 size-3.5 animate-spin" />Chargement du planning…
				</div>{/if}
			{#if !loading && !scheduleItems.length}<div
					class="py-8 text-center text-sm text-muted-foreground"
				>
					Aucun événement sur cette journée.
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
							{#if index > 0}<span class="text-xs font-medium text-muted-foreground">ET</span>{/if}
							<AdvancedFilterCondition rule={filter} fields={[field]} showField={false} onChange={updateSimpleFilter} onRemove={() => removeSimpleFilter(filter.id)} />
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
		</div>
	</div>
{/if}

<Dialog.Root bind:open={advancedFilterOpen}>
	<Dialog.Content class="max-h-[85vh] overflow-y-auto sm:max-w-4xl">
		<Dialog.Header
			><Dialog.Title>Filtres avancés</Dialog.Title><Dialog.Description
				>Les conditions sont appliquées aux événements qui chevauchent la journée affichée.</Dialog.Description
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
