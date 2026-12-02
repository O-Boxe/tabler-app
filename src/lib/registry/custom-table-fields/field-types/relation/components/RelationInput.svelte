<script lang="ts">
	import { getContext } from 'svelte';
	import { Filter, LoaderCircle, Search, X } from '@lucide/svelte';
	import Button from '#lib/components/ui/button/button.svelte';
	import * as DropdownMenu from '#lib/components/ui/dropdown-menu/index.js';
	import { Input } from '#lib/components/ui/input/index.js';
	import { get } from '#lib/api.js';
	import { customTables } from '#lib/registry/custom-tables/custom-tables-registry.ts';
	import CustomTableRecordCard from '#lib/registry/custom-tables/components/custom-table-record-card.svelte';
	import { resolveRelationFilterFields } from '../relation-filter-fields';
	import RelationRecordPickerDialog from './RelationRecordPickerDialog.svelte';
	import {
		RELATION_PICKER_CONTEXT,
		type RelationPickerContext,
		type RelationRecord
	} from './relation-picker-context';
	import type { RelationFieldConfig, RelationFieldValue } from '../types';

	type SearchField = {
		uuid: string;
		field_type: string;
		normalized_name: string;
		props?: Record<string, unknown>;
	};

	let {
		value,
		config,
		onChange,
		required = false
	}: {
		value: RelationFieldValue;
		config: RelationFieldConfig;
		onChange: (value: RelationFieldValue) => void;
		required?: boolean;
	} = $props();

	const relationPicker = getContext<RelationPickerContext | undefined>(RELATION_PICKER_CONTEXT);
	const tables = customTables.selectAll();
	const relatedTable = $derived($tables.find((table) => table.uuid === config.table_uuid));

	let open = $state(false);
	let pickerOpen = $state(false);
	let query = $state('');
	let records = $state<RelationRecord[]>([]);
	let selectedRecord = $state<RelationRecord | null>(null);
	let loading = $state(false);
	let searchError = $state('');
	let selectedRecordError = $state('');
	let requestSequence = 0;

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
				case 'multiselect':
					for (const option of optionValuesMatching(field, search)) {
						clauses.push({ [name]: { contains: option } });
					}
					break;
				case 'date':
					if (/^\d{4}-\d{2}-\d{2}$/.test(search)) {
						clauses.push({ [name]: { eq: search } });
					}
					break;
				case 'datetime':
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
					break;
			}
		}

		return clauses;
	}

	async function searchRecords(
		tableUuid: string,
		fields: SearchField[],
		search: string,
		requestId: number
	) {
		loading = true;
		searchError = '';

		try {
			const params: Record<string, string | number> = { limit: 20 };

			if (search) {
				const clauses = buildDirectSearchFilters(fields, search);
				if (clauses.length === 0) {
					records = [];
					return;
				}
				params['$filters'] = JSON.stringify({ $or: clauses });
			}

			const response: unknown = await get(`/custom-tables/${tableUuid}/records`, { params });
			if (!isObject(response) || !Array.isArray(response.records)) {
				throw new Error('La réponse de recherche est invalide.');
			}

			const resultRecords = response.records;
			if (!resultRecords.every(isRelationRecord)) {
				throw new Error('La réponse contient des entrées invalides.');
			}

			if (requestId === requestSequence) records = resultRecords;
		} catch (error) {
			if (requestId === requestSequence) {
				records = [];
				searchError = errorMessage(error, 'Impossible de rechercher les entrées.');
			}
		} finally {
			if (requestId === requestSequence) loading = false;
		}
	}

	$effect(() => {
		const isOpen = open;
		const search = query.trim();
		const tableUuid = config.table_uuid;
		const table = relatedTable;
		const searchFields = table ? getSearchFields(table.custom_fields) : [];
		const configuredFilterFields = table?.relation_filter_fields;
		const fields = table ? resolveRelationFilterFields(searchFields, configuredFilterFields) : null;
		const requestId = ++requestSequence;

		if (!isOpen) return;
		if (!tableUuid || !table || !fields) {
			records = [];
			loading = false;
			searchError = 'La table liée est introuvable.';
			return;
		}

		const timeout = setTimeout(
			() => {
				void searchRecords(tableUuid, fields, search, requestId);
			},
			search ? 250 : 0
		);

		return () => clearTimeout(timeout);
	});

	$effect(() => {
		const selectedValue = value;
		const tableUuid = config.table_uuid;
		const matchingRecord = records.find((record) => String(record.id) === String(selectedValue));

		if (selectedValue == null || !tableUuid) {
			selectedRecord = null;
			selectedRecordError = '';
			return;
		}

		if (matchingRecord) {
			selectedRecord = matchingRecord;
			selectedRecordError = '';
			return;
		}

		if (
			selectedRecord &&
			String(selectedRecord.id) === String(selectedValue) &&
			selectedRecord.table_uuid === tableUuid
		) {
			return;
		}

		let cancelled = false;
		get(
			`/custom-tables/${encodeURIComponent(tableUuid)}/records/${encodeURIComponent(String(selectedValue))}`
		)
			.then((record: unknown) => {
				if (cancelled) return;
				if (!isRelationRecord(record)) throw new Error('L’entrée liée est invalide.');
				selectedRecord = record;
				selectedRecordError = '';
			})
			.catch((error: unknown) => {
				if (!cancelled) {
					selectedRecord = null;
					selectedRecordError = errorMessage(error, 'Impossible de charger l’entrée liée.');
				}
			});

		return () => {
			cancelled = true;
		};
	});

	function selectRecord(record: RelationRecord) {
		selectedRecord = record;
		selectedRecordError = '';
		onChange(record.id);
		open = false;
	}

	function clearSelection() {
		selectedRecord = null;
		onChange(null);
	}

	function openAdvancedPicker() {
		open = false;
		if (relationPicker) {
			relationPicker.openPicker({ tableUuid: config.table_uuid, onSelect: selectRecord });
			return;
		}
		pickerOpen = true;
	}

	const matchingSelectedRecord = $derived(
		selectedRecord &&
			selectedRecord.table_uuid === config.table_uuid &&
			String(selectedRecord.id) === String(value)
			? selectedRecord
			: null
	);
	const selectedLabel = $derived(value == null ? '' : `Entrée #${value}`);
