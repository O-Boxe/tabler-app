<script>
	import { get } from '#lib/api.js';
	import { customTableFieldTypes } from '#lib/registry/custom-table-fields/custom-table-field-types-registry.ts';
	import CustomTableRecordDetailDialog from '#lib/registry/custom-tables/components/custom-table-record-detail-dialog.svelte';
	import { onMount } from 'svelte';

	let { ctx = $bindable(null), rows = $bindable(null), edited = $bindable({}) } = $props();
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

<div class="h-dvh min-h-max">
	{#if rows}
		{#each rows as row}
			<div class="flex border-b min-w-max">
				{#each ctx.table.custom_fields as field}
					{@const fieldType = customTableFieldTypes.get(field.field_type)}
					{#if fieldType && (fieldType.DisplayComponent || fieldType.InputComponent)}
						{@const fieldValue = Object.hasOwn(edited[row.id] ?? {}, field.normalized_name)
							? edited[row.id][field.normalized_name]
							: row.values[field.normalized_name]}
						<div
							style="--width:{field.width ?? 100}px; "
							class="w-(--width) {Object.keys(edited[row.id] ?? {}).includes(field.normalized_name)
								? 'border border-orange-500/50 bg-orange-500/50'
								: ''} shrink-0 border-e border-border text-ellipsis whitespace-nowrap"
						>
							{#if field.field_type === 'id'}
								{@const DisplayComponent = fieldType.DisplayComponent}
								<button
									type="button"
									class="block w-full min-h-full cursor-pointer text-left hover:bg-muted/50 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
									aria-label={`Ouvrir l'entrée ${row.id}`}
									onclick={() => openRecordDetails(row.id)}
								>
									{#if DisplayComponent}
										<DisplayComponent config={field.props ?? {}} value={fieldValue} />
									{/if}
								</button>
							{:else}
								<svelte:component
									this={fieldType.InputComponent ?? fieldType.DisplayComponent}
									config={field.props}
									value={fieldValue}
									required={field.is_required}
									onChange={(newValue) => {
										handleChange(row.id, field, newValue);
									}}
								></svelte:component>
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
