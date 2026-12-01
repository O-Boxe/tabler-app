<script lang="ts">
	import type { JsonFieldConfig, JsonFieldValue } from '../types';

	let { value }: { value: JsonFieldValue; config: JsonFieldConfig } = $props();
</script>

<span class="block max-w-full truncate px-1.5 py-1 font-mono text-xs" title={JSON.stringify(value)}>
	{value == null ? '' : JSON.stringify(value)}
</span>