</script>

<DropdownMenu.Root bind:open>
	<DropdownMenu.Trigger>
		{#snippet child({ props })}
			<CustomTableRecordCard
				tableUuid={config.table_uuid}
				record={matchingSelectedRecord}
				asButton
				triggerProps={props}
				placeholder={selectedLabel ||
					`Choisir ${relatedTable?.singular_name?.toLocaleLowerCase() ?? 'une entrée'}`}
				ariaLabel={matchingSelectedRecord ? undefined : selectedLabel || 'Choisir une entrée liée'}
				disabled={!config.table_uuid}
				{required}
			/>
		{/snippet}
	</DropdownMenu.Trigger>
	<DropdownMenu.Content align="start" class="w-72">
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

		<DropdownMenu.Item onclick={openAdvancedPicker}>
			<Filter class="size-3 text-muted-foreground/70" aria-hidden="true" />
			Parcourir avec des filtres avancés
		</DropdownMenu.Item>
		<DropdownMenu.Separator />

		{#if !required}
			<DropdownMenu.Item onclick={clearSelection}>
				<X class="size-3 text-muted-foreground/60" aria-hidden="true" />
				Aucune relation
			</DropdownMenu.Item>
			<DropdownMenu.Separator />
		{/if}

		{#if selectedRecordError}
			<p class="px-2 py-1 text-xs text-destructive" role="alert">{selectedRecordError}</p>
		{/if}
		{#if searchError}
			<p class="px-2 py-2 text-xs text-destructive" role="alert">{searchError}</p>
		{:else if loading}
			<div class="flex items-center gap-2 px-2 py-2 text-xs text-muted-foreground" role="status">
				<LoaderCircle class="size-3 animate-spin text-muted-foreground/70" aria-hidden="true" />
				Recherche...
			</div>
		{:else if records.length === 0}
			<p class="px-2 py-2 text-xs text-muted-foreground">
				{query ? 'Aucune entrée trouvée.' : 'Aucune entrée disponible.'}
			</p>
		{:else}
			<div class="space-y-1 px-1">
				{#each records as record (String(record.id))}
					<CustomTableRecordCard
						tableUuid={config.table_uuid}
						{record}
						asButton
						showChevron={false}
						selected={String(value) === String(record.id)}
						onSelect={() => selectRecord(record)}
					/>
				{/each}
			</div>
		{/if}
	</DropdownMenu.Content>
</DropdownMenu.Root>

{#if !relationPicker}
	{#if pickerOpen}
		<RelationRecordPickerDialog
			bind:open={pickerOpen}
			tableUuid={config.table_uuid}
			onSelect={selectRecord}
		/>
	{/if}
{/if}
