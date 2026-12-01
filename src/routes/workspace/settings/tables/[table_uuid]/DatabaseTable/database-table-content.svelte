<script>
	import { get } from '#lib/api.js';
	import { customTableFieldTypes } from '#lib/registry/custom-table-fields/custom-table-field-types-registry.ts';
	import { onMount } from 'svelte';

	let { ctx = $bindable(null), rows = $bindable(null), edited = $bindable({}) } = $props();

	function handleChange(rowId, field, value) {
		// si la valeur st la meme que dans row on retire de edited
		const targetRow = rows.find(r=>r.id === rowId)
		if (!targetRow) return

		const actualValue = targetRow.values[field.normalized_name]

		if (actualValue === value || (actualValue === null && value === '')) {
			// retirer de edited[rowId][field.normalized_name] si la valeur est la meme que dans row
			if (edited[rowId] && Object.hasOwn(edited[rowId], field.normalized_name)) {
				delete edited[rowId][field.normalized_name];
			}
			return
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
			<div class="flex border-b">
				{#each ctx.table.custom_fields as field}
					{@const fieldType = customTableFieldTypes.get(field.field_type)}
					{#if fieldType && (fieldType.DisplayComponent || fieldType.InputComponent)}
						{@const fieldValue = Object.hasOwn(edited[row.id] ?? {}, field.normalized_name)
							? edited[row.id][field.normalized_name]
							: row.values[field.normalized_name]}
						<div
							style="--width:{field.width ?? 100}px; "
							class="w-(--width) {Object.keys(edited[row.id] ?? {}).includes(field.normalized_name) ? 'border border-orange-500/50 bg-orange-500/50' : ''} shrink-0 border-e border-border text-ellipsis whitespace-nowrap"
						>
							<svelte:component
								this={fieldType.InputComponent ?? fieldType.DisplayComponent}
								config={field.props}
								value={fieldValue}
								required={field.is_required}
								onChange={(newValue) => {
									handleChange(row.id, field, newValue);
								}}
							></svelte:component>
						</div>
					{/if}
				{/each}
			</div>
		{/each}
	{/if}
</div>
