<script lang="ts">
	import type { DateFieldConfig, DateFieldValue } from '../types';

	let {
		value,
		onChange
	}: {
		value: DateFieldValue;
		config: DateFieldConfig;
		onChange: (value: DateFieldValue | null) => void;
	} = $props();
</script>

<input
	class="h-full min-h-8 w-full min-w-0 border-0 bg-transparent px-1.5 py-1 text-sm text-foreground outline-none focus:relative focus:z-10 focus:border focus:border-ring focus:bg-background focus:ring-1 focus:ring-ring/50"
	type="date"
	value={value ?? ''}
	onchange={(event) => onChange(event.currentTarget.value || null)}
/>
