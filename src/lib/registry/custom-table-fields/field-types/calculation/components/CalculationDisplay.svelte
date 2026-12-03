<script lang="ts">
	import type { CalculationFieldConfig, CalculationFieldValue } from '../types';

	let {
		value,
		config
	}: {
		value: CalculationFieldValue;
		config: CalculationFieldConfig;
	} = $props();

	const operatorSymbols = {
		add: '+',
		subtract: '−',
		multiply: '×',
		divide: '÷',
		ratio: '×',
		percentage: '%'
	};
	const formula = $derived(
		`${config.left_field} ${operatorSymbols[config.operation]} ${config.right_field}`
	);
</script>

<span class="px-1.5 py-1 text-sm" title={formula}>{value ?? ''}</span>
