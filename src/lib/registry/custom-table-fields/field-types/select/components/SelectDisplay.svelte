<script lang="ts">
	import type { SelectFieldConfig, SelectFieldValue } from '../types';
	import { Badge } from '#lib/components/ui/badge/index.js';
	import { optionLabel, optionValue } from '../types';
	import { getColor } from '../../shared';

	let {
		value,
		config
	}: {
		value: SelectFieldValue;
		config: SelectFieldConfig;
	} = $props();

	const label = $derived.by(() => {
		const option = config.options.find((candidate) => optionValue(candidate) === value);
		return option ? optionLabel(option) : value == null ? '' : String(value);
	});

	let colorClass = $derived(getColor(String(value ?? '')));
</script>

{#if label}
	<Badge class={colorClass}>
		{label}
	</Badge>
{/if}
