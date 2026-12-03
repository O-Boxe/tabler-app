<script lang="ts">
	import RelationMultipleInput from './RelationMultipleInput.svelte';
	import RelationMultipleLineInput from './RelationMultipleLineInput.svelte';
	import type { RelationMultipleFieldConfig, RelationMultipleFieldValue } from '../types';

	let {
		value,
		config,
		onChange,
		required = false
	}: {
		value: RelationMultipleFieldValue | null;
		config: RelationMultipleFieldConfig;
		onChange: (value: RelationMultipleFieldValue) => void;
		required?: boolean;
	} = $props();
</script>

{#if config.line_management?.enabled}
	<RelationMultipleLineInput {value} {config} {onChange} {required} />
{:else}
	<RelationMultipleInput {value} {config} {onChange} {required} />
{/if}
