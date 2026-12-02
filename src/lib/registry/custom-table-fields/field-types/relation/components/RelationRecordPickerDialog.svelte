<script lang="ts">
	import { untrack } from 'svelte';
	import { LoaderCircle, X } from '@lucide/svelte';
	import Button from '#lib/components/ui/button/button.svelte';
	import * as Dialog from '#lib/components/ui/dialog/index.js';
	import { get } from '#lib/api.js';
	import { customTables } from '#lib/registry/custom-tables/custom-tables-registry.ts';
	import AdvancedFilter from '#lib/registry/custom-tables/components/advanced-filter.svelte';
	import type { CustomTableField } from '../../../custom-table-field-type';
	import type { ApiFilter } from '#lib/registry/custom-tables/components/advanced-filter-types.ts';
	import type { RelationRecord } from './relation-picker-context';
	import { toggleRelationRecordId } from '../types';

	let {
		open = $bindable(false),
		tableUuid,
		onSelect,
		multiple = false,
		required = false,
		selectedRecordIds: initialSelectedRecordIds = []
	}: {
		open?: boolean;
		tableUuid: string;
		onSelect: (record: RelationRecord) => void;
		multiple?: boolean;
		required?: boolean;
		selectedRecordIds?: (string | number)[];
	} = $props();

	const tables = customTables.selectAll();
	const table = $derived($tables.find((candidate) => candidate.uuid === tableUuid));
	const fields = $derived(table?.custom_fields ?? []);

	let draftFilter = $state<ApiFilter>(null);
	let appliedFilter = $state<ApiFilter>(null);
	let records = $state<RelationRecord[]>([]);
	let offset = $state(0);
	let total = $state(0);
	let loading = $state(false);
	let error = $state('');
	let selectedIds = $state<(string | number)[]>([]);
	let requestSequence = 0;
	const pageSize = 20;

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

	function errorMessage(error: unknown) {
		if (error instanceof Error && error.message) return error.message;
		if (isObject(error) && isObject(error.response) && isObject(error.response.data)) {
			const message = error.response.data.error;
			if (typeof message === 'string') return message;
		}
		return 'Impossible de charger les entrées liées.';
	}

	async function loadRecords(
		requestTableUuid: string,
		filter: ApiFilter,
		requestOffset: number,
		requestId: number
	) {
		const params: Record<string, string | number> = {
			offset: requestOffset,
			limit: pageSize
		};
		if (filter) params['$filters'] = JSON.stringify(filter);

		try {
			const response: unknown = await get(
				`/custom-tables/${encodeURIComponent(requestTableUuid)}/records`,
				{ params }
			);
			if (
				!isObject(response) ||
				!Array.isArray(response.records) ||
				typeof response.total !== 'number' ||
				!response.records.every(isRelationRecord)
			) {
				throw new Error('La réponse des entrées liées est invalide.');
			}

			if (requestId === requestSequence) {
				records = response.records;
				total = response.total;
			}
		} catch (loadError) {
			if (requestId === requestSequence) {
				records = [];
				total = 0;
				error = errorMessage(loadError);
			}
		} finally {
			if (requestId === requestSequence) loading = false;
		}
	}

	$effect(() => {
		if (!open) return;
		tableUuid;
		draftFilter = null;
		appliedFilter = null;
		offset = 0;
		error = '';
		selectedIds = [...untrack(() => initialSelectedRecordIds)];
	});

	$effect(() => {
		const isOpen = open;
		const requestTableUuid = tableUuid;
		const relatedTable = table;
		const filter = appliedFilter;
		const requestOffset = offset;
		const requestId = ++requestSequence;

		if (!isOpen) return;
		if (!requestTableUuid || !relatedTable) {
			records = [];
			total = 0;
			loading = false;
			error = 'La table liée est introuvable.';
			return;
		}

		loading = true;
		error = '';
		void loadRecords(requestTableUuid, filter, requestOffset, requestId);
	});

	function applyFilter() {
		offset = 0;
		appliedFilter = draftFilter;
	}

	function resetFilter() {
		draftFilter = null;
		appliedFilter = null;
		offset = 0;
	}

	function optionLabel(field: CustomTableField, value: unknown) {
		const options = field.props?.options;
		if (!Array.isArray(options)) return String(value);

		const matchingOption = options.find((option) => {
			if (typeof option === 'string') return option === value;
			return isObject(option) && (option.value === value || String(option.value) === String(value));
		});

		if (typeof matchingOption === 'string') return matchingOption;
		if (isObject(matchingOption) && typeof matchingOption.label === 'string') {
			return matchingOption.label;
		}
		return String(value);
	}

	function displayValue(field: CustomTableField, record: RelationRecord) {
		const value = record.values[field.normalized_name];
		if (value == null || value === '') return '—';
		if (field.field_type === 'boolean') return value === true ? 'Oui' : 'Non';
		if (Array.isArray(value)) return value.map((item) => optionLabel(field, item)).join(', ');
		if (field.field_type === 'select') return optionLabel(field, value);
		if (typeof value === 'object') return JSON.stringify(value);
		return String(value);
	}

	function isSelected(record: RelationRecord) {
		return selectedIds.some((id) => String(id) === String(record.id));
	}

	function selectRecord(record: RelationRecord) {
		if (!multiple) {
			onSelect(record);
			open = false;
			return;
		}

		const next = toggleRelationRecordId(selectedIds, record.id, required);
		if (!next) return;
		selectedIds = next;
		onSelect(record);
	}
