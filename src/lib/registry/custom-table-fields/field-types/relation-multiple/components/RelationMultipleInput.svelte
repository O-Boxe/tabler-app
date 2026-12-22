<script lang="ts">
	import { ChevronDown } from '@lucide/svelte';
	import { getContext } from 'svelte';
	import Button from '#lib/components/ui/button/button.svelte';
	import * as Dialog from '#lib/components/ui/dialog/index.js';
	import * as DropdownMenu from '#lib/components/ui/dropdown-menu/index.js';
	import { customTables } from '#lib/registry/custom-tables/custom-tables-registry.ts';
	import RelationMultipleLineInput from './RelationMultipleLineInput.svelte';
	import RelationRecordDropdownContent from '../../relation/components/RelationRecordDropdownContent.svelte';
	import RelationRecordPickerDialog from '../../relation/components/RelationRecordPickerDialog.svelte';
	import {
		RELATION_PICKER_CONTEXT,
		type RelationPickerContext,
		type RelationRecord
	} from '../../relation/components/relation-picker-context';
	import { toggleRelationRecordId, type RelationRecordId } from '../../relation/types';
	import type { RelationMultipleFieldConfig, RelationMultipleFieldValue } from '../types';

	let {
		value,
		config,
		onChange,
		required = false,
		table_uuid = null
	}: {
		value: RelationMultipleFieldValue | null;
		config: RelationMultipleFieldConfig;
		onChange: (value: RelationMultipleFieldValue | null) => void;
		required?: boolean;
		table_uuid?: string | null;
	} = $props();

	// si la valeur n est ni un array ni null il faut mettre a jour value
	if (value !== null && !Array.isArray(value)) {
		value = null;
		onChange(value);
	}

	const targetTableUuid = $derived(config.table_uuid ?? table_uuid);
	console.log(targetTableUuid);

	const relationPicker = getContext<RelationPickerContext | undefined>(RELATION_PICKER_CONTEXT);
	const tables = customTables.selectAll();
	const relatedTable = $derived($tables.find((table) => table.uuid === targetTableUuid));
	const selectedIds = $derived((value ?? []).filter(isRelationRecordId));
	const lineCount = $derived((value ?? []).length);

	let open = $state(false);
	let pickerOpen = $state(false);
	let lineEditorOpen = $state(false);

	function isRelationRecordId(value: unknown): value is RelationRecordId {
		return typeof value === 'string' || typeof value === 'number';
	}

	function selectRecord(record: RelationRecord) {
		const next = toggleRelationRecordId(selectedIds, record.id, required);
		if (next) onChange(next);
	}

	function clearSelection() {
		if (!required) onChange([]);
	}

	function openAdvancedPicker() {
		open = false;
		if (relationPicker) {
			relationPicker.openPicker({
				tableUuid: targetTableUuid,
				multiple: true,
				required,
				selectedRecordIds: [...selectedIds],
				onSelect: selectRecord
			});
			return;
		}
		pickerOpen = true;
	}
</script>

{#if config.line_management?.enabled}
	<Button
		type="button"
		variant="outline"
		size="xs"
		class="w-full min-w-0 justify-between"
		disabled={!targetTableUuid}
		aria-required={required}
		aria-haspopup="dialog"
		aria-label={lineCount > 0
			? `${lineCount} ligne(s) liée(s)`
			: `Modifier les lignes de ${relatedTable?.plural_name?.toLocaleLowerCase() ?? 'la table liée'}`}
		onclick={() => (lineEditorOpen = true)}
	>
		<span class="truncate">
			{lineCount > 0
				? `${lineCount} ligne${lineCount > 1 ? 's' : ''}`
				: `Modifier ${relatedTable?.plural_name?.toLocaleLowerCase() ?? 'les lignes'}`}
		</span>
		<ChevronDown class="size-3 shrink-0" />
	</Button>

	<Dialog.Root bind:open={lineEditorOpen}>
		<Dialog.Content class="flex max-h-[90vh] flex-col overflow-hidden sm:max-w-6xl">
			<Dialog.Header>
				<Dialog.Title>Modifier les lignes</Dialog.Title>
				<Dialog.Description>{relatedTable?.plural_name}</Dialog.Description>
			</Dialog.Header>
			<div class="min-h-0 flex-1 overflow-auto">
				<RelationMultipleLineInput {value} {config} {onChange} {required} />
			</div>
		</Dialog.Content>
	</Dialog.Root>
{:else}
	<div class="flex min-w-0 items-center gap-1 p-1">
		<DropdownMenu.Root bind:open>
			<DropdownMenu.Trigger>
				{#snippet child({ props })}
					<Button
						{...props}
						variant="outline"
						size="xs"
						class="w-full min-w-0 justify-between"
						disabled={!targetTableUuid}
						aria-required={required}
						aria-label={selectedIds.length > 0
							? `${selectedIds.length} entrée(s) liée(s) sélectionnée(s)`
							: 'Choisir des entrées liées'}
					>
						<span class="truncate">
							{selectedIds.length > 0
								? `${selectedIds.length} entrée${selectedIds.length > 1 ? 's' : ''} sélectionnée${selectedIds.length > 1 ? 's' : ''}`
								: `Choisir ${relatedTable?.plural_name?.toLocaleLowerCase() ?? 'des entrées'}`}
						</span>
						<ChevronDown class="size-3 shrink-0" />
					</Button>
				{/snippet}
			</DropdownMenu.Trigger>
			<DropdownMenu.Content align="start" class="w-72">
				{#if targetTableUuid}
					<RelationRecordDropdownContent
						{open}
						{config}
                        table_uuid={targetTableUuid}
						selectedRecordIds={selectedIds}
						multiple
						{required}
						onSelect={selectRecord}
						onClear={clearSelection}
						onOpenAdvancedPicker={openAdvancedPicker}
					/>
				{/if}
			</DropdownMenu.Content>
		</DropdownMenu.Root>
	</div>

	{#if !relationPicker && pickerOpen}
		<RelationRecordPickerDialog
			bind:open={pickerOpen}
			tableUuid={targetTableUuid}
			multiple
			{required}
			selectedRecordIds={[...selectedIds]}
			onSelect={selectRecord}
		/>
	{/if}
{/if}
