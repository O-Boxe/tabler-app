<script>
	import Button from '#lib/components/ui/button/button.svelte';
	import { Edit, Plus, Trash } from '@lucide/svelte';
	import CreateFieldDialog from '../../../../../../lib/registry/custom-table-fields/components/create-field-dialog.svelte';
	import ChooseFieldTypeDialog from '../../../../../../lib/registry/custom-table-fields/components/choose-field-type-dialog.svelte';
	import { page } from '$app/state';
	import DeleteFieldDialog from '../../../../../../lib/registry/custom-table-fields/components/delete-field-dialog.svelte';

	let { ctx } = $props();

    let chooseFieldIsOpen = $state(false)
    let createFieldIsOpen = $state(false)
    let deleteFieldIsOpen = $state(false)

    let fieldType = $state(null)

	function selectFieldType(choosedfieldType) {
		fieldType = choosedfieldType
		chooseFieldIsOpen = false
		createFieldIsOpen = true
	}
</script>
<DeleteFieldDialog bind:open={deleteFieldIsOpen}></DeleteFieldDialog>
<ChooseFieldTypeDialog bind:open={chooseFieldIsOpen} onSelectFieldType={selectFieldType}></ChooseFieldTypeDialog>
<CreateFieldDialog tableUuid={page.params.table_uuid} bind:open={createFieldIsOpen} fieldType={fieldType}></CreateFieldDialog>
<div class="sticky top-[57px] left-0 min-w-max flex items-center border-b border-border bg-muted">
	{#each ctx.columns as column}
		{@render columnHead(column)}
	{/each}
	<div
		class="group flex min-w-max aspect-1/1 h-full w-auto cursor-pointer items-center justify-center border-r border-border"
        onclick={()=>{chooseFieldIsOpen = true}}
	>
		<Plus class="size-4 text-muted-foreground group-hover:text-foreground"></Plus>
	</div>
</div>

{#snippet columnHead(column)}
	<div
		style="--width:{column.width}px;"
		class="flex w-(--width) min-h-full shrink-0 items-center gap-x-1 border-r border-border px-2 py-1"
	>
		<h5 class="text-xs text-muted-foreground">{column.name}</h5>
		{#if column.field_type != 'uuid'}
			<Button variant="outline" size="icon-xs" aria-label="éditer">
				<Edit></Edit>
			</Button>
			<Button onclick={()=>{deleteFieldIsOpen = true}} variant="destructive" size="icon-xs" aria-label="Suprimmer">
				<Trash></Trash>
			</Button>
		{/if}
	</div>
{/snippet}
