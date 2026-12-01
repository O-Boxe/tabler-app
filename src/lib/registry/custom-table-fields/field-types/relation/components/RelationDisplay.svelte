<script lang="ts">
	import type { RelationFieldConfig, RelationFieldValue } from '../types';

	let { value }: { value: RelationFieldValue; config: RelationFieldConfig } = $props();
</script>

<span class="px-1.5 py-1 text-sm">{value ?? ''}</span>
