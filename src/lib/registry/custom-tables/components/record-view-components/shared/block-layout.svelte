<script lang="ts">
	import type { RecordViewComponentProps } from '../types';
	import RecordViewLayoutRenderer from '../../record-view-layout-renderer.svelte';

	let { component, fields, record }: RecordViewComponentProps = $props();
</script>

{#if component.type === 'block_2' || component.type === 'block_3'}
	<div class="grid gap-3 {component.type === 'block_2' ? 'sm:grid-cols-2' : 'sm:grid-cols-3'}">
		<RecordViewLayoutRenderer components={component.children} {fields} {record} />
	</div>
{/if}
