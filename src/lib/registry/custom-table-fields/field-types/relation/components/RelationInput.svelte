<script lang="ts">
	import { getContext } from 'svelte';
	import Button from '#lib/components/ui/button/button.svelte';
	import * as DropdownMenu from '#lib/components/ui/dropdown-menu/index.js';
	import { get } from '#lib/api.js';
	import CustomTableRecordCard from '#lib/registry/custom-tables/components/custom-table-record-card.svelte';
	import { customTables } from '#lib/registry/custom-tables/custom-tables-registry.ts';
	import RelationRecordDropdownContent from './RelationRecordDropdownContent.svelte';
	import RelationRecordPickerDialog from './RelationRecordPickerDialog.svelte';
	import {
		RELATION_PICKER_CONTEXT,
		type RelationPickerContext,
		type RelationRecord
	} from './relation-picker-context';
	import type { RelationFieldConfig, RelationFieldValue } from '../types';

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

    // si la valeur est un array on set a null
    if (Array.isArray(value)) {
        value = null
        onChange(value)
    }

	const relationPicker = getContext<RelationPickerContext | undefined>(RELATION_PICKER_CONTEXT);
	const tables = customTables.selectAll();
	const relatedTable = $derived($tables.find((table) => table.uuid === config.table_uuid));

	let open = $state(false);
	let pickerOpen = $state(false);
	let selectedRecord = $state<RelationRecord | null>(null);
	let selectedRecordError = $state('');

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
		if (typeof error === 'object' && error !== null && 'response' in error) {
			const response = error.response;
			if (
				typeof response === 'object' &&
				response !== null &&
				'data' in response &&
				typeof response.data === 'object' &&
				response.data !== null &&
				'error' in response.data &&
				typeof response.data.error === 'string'
			) {
				return response.data.error;
			}
		}
		return 'Impossible de charger l’entrée liée.';
	}

	$effect(() => {
		const selectedValue = value;
		const tableUuid = config.table_uuid;

		if (selectedValue == null || !tableUuid) {
			selectedRecord = null;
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
					selectedRecordError = errorMessage(error);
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

<div class="flex min-w-0 items-center gap-1 p-1">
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
					ariaLabel={matchingSelectedRecord
						? undefined
						: selectedLabel || 'Choisir une entrée liée'}
					disabled={!config.table_uuid}
					{required}
				/>
			{/snippet}
		</DropdownMenu.Trigger>
		<DropdownMenu.Content align="start" class="w-72">
			<RelationRecordDropdownContent
				{open}
				{config}
				selectedRecordIds={value == null ? [] : [value]}
				{required}
				{selectedRecordError}
				onSelect={selectRecord}
				onClear={clearSelection}
				onOpenAdvancedPicker={openAdvancedPicker}
			/>
		</DropdownMenu.Content>
	</DropdownMenu.Root>
</div>

{#if !relationPicker && pickerOpen}
	<RelationRecordPickerDialog
		bind:open={pickerOpen}
		tableUuid={config.table_uuid}
		onSelect={selectRecord}
	/>
{/if}
