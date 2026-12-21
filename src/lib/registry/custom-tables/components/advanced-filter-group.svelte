<script lang="ts">
	import { Plus, Trash2 } from '@lucide/svelte';
	import Button from '#lib/components/ui/button/button.svelte';
	import * as DropdownMenu from '#lib/components/ui/dropdown-menu/index.js';
	import type { CustomTableField } from '../../custom-table-fields/custom-table-field-type';
	import {
		createFilterGroup,
		createFilterNodeFromPath,
		createFilterRule,
		getChildFields,
		getFilterableFields,
		type BindableValue,
		type FilterGroup,
		type FilterNode,
		type FilterRule
	} from './advanced-filter-types';
	import AdvancedFilterCondition from './advanced-filter-condition.svelte';
	import AdvancedFilterFieldMenu from './advanced-filter-field-menu.svelte';
	import AdvancedFilterGroup from './advanced-filter-group.svelte';

	let {
		group,
		fields,
		heading,
		bindableValues = [],
		relationDepth = 0,
		onChange,
		onRemove
	}: {
		group: FilterGroup;
		fields: CustomTableField[];
		heading?: string;
		bindableValues?: BindableValue[];
		relationDepth?: number;
		onChange: (group: FilterGroup) => void;
		onRemove?: () => void;
	} = $props();

	const availableFields = $derived(getFilterableFields(fields));

	function addRulePath(path: CustomTableField[]) {
		const field = path[path.length - 1];
		if (!field) return;
		const rule = createFilterRule(field);
		const node = createFilterNodeFromPath(path, rule);
		onChange({ ...group, children: [...group.children, node] });
	}

	function addGroup() {
		onChange({ ...group, children: [...group.children, createFilterGroup()] });
	}

	function updateChild(index: number, child: FilterNode) {
		const children = [...group.children];
		children[index] = child;
		onChange({ ...group, children });
	}

	function removeChild(index: number) {
		onChange({
			...group,
			children: group.children.filter((_, childIndex) => childIndex !== index)
		});
	}

	function updateRule(index: number, rule: FilterRule) {
		updateChild(index, rule);
	}

	function updateRulePath(index: number, path: CustomTableField[], rule: FilterRule) {
		updateChild(index, createFilterNodeFromPath(path, rule));
	}

	function updateGroup(index: number, child: FilterGroup) {
		updateChild(index, child);
	}

	function updateRelationGroup(index: number, child: FilterGroup) {
		const relation = group.children[index];
		if (relation?.kind !== 'relation') return;
		updateChild(index, { ...relation, group: child });
	}
</script>

<section class="min-w-0 space-y-2 rounded-md border bg-background p-2">
	<div class="flex min-w-0 flex-wrap items-center gap-1.5">
		{#if heading}
			<span class="me-auto min-w-0 truncate text-xs font-medium">{heading}</span>
		{/if}

		<DropdownMenu.Root>
			<DropdownMenu.Trigger>
				{#snippet child({ props })}
					<Button {...props} variant="outline" size="xs" class="min-w-12">
						{group.mode === 'and' ? 'ET' : 'OU'}
					</Button>
				{/snippet}
			</DropdownMenu.Trigger>
			<DropdownMenu.Content align="start">
				<DropdownMenu.RadioGroup
					value={group.mode}
					onValueChange={(mode) => onChange({ ...group, mode: mode as 'and' | 'or' })}
				>
					<DropdownMenu.RadioItem value="and" closeOnSelect>ET</DropdownMenu.RadioItem>
					<DropdownMenu.RadioItem value="or" closeOnSelect>OU</DropdownMenu.RadioItem>
				</DropdownMenu.RadioGroup>
			</DropdownMenu.Content>
		</DropdownMenu.Root>

		<DropdownMenu.Root>
			<DropdownMenu.Trigger>
				{#snippet child({ props })}
					<Button {...props} variant="outline" size="xs" class="gap-1">
						<Plus class="size-3" />
						Filtre
					</Button>
				{/snippet}
			</DropdownMenu.Trigger>
			<DropdownMenu.Content align="end" class="max-h-64 overflow-y-auto">
				{#if availableFields.length === 0}
					<p class="px-2 py-1.5 text-xs text-muted-foreground">Aucun champ filtrable.</p>
				{:else}
					<AdvancedFilterFieldMenu {fields} depth={relationDepth} onSelect={addRulePath} />
				{/if}
			</DropdownMenu.Content>
		</DropdownMenu.Root>

		<Button variant="outline" size="xs" class="gap-1" onclick={addGroup}>
			<Plus class="size-3" />
			Groupe
		</Button>

		{#if onRemove}
			<Button
				variant="ghost"
				size="icon-xs"
				class="text-muted-foreground"
				aria-label="Supprimer ce groupe"
				onclick={onRemove}
			>
				<Trash2 class="size-3" />
			</Button>
		{/if}
	</div>

	{#if group.children.length === 0}
		<p class="px-1 text-xs text-muted-foreground">Ajoutez un filtre ou un groupe.</p>
	{:else}
		<div class="space-y-2">
			{#each group.children as child, index (child.id)}
				{#if child.kind === 'rule'}
					<AdvancedFilterCondition
						rule={child}
						{fields}
						{bindableValues}
						{relationDepth}
						onChange={(rule) => updateRule(index, rule)}
						onSelectPath={(path, rule) => updateRulePath(index, path, rule)}
						onRemove={() => removeChild(index)}
					/>
				{:else if child.kind === 'group'}
					<AdvancedFilterGroup
						group={child}
						{fields}
						{bindableValues}
						{relationDepth}
						heading="Groupe imbriqué"
						onChange={(updated) => updateGroup(index, updated)}
						onRemove={() => removeChild(index)}
					/>
				{:else}
					{@const relationField = fields.find((field) => field.uuid === child.fieldUuid)}
					<AdvancedFilterGroup
						group={child.group}
						fields={relationField ? getChildFields(relationField) : []}
						{bindableValues}
						relationDepth={relationDepth + 1}
						heading={relationField ? `Relation : ${relationField.name}` : 'Relation'}
						onChange={(updated) => updateRelationGroup(index, updated)}
						onRemove={() => removeChild(index)}
					/>
				{/if}
			{/each}
		</div>
	{/if}
</section>
