<script lang="ts">
	import * as DropdownMenu from '#lib/components/ui/dropdown-menu/index.js';
	import type { CustomTableField } from '../../custom-table-fields/custom-table-field-type';
	import { getChildFields, getFieldType, getFilterableFields } from './advanced-filter-types';
	import AdvancedFilterFieldMenu from './advanced-filter-field-menu.svelte';

	const MAX_RELATION_DEPTH = 5;

	let {
		fields,
		path = [],
		depth = 0,
		onSelect
	}: {
		fields: CustomTableField[];
		path?: CustomTableField[];
		depth?: number;
		onSelect: (path: CustomTableField[]) => void;
	} = $props();

	const availableFields = $derived(getFilterableFields(fields));
</script>

{#each availableFields as field (field.uuid)}
	{@const fieldType = getFieldType(field)}
	{#if fieldType?.getChildFields}
		<DropdownMenu.Sub>
			<DropdownMenu.SubTrigger>
				<span class="truncate">{field.name}</span>
				<span class="ms-2 text-xs text-muted-foreground">{fieldType?.label}</span>
			</DropdownMenu.SubTrigger>
			<DropdownMenu.SubContent class="max-h-72 overflow-y-auto">
				<DropdownMenu.Item onclick={() => onSelect([...path, field])}>
					Filtrer par l’identifiant de la relation
				</DropdownMenu.Item>
				{#if depth < MAX_RELATION_DEPTH}
					{@const childFields = getChildFields(field)}
					{#if getFilterableFields(childFields).length > 0}
						<DropdownMenu.Separator />
						<AdvancedFilterFieldMenu
							fields={childFields}
							path={[...path, field]}
							depth={depth + 1}
							{onSelect}
						/>
					{/if}
				{/if}
			</DropdownMenu.SubContent>
		</DropdownMenu.Sub>
	{:else}
		<DropdownMenu.Item onclick={() => onSelect([...path, field])}>
			<span class="truncate">{field.name}</span>
			<span class="ms-2 text-xs text-muted-foreground">{fieldType?.label}</span>
		</DropdownMenu.Item>
	{/if}
{/each}
