<script lang="ts">
	import type { DateFieldConfig, DateFieldValue } from '../types';

	let { value }: { value: DateFieldValue; config: DateFieldConfig } = $props();
</script>

<span class="px-1.5 py-1 text-sm">{value ?? ''}</span>
