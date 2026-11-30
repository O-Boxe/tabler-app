<script lang="ts">
	import * as Drawer from '#lib/components/ui/drawer/index.js';
	import { Button, buttonVariants } from '#lib/components/ui/button/index.js';
	import * as Field from '#lib/components/ui/field/index.js';
	import { Input } from '#lib/components/ui/input/index.js';
	import { post } from '../../../api';
	import Checkbox from '../../../components/ui/checkbox/checkbox.svelte';
	import Label from '../../../components/ui/label/label.svelte';
	import { customTableFieldTypes } from '../custom-table-field-types-registry';
	import { ArrowRight } from '@lucide/svelte';

	let { open = $bindable(false), onSelectFieldType = (fieldType)=>{} } = $props();

	const fieldTypes = customTableFieldTypes.selectAll()
</script>

<Drawer.Root bind:open direction="right">
	<Drawer.Content>
		<Drawer.Header>
			<Drawer.Title>Choisissez le type de champs</Drawer.Title>
		</Drawer.Header>
		<div class="flex-1 overflow-y-auto p-4">
			{#each $fieldTypes as fieldType}
				<Button onclick={()=>{onSelectFieldType(fieldType);
				}} variant="ghost" class="w-full flex justify-between gap-x-1 items-center">
					{fieldType.label}
					<ArrowRight></ArrowRight>
				</Button>
			{/each}
		</div>
		<Drawer.Footer>
			<Drawer.Close class={buttonVariants({ variant: 'outline' })}>Cancel</Drawer.Close>
		</Drawer.Footer>
	</Drawer.Content>
</Drawer.Root>
