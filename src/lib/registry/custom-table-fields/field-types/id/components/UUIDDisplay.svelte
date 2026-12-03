<script lang="ts">
	import type { UUIDFieldConfig, UUIDFieldValue } from '../types';

	let {
		value,
		config
	}: {
		value: UUIDFieldValue;
		config: UUIDFieldConfig;
	} = $props();
</script>

<span class="break-words text-sm p-1 min-h-full">{value}</span>
