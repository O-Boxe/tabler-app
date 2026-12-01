<script lang="ts">
	import type { DateTimeFieldConfig, DateTimeFieldValue } from '../types';

	let { value }: { value: DateTimeFieldValue; config: DateTimeFieldConfig } = $props();
</script>

<span class="px-1.5 py-1 text-sm">{value ? new Date(value).toLocaleString() : ''}</span>
