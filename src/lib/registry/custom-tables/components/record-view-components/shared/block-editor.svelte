<script lang="ts">
	import RecordViewLayoutEditor from '../../record-view-layout-editor.svelte';
	import type { RecordViewComponentEditorProps } from '../types';

	let { component, fields, onChange }: RecordViewComponentEditorProps = $props();
</script>

{#if component.type === 'block_2' || component.type === 'block_3'}
	<p class="text-xs text-muted-foreground">
		Contenu des {component.children.length} colonnes
	</p>
	<RecordViewLayoutEditor
		{fields}
		layout={component.children}
		fixedItems
		onChange={(children) => onChange({ ...component, children })}
	/>
{/if}
