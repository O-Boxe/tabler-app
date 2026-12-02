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
<div class="overflow-hidden flex w-full min-h-full ellipsis whitespace-nowrap p-1">
	<span class="break-words text-sm">{value}</span>
</div>
