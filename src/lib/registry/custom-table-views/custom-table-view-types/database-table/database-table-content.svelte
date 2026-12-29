<script>
	import { get } from '#lib/api.js';
	import { resolveCalculationValues } from '#lib/registry/custom-table-fields/field-types/calculation/calculation-resolution';
	import { customTableFieldTypes } from '#lib/registry/custom-table-fields/custom-table-field-types-registry.ts';
	import CustomTableRecordDetailDialog from '#lib/registry/custom-tables/components/custom-table-record-detail-dialog.svelte';
	import { getLineManagementMinimumWidth } from '#lib/registry/custom-table-fields/field-types/relation-multiple/line-management-width';
	import { onMount } from 'svelte';
	import FieldInput from '#lib/registry/custom-table-fields/components/field-input.svelte';

	let {
		ctx = $bindable(null),
		rows = $bindable(null),
		edited = $bindable({}),
		columnWidths = $bindable({})
	} = $props();
	let detailOpen = $state(false);
	let selectedRecordId = $state(null);

	function openRecordDetails(recordId) {
		selectedRecordId = recordId;
		detailOpen = true;
	}

	function handleChange(rowId, field, value) {
		// si la valeur st la meme que dans row on retire de edited
		const targetRow = rows.find((r) => r.id === rowId);
		if (!targetRow) return;

		const actualValue = targetRow.values[field.normalized_name];

		if (actualValue === value || (actualValue === null && value === '')) {
			// retirer de edited[rowId][field.normalized_name] si la valeur est la meme que dans row
			if (edited[rowId] && Object.hasOwn(edited[rowId], field.normalized_name)) {
				delete edited[rowId][field.normalized_name];
			}
			return;
		}

		if (!edited[rowId]) {
			edited[rowId] = {};
		}

		edited[rowId][field.normalized_name] = value;
	}
</script>

<div class="h-max min-h-dvh shrink-0">
	{#if rows}
		{#each rows as row (String(row.id))}
			{@const editedValues = edited[row.id] ?? {}}
			{@const calculationResolution = resolveCalculationValues(ctx.table.custom_fields, {
				...row.values,
				...editedValues
			})}
			<div class="flex min-w-max border-b">
				{#each ctx.table.custom_fields as field (field.uuid)}
					{@const fieldType = customTableFieldTypes.get(field.field_type)}
					{#if fieldType && (fieldType.DisplayComponent || fieldType.InputComponent)}
						{@const width = columnWidths[field.uuid] ?? field.width ?? 100}
						{@const fieldValue =
							field.field_type === 'calculation'
								? calculationResolution.values[field.normalized_name]
								: Object.hasOwn(editedValues, field.normalized_name)
									? editedValues[field.normalized_name]
									: row.values[field.normalized_name]}
						<div
							style="--width:{width}px; "
							class="w-(--width) {Object.keys(editedValues).includes(field.normalized_name)
								? 'border border-orange-500/50 bg-orange-500/50'
								: ''} shrink-0 border-e border-border text-ellipsis whitespace-nowrap"
						>
							{#if field.field_type === 'id'}
								{@const DisplayComponent = fieldType.DisplayComponent}
								<button
									type="button"
									class="block min-h-full w-full cursor-pointer text-left hover:bg-muted/50 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
									aria-label={`Ouvrir l'entrée ${row.id}`}
									onclick={() => openRecordDetails(row.id)}
								>
									{#if DisplayComponent}
										<DisplayComponent config={field.props ?? {}} value={fieldValue} />
									{/if}
								</button>
							{:else if field.field_type === 'calculation' && calculationResolution.errors[field.normalized_name]}
								<span
									class="px-1.5 py-1 text-xs text-destructive"
									title={calculationResolution.errors[field.normalized_name]}
									role="alert"
								>
									Erreur
								</span>
							{:else}
								{#if fieldType.InputComponent}
									<FieldInput
										{field}
										value={fieldValue}
										tableUuid={ctx.table.uuid}
										onChange={(newValue) => handleChange(row.id, field, newValue)}
									/>
								{:else if fieldType.DisplayComponent}
									<svelte:component
										this={fieldType.DisplayComponent}
										config={field.props ?? {}}
										value={fieldValue}
									/>
								{/if}
							{/if}
						</div>
					{/if}
				{/each}
			</div>
		{/each}
	{/if}
</div>

<CustomTableRecordDetailDialog
	bind:open={detailOpen}
	table={ctx.table}
	recordId={selectedRecordId}
/>
