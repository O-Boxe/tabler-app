<script lang="ts">
	import type { MultiSelectFieldConfig, MultiSelectFieldValue } from '../types';
	import { optionLabel, optionValue } from '../types';

	let {
		value,
		config
	}: {
		value: MultiSelectFieldValue | null;
		config: MultiSelectFieldConfig;
	} = $props();

	const labels = $derived(
		(value ?? []).map((selected) => {
			const option = config.options.find((candidate) => optionValue(candidate) === selected);
			return option ? optionLabel(option) : String(selected);
		})
	);
</script>

<span class="px-1.5 py-1 text-sm">{labels.join(', ')}</span>
