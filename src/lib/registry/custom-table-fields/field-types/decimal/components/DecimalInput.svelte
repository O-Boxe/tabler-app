<script lang="ts">
	import type { DecimalFieldConfig, DecimalFieldValue } from '../types';

	let {
		value,
		config,
		onChange
	}: {
		value: DecimalFieldValue;
		config: DecimalFieldConfig;
		onChange: (value: DecimalFieldValue | null) => void;
	} = $props();
</script>

<input
	class="h-full min-h-8 w-full min-w-0 border-0 bg-transparent px-1.5 py-1 text-sm text-foreground outline-none focus:relative focus:z-10 focus:border focus:border-ring focus:bg-background focus:ring-1 focus:ring-ring/50"
	type="number"
	step="any"
	{value}
	min={config.min}
	max={config.max}
	oninput={(event) =>
		onChange(event.currentTarget.value === '' ? null : Number(event.currentTarget.value))}
/>