</script>

<Dialog.Root bind:open>
	<Dialog.Content class="flex max-h-[90vh] flex-col overflow-hidden sm:max-w-6xl">
		<Dialog.Header>
			<Dialog.Title>
				{multiple ? 'Choisir des entrées' : 'Choisir une entrée'}{table
					? ` dans ${table.plural_name}`
					: ''}
			</Dialog.Title>
			<Dialog.Description>
				{multiple
					? 'Filtrez les entrées puis sélectionnez celles à associer.'
					: 'Filtrez les entrées puis sélectionnez celle à associer.'}
			</Dialog.Description>
		</Dialog.Header>

		<div class="min-h-0 space-y-3 overflow-y-auto">
			{#if multiple}
				<p class="text-xs text-muted-foreground" aria-live="polite">
					{selectedIds.length} entrée{selectedIds.length > 1 ? 's' : ''} sélectionnée{selectedIds.length >
					1
						? 's'
						: ''}
				</p>
			{/if}
			<div class="rounded-lg border border-border p-2">
				<AdvancedFilter
					{tableUuid}
					filter={draftFilter}
					onChange={(filter) => (draftFilter = filter)}
				/>
				<div class="mt-2 flex justify-end gap-2">
					<Button variant="ghost" size="xs" onclick={resetFilter}>
						<X class="size-3" />
						Effacer les filtres
					</Button>
					<Button size="xs" onclick={applyFilter}>Appliquer les filtres</Button>
				</div>
			</div>

			{#if error}
				<p class="text-sm text-destructive" role="alert">{error}</p>
			{:else}
				<div class="overflow-auto rounded-md border border-border">
					<table class="w-full min-w-max border-collapse text-left text-sm">
						<thead class="sticky top-0 z-10 bg-muted text-xs text-muted-foreground">
							<tr>
								{#each fields as field (field.uuid)}
									<th class="max-w-56 px-3 py-2 font-medium">{field.name}</th>
								{/each}
								<th class="sticky right-0 bg-muted px-3 py-2 text-right font-medium"> Action </th>
							</tr>
						</thead>
						<tbody>
							{#if loading}
								<tr>
									<td
										colspan={fields.length + 1}
										class="px-3 py-8 text-center text-muted-foreground"
									>
										<span class="inline-flex items-center gap-2">
											<LoaderCircle class="size-4 animate-spin" />
											Chargement des entrées...
										</span>
									</td>
								</tr>
							{:else if records.length === 0}
								<tr>
									<td
										colspan={fields.length + 1}
										class="px-3 py-8 text-center text-muted-foreground"
									>
										Aucune entrée ne correspond aux filtres.
									</td>
								</tr>
							{:else}
								{#each records as record (String(record.id))}
									<tr class="border-t border-border hover:bg-muted/40">
										{#each fields as field (field.uuid)}
											<td class="max-w-56 truncate px-3 py-2">
												{displayValue(field, record)}
											</td>
										{/each}
										<td
											class="sticky right-0 border-s border-border bg-background px-3 py-1.5 text-right"
										>
											<Button
												size="xs"
												variant={multiple && isSelected(record) ? 'secondary' : 'default'}
												aria-pressed={multiple ? isSelected(record) : undefined}
												onclick={() => selectRecord(record)}
											>
												{multiple ? (isSelected(record) ? 'Retirer' : 'Ajouter') : 'Sélectionner'}
											</Button>
										</td>
									</tr>
								{/each}
							{/if}
						</tbody>
					</table>
				</div>

				<div class="flex items-center justify-between text-xs text-muted-foreground">
					<span>
						{total === 0 ? 0 : offset + 1}–{Math.min(offset + pageSize, total)} sur {total}
					</span>
					<div class="flex gap-1">
						<Button
							variant="outline"
							size="xs"
							disabled={offset === 0 || loading}
							onclick={() => (offset = Math.max(0, offset - pageSize))}
						>
							Précédent
						</Button>
						<Button
							variant="outline"
							size="xs"
							disabled={loading || offset + pageSize >= total}
							onclick={() => (offset += pageSize)}
						>
							Suivant
						</Button>
					</div>
				</div>
			{/if}
		</div>
	</Dialog.Content>
</Dialog.Root>
