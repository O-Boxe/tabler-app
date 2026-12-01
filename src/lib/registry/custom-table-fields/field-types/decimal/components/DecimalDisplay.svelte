<script lang="ts">
	import type { DecimalFieldConfig, DecimalFieldValue } from '../types';

	let { value, config }: { value: DecimalFieldValue; config: DecimalFieldConfig } = $props();
</script>

<span class="px-1.5 py-1 text-sm">{value == null ? '' : value.toFixed(config.scale)}</span>
