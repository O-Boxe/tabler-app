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

<span class="break-words text-sm">{value}</span>
