<script lang="ts">
	import { customTableFieldTypes } from '../../../../custom-table-fields/custom-table-field-types-registry';
	import type { RecordViewComponentProps } from '../types';

	let { component, fields, record }: RecordViewComponentProps = $props();
	let field = $derived(
		component.type === 'field_value'
			? fields.find((candidate) => candidate.uuid === component.field_uuid)
			: undefined
	);
	let DisplayComponent = $derived(
		field ? customTableFieldTypes.get(field.field_type)?.DisplayComponent : null
	);
</script>

{#if component.type === 'field_value' && field}
	<div
		class="grid gap-1 border-b border-border/70 pb-3 sm:grid-cols-[minmax(9rem,0.32fr)_1fr] sm:gap-4"
	>
		<div class="text-sm font-medium text-muted-foreground">{field.name}</div>
		<div class="min-w-0 text-sm">
			{#if DisplayComponent}
				<DisplayComponent value={record.values[field.normalized_name]} config={field.props ?? {}} />
			{:else}
				<span class="text-muted-foreground">Type de champ indisponible</span>
			{/if}
		</div>
	</div>
{/if}
