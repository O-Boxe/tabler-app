<script lang="ts">
	import type { SelectFieldConfig, SelectFieldValue } from '../types';
	import { optionLabel, optionValue } from '../types';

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
</script>

<span class="px-1.5 py-1 text-sm">{label}</span>
