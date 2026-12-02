<script lang="ts">
	import { Plus, Trash2 } from '@lucide/svelte';
	import Button from '#lib/components/ui/button/button.svelte';
	import * as DropdownMenu from '#lib/components/ui/dropdown-menu/index.js';
	import { customTableFieldTypes } from '../../custom-table-fields/custom-table-field-types-registry';
	import type { CustomTableField } from '../../custom-table-fields/custom-table-field-type';
	import {
		createFilterGroup,
		createFilterId,
		createFilterRule,
		getChildFields,
		getFilterableFields,
		type FilterGroup,
		type FilterNode,
		type FilterRelationGroup,
		type FilterRule
	} from './advanced-filter-types';
	import AdvancedFilterCondition from './advanced-filter-condition.svelte';
	import AdvancedFilterGroup from './advanced-filter-group.svelte';

	let {
		group,
		fields,
		heading,
		onChange,
		onRemove
	}: {
		group: FilterGroup;
		fields: CustomTableField[];
		heading?: string;
		onChange: (group: FilterGroup) => void;
		onRemove?: () => void;
	} = $props();

	const availableFields = $derived(getFilterableFields(fields));
	const relationFields = $derived(
		fields.filter((field) => {
			const fieldType = customTableFieldTypes.get(field.field_type);
			return fieldType?.getChildFields && getChildFields(field).length > 0;
		})
	);

	function addRule(fieldUuid: string) {
		const field = availableFields.find((candidate) => candidate.uuid === fieldUuid);
		if (!field) return;
		onChange({ ...group, children: [...group.children, createFilterRule(field)] });
	}

	function addGroup() {
		onChange({ ...group, children: [...group.children, createFilterGroup()] });
	}

	function addRelationGroup(fieldUuid: string) {
		const field = relationFields.find((candidate) => candidate.uuid === fieldUuid);
		if (!field) return;

		const relationGroup: FilterRelationGroup = {
			kind: 'relation',
			id: createFilterId(),
			fieldUuid,
			group: createFilterGroup()
		};
		onChange({ ...group, children: [...group.children, relationGroup] });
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
					{#each availableFields as field (field.uuid)}
						{@const fieldType = customTableFieldTypes.get(field.field_type)}
						<DropdownMenu.Item onclick={() => addRule(field.uuid)}>
							<span>{field.name}</span>
							<span class="ms-2 text-xs text-muted-foreground">{fieldType?.label}</span>
						</DropdownMenu.Item>
					{/each}
				{/if}
			</DropdownMenu.Content>
		</DropdownMenu.Root>

		<Button variant="outline" size="xs" class="gap-1" onclick={addGroup}>
			<Plus class="size-3" />
			Groupe
		</Button>

		{#if relationFields.length > 0}
			<DropdownMenu.Root>
				<DropdownMenu.Trigger>
					{#snippet child({ props })}
						<Button {...props} variant="outline" size="xs" class="gap-1">
							<Plus class="size-3" />
							Relation
						</Button>
					{/snippet}
				</DropdownMenu.Trigger>
				<DropdownMenu.Content align="end" class="max-h-64 overflow-y-auto">
					{#each relationFields as field (field.uuid)}
						<DropdownMenu.Item onclick={() => addRelationGroup(field.uuid)}>
							{field.name}
						</DropdownMenu.Item>
					{/each}
				</DropdownMenu.Content>
			</DropdownMenu.Root>
		{/if}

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
		<p class="px-1 text-xs text-muted-foreground">Ajoutez un filtre, un groupe ou une relation.</p>
	{:else}
		<div class="space-y-2">
			{#each group.children as child, index (child.id)}
				{#if child.kind === 'rule'}
					<AdvancedFilterCondition
						rule={child}
						{fields}
						onChange={(rule) => updateRule(index, rule)}
						onRemove={() => removeChild(index)}
					/>
				{:else if child.kind === 'group'}
					<AdvancedFilterGroup
						group={child}
						{fields}
						heading="Groupe imbriqué"
						onChange={(updated) => updateGroup(index, updated)}
						onRemove={() => removeChild(index)}
					/>
				{:else}
					{@const relationField = fields.find((field) => field.uuid === child.fieldUuid)}
					<AdvancedFilterGroup
						group={child.group}
						fields={relationField ? getChildFields(relationField) : []}
						heading={relationField ? `Relation : ${relationField.name}` : 'Relation'}
						onChange={(updated) => updateRelationGroup(index, updated)}
						onRemove={() => removeChild(index)}
					/>
				{/if}
			{/each}
		</div>
	{/if}
</section>
