<script lang="ts">
	import { onMount } from 'svelte';
	import { get, put } from '#lib/api.js';
	import Button from '#lib/components/ui/button/button.svelte';
	import * as Select from '#lib/components/ui/select/index.js';
	import { customTableFieldTypes } from '#lib/registry/custom-table-fields/custom-table-field-types-registry.ts';
	import CustomTableRecordCard from '#lib/registry/custom-tables/components/custom-table-record-card.svelte';
	import CustomTableRecordDetailDialog from '#lib/registry/custom-tables/components/custom-table-record-detail-dialog.svelte';
	import UnsavedChangesBar from '../../components/unsaved-changes-bar.svelte';
	import TableSettingsDropdown from '../../components/table-settings-dropdown.svelte';
	import { customTableViews } from '../../custom-table-views-registry';
	import { ChevronLeft, ChevronRight, Eye, Filter, X, Pencil, CreditCard, LoaderCircle, CalendarClock, ArrowDownUp, ArrowLeftRight } from '@lucide/svelte';
	import * as Dialog from '#lib/components/ui/dialog/index.js';
	import AdvancedFilter from '#lib/registry/custom-tables/components/advanced-filter.svelte';
	import { constants } from '#lib/registry/constants/constant-registry.ts';
	import { createFilterGroup, parseApiFilter, serializeApiFilter } from '#lib/registry/custom-tables/components/advanced-filter-types.ts';

	let { table, props = {}, viewUuid } = $props();
	const dateTimeFields = $derived(table.custom_fields.filter((field) => field.field_type === 'date_time'));
	let startFieldUuid = $state(props.start_field ?? null);
	let endFieldUuid = $state(props.end_field ?? null);
	let draftStartFieldUuid = $state(null);
	let draftEndFieldUuid = $state(null);
	let anchorDate = $state(new Date());
	let displayMode = $state(props.display_mode === 'card' ? 'card' : 'edit');
	let orientation = $state(props.orientation === 'horizontal' ? 'horizontal' : 'vertical');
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
	let draftAdvancedFilter = $state(createFilterGroup());
	const allConstants = constants.selectAll();
	const bindableValues = $derived(($allConstants ?? []).map((constant) => ({
		field_type: constant.field_type, bind_type: 'constant', name: constant.name, uuid: constant.uuid
	})));
	const startField = $derived(dateTimeFields.find((field) => field.uuid === startFieldUuid) ?? null);
	const endField = $derived(dateTimeFields.find((field) => field.uuid === endFieldUuid) ?? null);
	const hours = Array.from({ length: 24 }, (_, hour) => hour);
	const dayLabel = $derived(anchorDate.toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }));
	const hasConfiguration = $derived(Boolean(startField && endField));

	function dayStart(date = anchorDate) { return new Date(date.getFullYear(), date.getMonth(), date.getDate()); }
	function dayEnd(date = anchorDate) { return new Date(date.getFullYear(), date.getMonth(), date.getDate(), 23, 59, 59, 999); }
	function dateInputValue(date) {
		return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
	}
	function parseDate(value) {
		if (!value) return null;
		const parsed = new Date(value.length === 10 ? `${value}T00:00:00` : value);
		return Number.isNaN(parsed.getTime()) ? null : parsed;
	}
	function minuteOfDay(date) { return date.getHours() * 60 + date.getMinutes() + date.getSeconds() / 60; }
	function updateViewProps(nextProps) {
		props = { ...props, ...nextProps };
		if (viewUuid && !viewUuid.startsWith('default:')) customTableViews.update(viewUuid, { props });
	}
	function configure() {
		if (!draftStartFieldUuid || !draftEndFieldUuid || draftStartFieldUuid === draftEndFieldUuid) return;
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
			console.error('Impossible de charger le planning.', error);
		} finally { loading = false; }
	}
	const scheduleItems = $derived.by(() => {
		if (!startField || !endField) return [];
		const items = records.flatMap((record, index) => {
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
			return [{ record, index, top, duration: Math.max(24, bottom - top), start, end, clippedStart, clippedEnd }];
		}).sort((a, b) => a.top - b.top || a.duration - b.duration);
		const laneEnds = [];
		for (const item of items) {
			let lane = laneEnds.findIndex((end) => end <= item.top);
			if (lane < 0) lane = laneEnds.length;
			laneEnds[lane] = item.top + item.duration;
			item.lane = lane;
		}
		const laneCount = Math.max(1, laneEnds.length);
		return items.map((item) => ({ ...item, laneCount }));
	});
	function timeLabel(date) { return date.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' }); }
	function navigateDay(amount) { anchorDate = new Date(anchorDate.getFullYear(), anchorDate.getMonth(), anchorDate.getDate() + amount); loadRecords(); }
	function setDisplayMode(mode) { displayMode = mode; updateViewProps({ display_mode: mode }); }
	function setOrientation(mode) { orientation = mode; updateViewProps({ orientation: mode }); }
	function handleChange(record, field, value) {
		const actual = record.values?.[field.normalized_name];
		if (actual === value || (actual == null && value === '')) {
			if (edited[record.id]) { const next = { ...edited[record.id] }; delete next[field.normalized_name]; edited = { ...edited, [record.id]: next }; }
			return;
		}
		edited = { ...edited, [record.id]: { ...(edited[record.id] ?? {}), [field.normalized_name]: value } };
	}
	async function saveChanges() {
		if (saving) return;
		saving = true;
		try {
			await Promise.all(Object.entries(edited).filter(([, values]) => Object.keys(values).length)
				.map(([id, values]) => put(`/custom-tables/${table.uuid}/records/${id}`, values)));
			edited = {};
			await loadRecords();
		} finally { saving = false; }
	}
	function openAdvancedFilterDialog() {
		draftAdvancedFilter = advancedFilter ? parseApiFilter(advancedFilter, table.custom_fields, $allConstants ?? []) : createFilterGroup();
		advancedFilterOpen = true;
	}
	async function applyAdvancedFilter() {
		advancedFilter = serializeApiFilter(draftAdvancedFilter, table.custom_fields, $allConstants ?? []);
		advancedFilterEnabled = Boolean(advancedFilter);
		updateViewProps({ advanced_filter: advancedFilter });
		advancedFilterOpen = false;
		await loadRecords();
	}
	async function disableAdvancedFilter() {
		advancedFilter = null; advancedFilterEnabled = false;
		updateViewProps({ advanced_filter: null }); await loadRecords();
	}
	function openRecord(recordId) { selectedRecordId = recordId; detailOpen = true; }
	onMount(() => {
		if (!startFieldUuid || !endFieldUuid) {
			draftStartFieldUuid = startFieldUuid ?? dateTimeFields[0]?.uuid ?? null;
			draftEndFieldUuid = endFieldUuid ?? dateTimeFields.find((field) => field.uuid !== draftStartFieldUuid)?.uuid ?? null;
		} else loadRecords();
	});
</script>

{#if dateTimeFields.length < 2}
	<div class="flex min-h-64 flex-col items-center justify-center gap-2 px-6 text-center">
		<CalendarClock class="size-8 text-muted-foreground" />
		<h3 class="text-sm font-medium">Deux champs Date et heure sont nécessaires</h3>
		<p class="max-w-md text-sm text-muted-foreground">Ajoutez un champ pour le début et un autre pour la fin de chaque événement afin de les afficher dans le planning.</p>
	</div>
{:else if !hasConfiguration}
	<div class="flex min-h-64 flex-col items-center justify-center gap-4 px-6 text-center">
		<div>
			<h3 class="text-sm font-medium">Configurer le planning</h3>
			<p class="mt-1 text-sm text-muted-foreground">Choisissez les champs Date et heure qui définissent le début et la fin des événements.</p>
		</div>
		<div class="flex w-full max-w-xl flex-wrap items-center justify-center gap-2">
			<Select.Root type="single" bind:value={draftStartFieldUuid}>
				<Select.Trigger class="w-52">{dateTimeFields.find((field) => field.uuid === draftStartFieldUuid)?.name ?? 'Date et heure de début'}</Select.Trigger>
				<Select.Content>{#each dateTimeFields as field (field.uuid)}<Select.Item value={field.uuid} disabled={field.uuid === draftEndFieldUuid}>{field.name}</Select.Item>{/each}</Select.Content>
			</Select.Root>
			<span class="text-xs text-muted-foreground">→</span>
			<Select.Root type="single" bind:value={draftEndFieldUuid}>
				<Select.Trigger class="w-52">{dateTimeFields.find((field) => field.uuid === draftEndFieldUuid)?.name ?? 'Date et heure de fin'}</Select.Trigger>
				<Select.Content>{#each dateTimeFields as field (field.uuid)}<Select.Item value={field.uuid} disabled={field.uuid === draftStartFieldUuid}>{field.name}</Select.Item>{/each}</Select.Content>
			</Select.Root>
			<Button disabled={!draftStartFieldUuid || !draftEndFieldUuid || draftStartFieldUuid === draftEndFieldUuid} onclick={configure}>Confirmer</Button>
		</div>
	</div>
{:else}
	<div class="flex min-h-0 flex-1 flex-col overflow-hidden">
		<div class="flex flex-wrap items-center justify-between gap-2 border-b px-3 py-2">
			<div class="flex min-w-0 items-center gap-2">
				<Button size="icon-sm" variant="outline" aria-label="Jour précédent" onclick={() => navigateDay(-1)}><ChevronLeft class="size-4" /></Button>
				<Button size="icon-sm" variant="outline" aria-label="Jour suivant" onclick={() => navigateDay(1)}><ChevronRight class="size-4" /></Button>
				<Button size="sm" variant="outline" onclick={() => { anchorDate = new Date(); loadRecords(); }}>Aujourd’hui</Button>
				<input aria-label="Choisir une date" type="date" class="h-8 rounded-md border bg-background px-2 text-xs" value={dateInputValue(anchorDate)} onchange={(event) => { const [year, month, day] = event.currentTarget.value.split('-').map(Number); anchorDate = new Date(year, month - 1, day); loadRecords(); }} />
				<h3 class="ml-1 truncate text-sm font-semibold capitalize">{dayLabel}</h3>
			</div>
			<div class="flex items-center gap-2">
				<div class="flex items-center rounded-md border p-0.5" aria-label="Orientation du planning">
					<Button size="icon-xs" variant={orientation === 'vertical' ? 'secondary' : 'ghost'} aria-label="Affichage vertical" onclick={() => setOrientation('vertical')}><ArrowDownUp class="size-3.5" /></Button>
					<Button size="icon-xs" variant={orientation === 'horizontal' ? 'secondary' : 'ghost'} aria-label="Affichage horizontal" onclick={() => setOrientation('horizontal')}><ArrowLeftRight class="size-3.5" /></Button>
				</div>
				<Select.Root type="single" bind:value={startFieldUuid} onValueChange={(value) => { startFieldUuid = value; updateViewProps({ start_field: value }); loadRecords(); }}>
					<Select.Trigger class="h-8 w-36 text-xs">{startField.name}</Select.Trigger>
					<Select.Content>{#each dateTimeFields as field (field.uuid)}<Select.Item value={field.uuid} disabled={field.uuid === endFieldUuid}>{field.name}</Select.Item>{/each}</Select.Content>
				</Select.Root>
				<span class="text-xs text-muted-foreground">→</span>
				<Select.Root type="single" bind:value={endFieldUuid} onValueChange={(value) => { endFieldUuid = value; updateViewProps({ end_field: value }); loadRecords(); }}>
					<Select.Trigger class="h-8 w-36 text-xs">{endField.name}</Select.Trigger>
					<Select.Content>{#each dateTimeFields as field (field.uuid)}<Select.Item value={field.uuid} disabled={field.uuid === startFieldUuid}>{field.name}</Select.Item>{/each}</Select.Content>
				</Select.Root>
			</div>
		</div>
		<div class="min-h-0 flex-1 overflow-auto border-b">
			{#if orientation === 'vertical'}
				<div class="relative min-w-[640px]">
					<div class="relative" style="height: 1440px;">
						{#each hours as hour (hour)}
							<div class="absolute left-0 right-0 flex border-t" style="top: {hour * 60}px; height: 60px;">
								<div class="sticky left-0 z-10 w-16 shrink-0 -translate-y-2 bg-background pr-2 text-right text-[11px] text-muted-foreground">{String(hour).padStart(2, '0')}:00</div>
								<div class="flex-1 border-l border-dashed border-muted"></div>
							</div>
						{/each}
						<div class="absolute bottom-0 left-16 right-0 border-t"></div>
						{#each scheduleItems as item (String(item.record.id))}
							{@const width = 100 / item.laneCount}
							{@const colors = ['border-blue-300 bg-blue-100/80 text-blue-950 dark:border-blue-800 dark:bg-blue-950/60 dark:text-blue-100', 'border-emerald-300 bg-emerald-100/80 text-emerald-950 dark:border-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-100', 'border-violet-300 bg-violet-100/80 text-violet-950 dark:border-violet-800 dark:bg-violet-950/60 dark:text-violet-100', 'border-amber-300 bg-amber-100/80 text-amber-950 dark:border-amber-800 dark:bg-amber-950/60 dark:text-amber-100', 'border-rose-300 bg-rose-100/80 text-rose-950 dark:border-rose-800 dark:bg-rose-950/60 dark:text-rose-100']}
							<div class={`absolute z-10 rounded-md border px-2 py-1 shadow-sm ${colors[item.index % colors.length]}`} class:overflow-hidden={!expandedRecords[item.record.id]} style="top: {item.top}px; min-height: {item.duration}px; height: {expandedRecords[item.record.id] && displayMode === 'edit' ? 'auto' : `${item.duration}px`}; left: calc({item.lane / item.laneCount * 100}% + {16 * (1 - item.lane / item.laneCount)}px); width: calc({width}% - {16 / item.laneCount + 4}px);">
								{#if displayMode === 'card'}
									<div class="flex items-start gap-1">
									<div class="min-w-0 flex-1"><div class="mb-0.5 text-[10px] font-semibold">{timeLabel(item.clippedStart)} – {timeLabel(item.clippedEnd)}</div><CustomTableRecordCard tableUuid={table.uuid} record={item.record} /></div>
									<Button size="icon-xs" variant="ghost" aria-label="Voir l'enregistrement" onclick={() => openRecord(item.record.id)}><Eye class="size-3" /></Button>
								</div>
							{:else}
								<div class="flex items-center gap-1">
									<span class="min-w-0 flex-1 truncate text-[11px] font-medium">#{item.record.id} · {timeLabel(item.clippedStart)}–{timeLabel(item.clippedEnd)}</span>
									<Button size="icon-xs" variant="ghost" aria-label="Voir l'enregistrement" onclick={() => openRecord(item.record.id)}><Eye class="size-3" /></Button>
									<Button size="icon-xs" variant="ghost" aria-label="Afficher les champs" onclick={() => expandedRecords = { ...expandedRecords, [item.record.id]: !expandedRecords[item.record.id] }}><ChevronRight class="size-3 {expandedRecords[item.record.id] ? "rotate-90" : ""}" /></Button>
								</div>
								{#if expandedRecords[item.record.id]}<div class="mt-1 flex flex-col gap-1 border-t border-current/20 pt-1">
									{#each table.custom_fields.filter((field) => field.field_type !== 'id') as field (field.uuid)}
										{@const fieldType = customTableFieldTypes.get(field.field_type)}
										{#if fieldType?.InputComponent}{@const InputComponent = fieldType.InputComponent}
											<div class="min-w-0"><div class="mb-0.5 text-[10px] opacity-70">{field.name}</div><InputComponent config={field.props ?? {}} value={Object.hasOwn(edited[item.record.id] ?? {}, field.normalized_name) ? edited[item.record.id][field.normalized_name] : (item.record.values?.[field.normalized_name] ?? null)} table_uuid={field.table_uuid} required={field.is_required} onChange={(value) => handleChange(item.record, field, value)} /></div>
										{/if}
									{/each}
								</div>{/if}
							{/if}
							</div>
						{/each}
					</div>
				</div>
			{:else}
				{@const laneCount = Math.max(1, ...scheduleItems.map((item) => item.laneCount))}
				<div class="relative min-w-[1500px]">
					<div class="sticky top-0 z-20 flex h-10 border-b bg-background">
						<div class="sticky left-0 z-30 w-16 shrink-0 border-r bg-background"></div>
						{#each hours as hour (hour)}
							<div class="relative w-[60px] shrink-0 border-r text-[11px] text-muted-foreground"><span class="absolute left-1 top-1">{String(hour).padStart(2, '0')}:00</span></div>
						{/each}
					</div>
					<div class="relative" style="height: {Math.max(96, laneCount * 76 + 20)}px;">
						{#each hours as hour (hour)}
							<div class="absolute bottom-0 top-0 w-[60px] border-r border-dashed border-muted" style="left: {64 + hour * 60}px"></div>
						{/each}
						{#each scheduleItems as item (String(item.record.id))}
							{@const colors = ['border-blue-300 bg-blue-100/80 text-blue-950 dark:border-blue-800 dark:bg-blue-950/60 dark:text-blue-100', 'border-emerald-300 bg-emerald-100/80 text-emerald-950 dark:border-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-100', 'border-violet-300 bg-violet-100/80 text-violet-950 dark:border-violet-800 dark:bg-violet-950/60 dark:text-violet-100', 'border-amber-300 bg-amber-100/80 text-amber-950 dark:border-amber-800 dark:bg-amber-950/60 dark:text-amber-100', 'border-rose-300 bg-rose-100/80 text-rose-950 dark:border-rose-800 dark:bg-rose-950/60 dark:text-rose-100']}
							<div class={`absolute z-10 rounded-md border px-2 py-1 shadow-sm ${colors[item.index % colors.length]}`} class:overflow-hidden={!expandedRecords[item.record.id]} style="top: {12 + item.lane * 76}px; left: {64 + item.top}px; width: {Math.max(56, item.duration)}px; min-height: 64px; height: {expandedRecords[item.record.id] && displayMode === 'edit' ? 'auto' : '64px'};">
								{#if displayMode === 'card'}
									<div class="flex h-full items-start gap-1"><div class="min-w-0 flex-1"><div class="mb-0.5 truncate text-[10px] font-semibold">{timeLabel(item.clippedStart)} – {timeLabel(item.clippedEnd)}</div><CustomTableRecordCard tableUuid={table.uuid} record={item.record} /></div><Button size="icon-xs" variant="ghost" aria-label="Voir l'enregistrement" onclick={() => openRecord(item.record.id)}><Eye class="size-3" /></Button></div>
								{:else}
									<div class="flex items-center gap-1"><span class="min-w-0 flex-1 truncate text-[11px] font-medium">#{item.record.id} · {timeLabel(item.clippedStart)}–{timeLabel(item.clippedEnd)}</span><Button size="icon-xs" variant="ghost" aria-label="Voir l'enregistrement" onclick={() => openRecord(item.record.id)}><Eye class="size-3" /></Button><Button size="icon-xs" variant="ghost" aria-label="Afficher les champs" onclick={() => expandedRecords = { ...expandedRecords, [item.record.id]: !expandedRecords[item.record.id] }}><ChevronRight class="size-3 {expandedRecords[item.record.id] ? "rotate-90" : ""}" /></Button></div>
									{#if expandedRecords[item.record.id]}<div class="mt-1 flex flex-wrap gap-2 border-t border-current/20 pt-1">{#each table.custom_fields.filter((field) => field.field_type !== 'id') as field (field.uuid)}{@const fieldType = customTableFieldTypes.get(field.field_type)}{#if fieldType?.InputComponent}{@const InputComponent = fieldType.InputComponent}<div class="min-w-0 flex-1 basis-40"><div class="mb-0.5 text-[10px] opacity-70">{field.name}</div><InputComponent config={field.props ?? {}} value={Object.hasOwn(edited[item.record.id] ?? {}, field.normalized_name) ? edited[item.record.id][field.normalized_name] : (item.record.values?.[field.normalized_name] ?? null)} table_uuid={field.table_uuid} required={field.is_required} onChange={(value) => handleChange(item.record, field, value)} /></div>{/if}{/each}</div>{/if}
								{/if}
							</div>
						{/each}
					</div>
				</div>
			{/if}
			{#if loading}<div class="flex justify-center py-3 text-xs text-muted-foreground"><LoaderCircle class="mr-2 size-3.5 animate-spin" />Chargement du planning…</div>{/if}
			{#if !loading && !scheduleItems.length}<div class="py-8 text-center text-sm text-muted-foreground">Aucun événement sur cette journée.</div>{/if}
		</div>
		<UnsavedChangesBar hasChanges={Object.values(edited).some((values) => Object.keys(values).length > 0)} {saving} onCancel={() => (edited = {})} onSave={saveChanges} />
		<div class="grid grid-cols-3 items-center bg-background p-1">
			<div class="flex min-w-0 items-center gap-2"><TableSettingsDropdown {table} onReload={loadRecords} /><h5 class="truncate text-sm font-medium">{table.plural_name}</h5><span class="hidden text-xs text-muted-foreground sm:inline">{records.length} enregistrements</span></div>
			<div class="flex items-center justify-center gap-2">
				<Button size="xs" variant={advancedFilterEnabled ? 'secondary' : 'outline'} onclick={openAdvancedFilterDialog}><Filter class="size-3" />Filtres avancés</Button>
				{#if advancedFilterEnabled}<Button size="icon-xs" variant="outline" aria-label="Désactiver les filtres avancés" onclick={disableAdvancedFilter}><X class="size-3" /></Button>{/if}
			</div>
			<div class="flex items-center justify-end"><div class="flex items-center rounded-md border p-0.5">
				<Button size="icon-xs" variant={displayMode === 'card' ? 'secondary' : 'ghost'} aria-label="Mode cartes" onclick={() => setDisplayMode('card')}><CreditCard class="size-3.5" /></Button>
				<Button size="icon-xs" variant={displayMode === 'edit' ? 'secondary' : 'ghost'} aria-label="Mode édition" onclick={() => setDisplayMode('edit')}><Pencil class="size-3.5" /></Button>
			</div></div>
		</div>
	</div>
{/if}

<Dialog.Root bind:open={advancedFilterOpen}>
	<Dialog.Content class="max-h-[85vh] overflow-y-auto sm:max-w-4xl">
		<Dialog.Header><Dialog.Title>Filtres avancés</Dialog.Title><Dialog.Description>Les conditions sont appliquées aux événements qui chevauchent la journée affichée.</Dialog.Description></Dialog.Header>
		<AdvancedFilter tableUuid={table.uuid} filter={draftAdvancedFilter} {bindableValues} onChange={(filter) => (draftAdvancedFilter = filter)} />
		<Dialog.Footer><Button variant="outline" onclick={() => (advancedFilterOpen = false)}>Annuler</Button><Button onclick={applyAdvancedFilter}>Appliquer</Button></Dialog.Footer>
	</Dialog.Content>
</Dialog.Root>
<CustomTableRecordDetailDialog bind:open={detailOpen} {table} recordId={selectedRecordId} />
