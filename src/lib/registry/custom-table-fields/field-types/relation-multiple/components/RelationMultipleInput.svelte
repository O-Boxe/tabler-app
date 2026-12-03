<script lang="ts">
	import { ChevronDown } from '@lucide/svelte';
	import { getContext } from 'svelte';
	import Button from '#lib/components/ui/button/button.svelte';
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
		required = false
	}: {
		value: RelationMultipleFieldValue | null;
		config: RelationMultipleFieldConfig;
		onChange: (value: RelationMultipleFieldValue) => void;
		required?: boolean;
	} = $props();

	const relationPicker = getContext<RelationPickerContext | undefined>(RELATION_PICKER_CONTEXT);
	const tables = customTables.selectAll();
	const relatedTable = $derived($tables.find((table) => table.uuid === config.table_uuid));
	const selectedIds = $derived((value ?? []).filter(isRelationRecordId));

	let open = $state(false);
	let pickerOpen = $state(false);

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
				tableUuid: config.table_uuid,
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
	<RelationMultipleLineInput {value} {config} {onChange} {required} />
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
						disabled={!config.table_uuid}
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
				<RelationRecordDropdownContent
					{open}
					{config}
					selectedRecordIds={selectedIds}
					multiple
					{required}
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
			multiple
			{required}
			selectedRecordIds={[...selectedIds]}
			onSelect={selectRecord}
		/>
	{/if}
{/if}
