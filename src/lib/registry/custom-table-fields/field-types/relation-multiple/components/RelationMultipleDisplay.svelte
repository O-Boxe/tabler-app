<script lang="ts">
	import RelationDisplay from '../../relation/components/RelationDisplay.svelte';
	import type { RelationFieldConfig, RelationMultipleFieldValue } from '../types';

	let { value, config }: { value: RelationMultipleFieldValue | null; config: RelationFieldConfig } =
		$props();
</script>

{#if value && value.length > 0}
	<div class="flex min-w-0 flex-wrap gap-1">
		{#each value as recordId (String(recordId))}
			<RelationDisplay value={recordId} {config} />
		{/each}
	</div>
{/if}
