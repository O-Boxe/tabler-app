<script lang="ts">
	import { customTables } from '#lib/registry/custom-tables/custom-tables-registry.ts';
	import RelationDisplay from '../../relation/components/RelationDisplay.svelte';
	import type { RelationMultipleFieldConfig, RelationMultipleFieldValue } from '../types';

	let {
		value,
		config
	}: {
		value: RelationMultipleFieldValue | null;
		config: RelationMultipleFieldConfig;
	} = $props();

	const tables = customTables.selectAll();
	const relatedTable = $derived($tables.find((table) => table.uuid === config.table_uuid));
	const headerField = $derived(
		relatedTable?.custom_fields.find(
			(field) => field.uuid === config.line_management?.header_field_uuid
		)
	);
</script>

{#if value && value.length > 0}
	<div class="flex min-w-0 flex-wrap gap-1">
		{#each value as entry, index (`${typeof entry === 'object' ? (entry.id ?? `new-${index}`) : entry}`)}
			{@const recordId = typeof entry === 'object' ? entry.id : entry}
			{@const line = typeof entry === 'object' ? entry : null}
			{#if recordId != null}
				<RelationDisplay value={recordId} {config} />
			{:else}
				<span class="text-xs text-muted-foreground">
					{headerField
						? String(line?.[headerField.normalized_name] ?? 'Nouvelle ligne')
						: 'Nouvelle ligne'}
				</span>
			{/if}
		{/each}
	</div>
{/if}
