<script>
	import { get } from '#lib/api.js';
	import { customTableFieldTypes } from '#lib/registry/custom-table-fields/custom-table-field-types-registry.ts';
	import { onMount } from 'svelte';

	let { ctx = $bindable(null), rows = $bindable(null) } = $props();
</script>

<div class="h-dvh">
	{#if rows}
		{#each rows as row}
			<div class="flex border-b">
				{#each ctx.table.custom_fields as field}
					{@const fieldType = customTableFieldTypes.get(field.field_type)}
					{#if fieldType && fieldType.DisplayComponent}
						<div
							style="--width:{field.width ?? 100}px; "
							class="w-(--width) shrink-0 border-e border-border text-ellipsis whitespace-nowrap overflow-hidden"
						>
							<svelte:component
								this={fieldType.DisplayComponent}
								config={field.props}
								value={row.values[field.normalized_name]}
							></svelte:component>
						</div>
					{/if}
				{/each}
			</div>
		{/each}
	{/if}
</div>
