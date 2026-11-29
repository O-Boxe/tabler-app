<script>
	import Button from '#lib/components/ui/button/button.svelte';
	import { Edit, Plus, Trash } from '@lucide/svelte';
	import CreateFieldDialog from '../../../../../../lib/registry/custom-table-fields/components/create-field-dialog.svelte';
	import ChooseFieldTypeDialog from '../../../../../../lib/registry/custom-table-fields/components/choose-field-type-dialog.svelte';

	let { ctx } = $props();

    let chooseFieldIsOpen = $state(false)
    let createFieldIsOpen = $state(false)
</script>
<ChooseFieldTypeDialog bind:open={chooseFieldIsOpen}></ChooseFieldTypeDialog>
<CreateFieldDialog bind:open={createFieldIsOpen}></CreateFieldDialog>
<div class="sticky top-[57px] flex items-center border-b border-border bg-muted">
	{#each ctx.columns as column}
		{@render columnHead(column)}
	{/each}
	<div
		class="group flex aspect-1/1 h-full w-auto cursor-pointer items-center justify-center border-r border-border"
        onclick={()=>{chooseFieldIsOpen = true}}
	>
		<Plus class="size-4 text-muted-foreground group-hover:text-foreground"></Plus>
	</div>
</div>

{#snippet columnHead(column)}
	<div
		style="--width:{column.width}px;"
		class="flex w-(--width) shrink-0 items-center gap-x-1 border-r border-border px-2 py-1"
	>
		<h5 class="text-xs text-muted-foreground">{column.name}</h5>
		{#if column.field_type != 'uuid'}
			<Button variant="outline" size="icon-xs" aria-label="éditer">
				<Edit></Edit>
			</Button>
			<Button variant="destructive" size="icon-xs" aria-label="Suprimmer">
				<Trash></Trash>
			</Button>
		{/if}
	</div>
{/snippet}
