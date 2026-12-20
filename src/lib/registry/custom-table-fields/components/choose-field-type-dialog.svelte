<script lang="ts">
	import * as Drawer from '#lib/components/ui/drawer/index.js';
	import { Button, buttonVariants } from '#lib/components/ui/button/index.js';
	import * as Field from '#lib/components/ui/field/index.js';
	import { Input } from '#lib/components/ui/input/index.js';
	import { post } from '../../../api';
	import Checkbox from '../../../components/ui/checkbox/checkbox.svelte';
	import Label from '../../../components/ui/label/label.svelte';
	import { customTableFieldTypes } from '../custom-table-field-types-registry';
	import type { CustomFieldType } from '../custom-table-field-type';
	import { ArrowRight } from '@lucide/svelte';

	let {
		open = $bindable(false),
		onSelectFieldType = (fieldType) => {},
		allowedFieldTypes = 'all'
	}: {
		open?: boolean;
		onSelectFieldType?: (fieldType: CustomFieldType<any, any>) => void;
		allowedFieldTypes?: 'all' | '*' | string[];
	} = $props();

	const fieldTypes = customTableFieldTypes.selectAll();
	const visibleFieldTypes = $derived(
		allowedFieldTypes === 'all' || allowedFieldTypes === '*'
			? $fieldTypes
			: $fieldTypes.filter((fieldType) => allowedFieldTypes.includes(fieldType.type))
	);
</script>

<Drawer.Root bind:open direction="right">
	<Drawer.Content>
		<Drawer.Header>
			<Drawer.Title>Choisissez le type de champs</Drawer.Title>
		</Drawer.Header>
		<div class="flex-1 overflow-y-auto p-4">
			{#each visibleFieldTypes as fieldType}
				<Button
					onclick={() => {
						onSelectFieldType(fieldType);
						open = false;
					}}
					variant="ghost"
					class="flex w-full items-center justify-between gap-x-1"
				>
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
