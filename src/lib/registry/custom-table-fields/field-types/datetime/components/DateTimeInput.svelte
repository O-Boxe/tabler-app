<script lang="ts">
	import type { DateTimeFieldConfig, DateTimeFieldValue } from '../types';

	let {
		value,
		onChange
	}: {
		value: DateTimeFieldValue;
		config: DateTimeFieldConfig;
		onChange: (value: DateTimeFieldValue | null) => void;
	} = $props();

	function localDateTime(value: DateTimeFieldValue) {
		if (!value) return '';
		const date = new Date(value);
		if (Number.isNaN(date.getTime())) return '';
		const pad = (part: number) => String(part).padStart(2, '0');
		return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
	}

	function update(value: string) {
		onChange(value ? new Date(value).toISOString() : null);
	}
</script>

<input
	class="h-full min-h-8 w-full min-w-0 border-0 bg-transparent px-1.5 py-1 text-sm text-foreground outline-none focus:relative focus:z-10 focus:border focus:border-ring focus:bg-background focus:ring-1 focus:ring-ring/50"
	type="datetime-local"
	value={localDateTime(value)}
	onchange={(event) => update(event.currentTarget.value)}
/>
