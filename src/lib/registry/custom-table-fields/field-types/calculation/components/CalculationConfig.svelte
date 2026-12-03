<script lang="ts">
	import * as Field from '#lib/components/ui/field/index.js';
	import type { CustomTableField } from '../../../custom-table-field-type';
	import type { CalculationFieldConfig, CalculationOperation } from '../types';

	let {
		config,
		fields = [],
		onChange
	}: {
		config: CalculationFieldConfig;
		fields?: CustomTableField[];
		onChange: (config: CalculationFieldConfig) => void;
	} = $props();

	const numericFields = $derived(
		fields.filter((field) => ['number', 'decimal', 'calculation'].includes(field.field_type))
	);

	const operations: { value: CalculationOperation; label: string }[] = [
		{ value: 'add', label: 'Addition (+)' },
		{ value: 'subtract', label: 'Soustraction (−)' },
		{ value: 'multiply', label: 'Multiplication (×)' },
		{ value: 'divide', label: 'Division (÷)' },
		{ value: 'ratio', label: 'Ratio' },
		{ value: 'percentage', label: 'Pourcentage (%)' }
	];

	function updateField(key: 'left_field' | 'right_field', value: string) {
		onChange({ ...config, [key]: value });
	}

	function updateOperation(value: string) {
		const operation = operations.find((candidate) => candidate.value === value);
		if (operation) onChange({ ...config, operation: operation.value });
	}
</script>

<Field.Field>
	<Field.Label for="calculation-left-field">Premier champ</Field.Label>
	<select
		id="calculation-left-field"
		class="h-9 w-full rounded-md border border-input bg-background px-2.5 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50"
		value={config.left_field}
		disabled={numericFields.length === 0}
		onchange={(event) => updateField('left_field', event.currentTarget.value)}
	>
		<option value="" disabled>Choisir un champ numérique</option>
		{#each numericFields as field (field.uuid)}
			<option value={field.normalized_name}>{field.name}</option>
		{/each}
	</select>
</Field.Field>

<Field.Field>
	<Field.Label for="calculation-operation">Opération</Field.Label>
	<select
		id="calculation-operation"
		class="h-9 w-full rounded-md border border-input bg-background px-2.5 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring"
		value={config.operation}
		onchange={(event) => updateOperation(event.currentTarget.value)}
	>
		{#each operations as operation (operation.value)}
			<option value={operation.value}>{operation.label}</option>
		{/each}
	</select>
</Field.Field>

<Field.Field>
	<Field.Label for="calculation-right-field">Deuxième champ</Field.Label>
	<select
		id="calculation-right-field"
		class="h-9 w-full rounded-md border border-input bg-background px-2.5 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50"
		value={config.right_field}
		disabled={numericFields.length === 0}
		onchange={(event) => updateField('right_field', event.currentTarget.value)}
	>
		<option value="" disabled>Choisir un champ numérique</option>
		{#each numericFields as field (field.uuid)}
			<option value={field.normalized_name}>{field.name}</option>
		{/each}
	</select>
</Field.Field>

{#if numericFields.length === 0}
	<p class="text-sm text-muted-foreground">
		Ajoutez d’abord un champ numérique ou décimal à cette table.
	</p>
{/if}
