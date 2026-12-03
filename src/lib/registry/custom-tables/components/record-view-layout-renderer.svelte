<script lang="ts">
	import { customTableFieldTypes } from '../../custom-table-fields/custom-table-field-types-registry';
	import type { CustomTableField } from '../../custom-table-fields/custom-table-field-type';
	import type { CustomTableRecord, ViewLayoutComponent } from './record-view-types';
	import RecordViewLayoutRenderer from './record-view-layout-renderer.svelte';
	import { put } from '#lib/api.js';

	let {
		components,
		fields,
		record
	}: {
		components: ViewLayoutComponent[];
		fields: CustomTableField[];
		record: CustomTableRecord;
	} = $props();

	function optionLabel(field: CustomTableField, value: unknown) {
		const options = field.props?.options;
		if (!Array.isArray(options)) return String(value ?? '');

		const option = options.find((candidate) => {
			if (typeof candidate === 'string') return candidate === value;
			return (
				typeof candidate === 'object' &&
				candidate !== null &&
				'value' in candidate &&
				(candidate.value === value || String(candidate.value) === String(value))
			);
		});

		if (typeof option === 'string') return option;
		if (
			typeof option === 'object' &&
			option !== null &&
			'label' in option &&
			typeof option.label === 'string'
		) {
			return option.label;
		}
		return String(value ?? '');
	}
</script>

{#each components as component, index (`${component.type}-${'field_uuid' in component ? component.field_uuid : index}-${index}`)}
	{#if component.type === 'field_value'}
		{@const field = fields.find((candidate) => candidate.uuid === component.field_uuid)}
		{@const DisplayComponent = field
			? customTableFieldTypes.get(field.field_type)?.DisplayComponent
			: null}
		{#if field}
			<div
				class="grid gap-1 border-b border-border/70 pb-3 sm:grid-cols-[minmax(9rem,0.32fr)_1fr] sm:gap-4"
			>
				<div class="text-sm font-medium text-muted-foreground">{field.name}</div>
				<div class="min-w-0 text-sm">
					{#if DisplayComponent}
						<DisplayComponent
							value={record.values[field.normalized_name]}
							config={field.props ?? {}}
						/>
					{:else}
						<span class="text-muted-foreground">Type de champ indisponible</span>
					{/if}
				</div>
			</div>
		{/if}
	{:else if component.type === 'block_2' || component.type === 'block_3'}
		<div class="grid gap-3 {component.type === 'block_2' ? 'sm:grid-cols-2' : 'sm:grid-cols-3'}">
			<RecordViewLayoutRenderer components={component.children} {fields} {record} />
		</div>
	{:else if component.type === 'select_steps'}
		{@const field = fields.find((candidate) => candidate.uuid === component.field_uuid)}
		{@const DisplayComponent = field
			? customTableFieldTypes.get(field.field_type)?.DisplayComponent
			: null}
		{@const currentValue = field ? record.values[field.normalized_name] : undefined}
		{@const currentIndex = component.order.findIndex(
			(value) => String(value) === String(currentValue)
		)}
		{#if field}
			<div class="space-y-2 border-b border-border/70 pb-3">
				<div class="text-sm font-medium text-muted-foreground">{field.name}</div>
				<div class="flex overflow-clip rounded-lg border text-sm">
					{#each component.order as value, stepIndex (String(value))}
						<div
							onclick={async () => {
								// faire une requete pour mettre à jour la valeur du champ dans l'enregistrement
								await put(`/custom-tables/${encodeURIComponent(record.table_uuid)}/records/${encodeURIComponent(record.id)}`, {
									[field.normalized_name]: value
								});
								record.values[field.normalized_name] = value;
								record = { ...record };
							}}
							class="flex flex-1 cursor-pointer w-full shrink-0 py-1 px-2 {stepIndex === currentIndex
								? 'border-primary bg-primary text-primary-foreground rounded-tr-lg rounded-br-lg'
								: stepIndex < currentIndex
									? 'border-primary/40 bg-primary/10 text-foreground'
									: 'border-border text-muted-foreground'}"
						>
							{optionLabel(field, value)}
						</div>
					{/each}
				</div>
			</div>
		{/if}
	{/if}
{/each}
