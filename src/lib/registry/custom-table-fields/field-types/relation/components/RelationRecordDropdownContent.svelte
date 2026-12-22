<script lang="ts">
	import { Filter, LoaderCircle, Search, X } from '@lucide/svelte';
	import Button from '#lib/components/ui/button/button.svelte';
	import { Input } from '#lib/components/ui/input/index.js';
	import * as DropdownMenu from '#lib/components/ui/dropdown-menu/index.js';
	import { get } from '#lib/api.js';
	import CustomTableRecordCard from '#lib/registry/custom-tables/components/custom-table-record-card.svelte';
	import { customTables } from '#lib/registry/custom-tables/custom-tables-registry.ts';
	import { resolveRelationFilterFields } from '../relation-filter-fields';
	import type { RelationFieldConfig, RelationRecordId } from '../types';
	import type { RelationRecord } from './relation-picker-context';

	type SearchField = {
		uuid: string;
		field_type: string;
		normalized_name: string;
		props?: Record<string, unknown>;
	};

	const PAGE_SIZE = 20;

	let {
		open,
		config,
		table_uuid = null,
		selectedRecordIds,
		multiple = false,
		required = false,
		selectedRecordError = '',
		onSelect,
		onClear,
		onOpenAdvancedPicker
	}: {
		open: boolean;
		config: RelationFieldConfig;
		table_uuid?: string|null;
		selectedRecordIds: RelationRecordId[];
		multiple?: boolean;
		required?: boolean;
		selectedRecordError?: string;
		onSelect: (record: RelationRecord) => void;
		onClear: () => void;
		onOpenAdvancedPicker: () => void;
	} = $props();

    const targetTableUuid = $derived(config.table_uuid ?? table_uuid)

	const tables = customTables.selectAll();
	const relatedTable = $derived($tables.find((table) => table.uuid === targetTableUuid));

	let query = $state('');
	let records = $state<RelationRecord[]>([]);
	let offset = $state(0);
	let total = $state(0);
	let loading = $state(false);
	let searchError = $state('');
	let requestSequence = 0;
	let searchContext = $state<{
		tableUuid: string;
		fields: SearchField[];
		search: string;
		requestId: number;
	} | null>(null);

	const hasMore = $derived(offset < total && records.length > 0);

	function isObject(value: unknown): value is Record<string, unknown> {
		return typeof value === 'object' && value !== null && !Array.isArray(value);
	}

	function isRelationRecord(value: unknown): value is RelationRecord {
		return (
			isObject(value) &&
			(typeof value.id === 'string' || typeof value.id === 'number') &&
			typeof value.table_uuid === 'string' &&
			isObject(value.values)
		);
	}

	function getSearchFields(fields: unknown): SearchField[] {
		if (!Array.isArray(fields)) return [];

		return fields.flatMap((field) => {
			if (
				!isObject(field) ||
				typeof field.uuid !== 'string' ||
				typeof field.field_type !== 'string' ||
				typeof field.normalized_name !== 'string'
			) {
				return [];
			}

			return [
				{
					uuid: field.uuid,
					field_type: field.field_type,
					normalized_name: field.normalized_name,
					props: isObject(field.props) ? field.props : undefined
				}
			];
		});
	}

	function errorMessage(error: unknown, fallback: string) {
		if (error instanceof Error && error.message) return error.message;

		if (isObject(error) && isObject(error.response) && isObject(error.response.data)) {
			const message = error.response.data.error;
			if (typeof message === 'string') return message;
		}

		return fallback;
	}

	function optionValuesMatching(field: SearchField, search: string) {
		const options = field.props?.options;
		if (!Array.isArray(options)) return [];

		const normalizedSearch = search.toLocaleLowerCase();
		const matches = options.flatMap((option) => {
			if (typeof option === 'string') {
				return option.toLocaleLowerCase().includes(normalizedSearch) ? [option] : [];
			}

			if (!isObject(option)) return [];

			const optionValue = option.value;
			if (
				typeof optionValue !== 'string' &&
				typeof optionValue !== 'number' &&
				typeof optionValue !== 'boolean'
			) {
				return [];
			}

			const label = typeof option.label === 'string' ? option.label : String(optionValue);
			return label.toLocaleLowerCase().includes(normalizedSearch) ||
				String(optionValue).toLocaleLowerCase().includes(normalizedSearch)
				? [optionValue]
				: [];
		});

		return [...new Set(matches)];
	}

	function buildDirectSearchFilters(fields: SearchField[], search: string) {
		const clauses: Record<string, unknown>[] = [];
		const normalizedSearch = search.toLocaleLowerCase();
		const numericSearch = Number(search);

		for (const field of fields) {
			const name = field.normalized_name;

			switch (field.field_type) {
				case 'text':
					clauses.push({ [name]: { contains: search } });
					break;
				case 'number':
				case 'decimal':
					if (Number.isFinite(numericSearch)) {
						clauses.push({ [name]: { eq: numericSearch } });
					}
					break;
				case 'boolean':
					if (['true', 'oui', 'yes', 'vrai', '1'].includes(normalizedSearch)) {
						clauses.push({ [name]: { eq: true } });
					} else if (['false', 'non', 'no', 'faux', '0'].includes(normalizedSearch)) {
						clauses.push({ [name]: { eq: false } });
					}
					break;
				case 'select': {
					const options = optionValuesMatching(field, search);
					if (options.length > 0) clauses.push({ [name]: { in: options } });
					break;
				}
				case 'multi_select':
					for (const option of optionValuesMatching(field, search)) {
						clauses.push({ [name]: { contains: option } });
					}
					break;
				case 'date':
					if (/^\d{4}-\d{2}-\d{2}$/.test(search)) {
						clauses.push({ [name]: { eq: search } });
					}
					break;
				case 'date_time':
					if (/^\d{4}-\d{2}-\d{2}T/.test(search) && !Number.isNaN(Date.parse(search))) {
						clauses.push({ [name]: { eq: search } });
					}
					break;
				case 'id':
					if (/^\d+$/.test(search) && Number.isSafeInteger(numericSearch)) {
						clauses.push({ [name]: { contains: numericSearch } });
					}
					break;
				case 'uuid':
					clauses.push({ [name]: { contains: search } });
					break;
				case 'relation':
				case 'relation_multiple':
					break;
			}
		}

		return clauses;
	}

	async function loadRecords(
		tableUuid: string,
		fields: SearchField[],
		search: string,
		requestOffset: number,
		requestId: number
	) {
		loading = true;
		searchError = '';

		try {
			const params: Record<string, string | number> = {
				limit: PAGE_SIZE,
				offset: requestOffset
			};

			if (search) {
				const clauses = buildDirectSearchFilters(fields, search);
				if (clauses.length === 0) {
					if (requestId === requestSequence) {
						records = [];
						offset = 0;
						total = 0;
					}
					return;
				}
				params['$filters'] = JSON.stringify({ $or: clauses });
			}

			const response: unknown = await get(
				`/custom-tables/${encodeURIComponent(tableUuid)}/records`,
				{ params }
			);
			if (
				!isObject(response) ||
				!Array.isArray(response.records) ||
				typeof response.total !== 'number' ||
				!response.records.every(isRelationRecord)
			) {
				throw new Error('La réponse de recherche est invalide.');
			}

			if (requestId === requestSequence) {
				records = requestOffset === 0 ? response.records : [...records, ...response.records];
				total = response.total;
				offset = requestOffset + response.records.length;
			}
		} catch (error) {
			if (requestId === requestSequence) {
				searchError = errorMessage(error, 'Impossible de rechercher les entrées.');
			}
		} finally {
			if (requestId === requestSequence) loading = false;
		}
	}

	$effect(() => {
		const isOpen = open;
		const search = query.trim();
		const tableUuid = targetTableUuid;
		const table = relatedTable;
		const searchFields = table ? getSearchFields(table.custom_fields) : [];
		const configuredFilterFields = table?.relation_filter_fields;
		const fields = table ? resolveRelationFilterFields(searchFields, configuredFilterFields) : null;
		const requestId = ++requestSequence;

		searchContext = null;
		if (!isOpen) {
			loading = false;
			return;
		}

		if (!tableUuid || !table || !fields) {
			records = [];
			offset = 0;
			total = 0;
			loading = false;
			searchError = 'La table liée est introuvable.';
			return;
		}

		searchContext = { tableUuid, fields, search, requestId };
		records = [];
		offset = 0;
		total = 0;
		searchError = '';

		const timeout = setTimeout(
			() => {
				void loadRecords(tableUuid, fields, search, 0, requestId);
			},
			search ? 250 : 0
		);

		return () => clearTimeout(timeout);
	});

	function loadMore() {
		const context = searchContext;
		if (!context || loading || !hasMore) return;
		void loadRecords(context.tableUuid, context.fields, context.search, offset, context.requestId);
	}

	function handleResultsScroll(event: Event) {
		const container = event.currentTarget;
		if (!(container instanceof HTMLElement)) return;
		if (container.scrollHeight - container.scrollTop - container.clientHeight < 32) loadMore();
	}

	function isSelected(record: RelationRecord) {
		return selectedRecordIds.some((id) => String(id) === String(record.id));
	}
