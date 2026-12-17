<script lang="ts">
	import { put } from '#lib/api.js';
	import type { CustomTableField } from '../../../../custom-table-fields/custom-table-field-type';
	import type { RecordViewComponentProps } from '../types';

	let { component, fields, record }: RecordViewComponentProps = $props();
	let field = $derived(
		component.type === 'select_steps'
			? fields.find((candidate) => candidate.uuid === component.field_uuid)
			: undefined
	);
	let currentValue = $derived(field ? record.values[field.normalized_name] : undefined);
	let currentIndex = $derived(
		component.type === 'select_steps'
			? component.order.findIndex((value) => String(value) === String(currentValue))
			: -1
	);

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

	async function updateValue(field: CustomTableField, value: unknown) {
		await put(
			`/custom-tables/${encodeURIComponent(record.table_uuid)}/records/${encodeURIComponent(record.id)}`,
			{ [field.normalized_name]: value }
		);
		record.values[field.normalized_name] = value;
		record = { ...record };
	}
</script>

{#if component.type === 'select_steps' && field}
	<div class="space-y-2 border-b border-border/70 pb-3">
		<div class="text-sm font-medium text-muted-foreground">{field.name}</div>
		<div class="flex overflow-clip rounded-lg border text-sm">
			{#each component.order as value, stepIndex (String(value))}
				<button
					type="button"
					onclick={() => updateValue(field, value)}
					class="flex w-full flex-1 shrink-0 cursor-pointer px-2 py-1 text-left {stepIndex ===
					currentIndex
						? 'rounded-tr-lg rounded-br-lg border-primary bg-primary text-primary-foreground'
						: stepIndex < currentIndex
							? 'border-primary/40 bg-primary/10 text-foreground'
							: 'border-border text-muted-foreground'}"
				>
					{optionLabel(field, value)}
				</button>
			{/each}
		</div>
	</div>
{/if}
