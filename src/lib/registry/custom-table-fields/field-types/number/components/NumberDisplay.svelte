<script lang="ts">
	import type { NumberFieldConfig, NumberFieldValue } from '../types';

	let { value }: { value: NumberFieldValue; config: NumberFieldConfig } = $props();
</script>

<span class="px-1.5 py-1 text-sm">{value ?? ''}</span>
