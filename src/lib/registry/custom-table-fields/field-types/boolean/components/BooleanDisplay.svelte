<script lang="ts">
	import type { BooleanFieldConfig, BooleanFieldValue } from '../types';

	let { value }: { value: BooleanFieldValue; config: BooleanFieldConfig } = $props();
</script>

<span class="px-1.5 py-1 text-sm">{value ? 'Oui' : 'Non'}</span>
