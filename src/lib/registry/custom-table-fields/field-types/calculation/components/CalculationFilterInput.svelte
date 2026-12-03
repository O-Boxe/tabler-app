<script lang="ts">
	import { Input } from '#lib/components/ui/input/index.js';
	import type { CalculationFieldConfig, CalculationFieldValue } from '../types';

	let {
		value,
		config,
		onChange
	}: {
		value: CalculationFieldValue;
		config: CalculationFieldConfig;
		onChange: (value: CalculationFieldValue) => void;
	} = $props();

	const formula = $derived(`${config.left_field} ${config.operation} ${config.right_field}`);
</script>

<Input
	type="number"
	value={value ?? ''}
	title={formula}
	class="h-full min-h-8 border-0 bg-transparent px-1.5 py-1 text-sm text-foreground shadow-none outline-none focus-visible:border-0 focus-visible:ring-0"
	oninput={(event) =>
		onChange(event.currentTarget.value === '' ? null : Number(event.currentTarget.value))}
/>