</script>

<div class="px-1 pb-1">
	<div
		class="flex h-8 items-center gap-2 rounded-md border border-input bg-background px-2 shadow-xs transition-colors focus-within:border-ring focus-within:ring-3 focus-within:ring-ring/50"
	>
		<Search class="size-3 shrink-0 text-muted-foreground/60" aria-hidden="true" />
		<Input
			type="text"
			value={query}
			oninput={(event) => (query = event.currentTarget.value)}
			onkeydown={(event) => event.stopPropagation()}
			placeholder="Rechercher une entrée..."
			class="h-full border-0 bg-transparent px-0 py-0 text-sm shadow-none focus-visible:border-0 focus-visible:ring-0"
			aria-label="Rechercher une entrée liée"
		/>
		{#if query}
			<Button
				variant="ghost"
				size="icon-xs"
				class="size-5 text-muted-foreground"
				aria-label="Effacer la recherche"
				onclick={() => (query = '')}
			>
				<X class="size-3" />
			</Button>
		{/if}
	</div>
</div>

<DropdownMenu.Item onclick={onOpenAdvancedPicker}>
	<Filter class="size-3 text-muted-foreground/70" aria-hidden="true" />
	Parcourir avec des filtres avancés
</DropdownMenu.Item>
<DropdownMenu.Separator />

{#if !required && (!multiple || selectedRecordIds.length > 0)}
	<DropdownMenu.Item onclick={onClear}>
		<X class="size-3 text-muted-foreground/60" aria-hidden="true" />
		{multiple ? 'Effacer les relations' : 'Aucune relation'}
	</DropdownMenu.Item>
	<DropdownMenu.Separator />
{/if}

{#if selectedRecordError}
	<p class="px-2 py-1 text-xs text-destructive" role="alert">{selectedRecordError}</p>
{/if}
{#if searchError}
	<p class="px-2 py-2 text-xs text-destructive" role="alert">{searchError}</p>
{/if}

{#if loading && records.length === 0}
	<div class="flex items-center gap-2 px-2 py-2 text-xs text-muted-foreground" role="status">
		<LoaderCircle class="size-3 animate-spin text-muted-foreground/70" aria-hidden="true" />
		Recherche...
	</div>
{:else if records.length === 0}
	<p class="px-2 py-2 text-xs text-muted-foreground">
		{query ? 'Aucune entrée trouvée.' : 'Aucune entrée disponible.'}
	</p>
{:else}
	<div class="max-h-64 overflow-y-auto" onscroll={handleResultsScroll}>
		<div class="space-y-1 px-1">
			{#each records as record (String(record.id))}
				{#if multiple}
					<DropdownMenu.CheckboxItem
						checked={isSelected(record)}
						onCheckedChange={() => onSelect(record)}
						closeOnSelect={false}
					>
						<CustomTableRecordCard tableUuid={targetTableUuid} {record} showChevron={false} />
					</DropdownMenu.CheckboxItem>
				{:else}
					<CustomTableRecordCard
						tableUuid={targetTableUuid}
						{record}
						variant="ghost"
						asButton
						showChevron={false}
						selected={isSelected(record)}
						onSelect={() => onSelect(record)}
					/>
				{/if}
			{/each}
		</div>
		{#if loading}
			<div
				class="flex items-center justify-center gap-2 px-2 py-2 text-xs text-muted-foreground"
				role="status"
			>
				<LoaderCircle class="size-3 animate-spin text-muted-foreground/70" aria-hidden="true" />
				Chargement...
			</div>
		{:else if hasMore}
			<Button
				variant="ghost"
				size="xs"
				class="w-full text-xs text-muted-foreground"
				onclick={loadMore}
			>
				Charger plus
			</Button>
		{/if}
	</div>
{/if}
