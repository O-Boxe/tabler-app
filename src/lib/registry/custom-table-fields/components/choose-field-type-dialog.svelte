<script lang="ts">
	import * as Drawer from '#lib/components/ui/drawer/index.js';
	import { Button, buttonVariants } from '#lib/components/ui/button/index.js';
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

	const categories = [
		{
			label: 'Texte et contenu',
			types: ['text', 'select', 'multiselect', 'json']
		},
		{
			label: 'Nombres et calculs',
			types: ['number', 'decimal', 'calculation']
		},
		{
			label: 'Dates',
			types: ['date', 'datetime', 'created_at', 'updated_at']
		},
		{
			label: 'Relations',
			types: ['relation', 'relation_multiple', 'role']
		},
		{
			label: 'Identifiants et autres',
			types: ['boolean', 'uuid', 'id']
		}
	];

	const visibleFieldTypes = $derived(
		allowedFieldTypes === 'all' || allowedFieldTypes === '*'
			? $fieldTypes
			: $fieldTypes.filter((fieldType) => allowedFieldTypes.includes(fieldType.type))
	);

	const groupedFieldTypes = $derived(
		categories
			.map((category) => ({
				label: category.label,
				fields: visibleFieldTypes.filter((fieldType) => category.types.includes(fieldType.type))
			}))
			.filter((category) => category.fields.length > 0)
	);

	const uncategorizedFieldTypes = $derived(
		visibleFieldTypes.filter(
			(fieldType) => !categories.some((category) => category.types.includes(fieldType.type))
		)
	);
</script>

<Drawer.Root bind:open direction="right">
	<Drawer.Content>
		<Drawer.Header>
			<Drawer.Title>Choisissez le type de champs</Drawer.Title>
		</Drawer.Header>
		<div class="flex-1 space-y-5 overflow-y-auto p-4">
			{#each groupedFieldTypes as category}
				<section class="space-y-1">
					<h3 class="px-3 pb-1 text-xs font-semibold tracking-wide text-muted-foreground uppercase">
						{category.label}
					</h3>
					{#each category.fields as fieldType}
						<Button
							onclick={() => {
								onSelectFieldType(fieldType);
								open = false;
							}}
							variant="ghost"
							class="flex w-full items-center justify-between gap-x-1"
						>
							{fieldType.label}
							<ArrowRight />
						</Button>
					{/each}
				</section>
			{/each}

			{#if uncategorizedFieldTypes.length > 0}
				<section class="space-y-1">
					<h3 class="px-3 pb-1 text-xs font-semibold tracking-wide text-muted-foreground uppercase">
						Autres
					</h3>
					{#each uncategorizedFieldTypes as fieldType}
						<Button
							onclick={() => {
								onSelectFieldType(fieldType);
								open = false;
							}}
							variant="ghost"
							class="flex w-full items-center justify-between gap-x-1"
						>
							{fieldType.label}
							<ArrowRight />
						</Button>
					{/each}
				</section>
			{/if}
		</div>
		<Drawer.Footer>
			<Drawer.Close class={buttonVariants({ variant: 'outline' })}>Annuler</Drawer.Close>
		</Drawer.Footer>
	</Drawer.Content>
</Drawer.Root>
