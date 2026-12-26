<script lang="ts">
	import { Link2, X } from '@lucide/svelte';
	import Button from '#lib/components/ui/button/button.svelte';
	import * as DropdownMenu from '#lib/components/ui/dropdown-menu/index.js';
	import { Input } from '#lib/components/ui/input/index.js';
	import { customTableFieldTypes } from '../../custom-table-fields/custom-table-field-types-registry';
	import type {
		CustomTableField,
		FilterOperator
	} from '../../custom-table-fields/custom-table-field-type';
	import { createFilterRule, type BindableValue, type FilterRule } from './advanced-filter-types';
	import AdvancedFilterFieldMenu from './advanced-filter-field-menu.svelte';
	import { customTables } from '../custom-tables-registry';

	let {
		rule,
		fields,
		bindableValues = [],
		relationDepth = 0,
		showField = true,
		onChange,
		onSelectPath,
		onRemove
	}: {
		rule: FilterRule;
		fields: CustomTableField[];
		bindableValues?: BindableValue[];
		relationDepth?: number;
		showField?: boolean;
		onChange: (rule: FilterRule) => void;
		onSelectPath?: (path: CustomTableField[], rule: FilterRule) => void;
		onRemove: () => void;
	} = $props();

	const selectedField = $derived(fields.find((field) => field.uuid === rule.fieldUuid));
	const selectedFieldType = $derived(
        selectedField ? customTableFieldTypes.get(selectedField.field_type) : undefined
	);
    const relatedTable = $derived(customTables.getAll().find(table=>table.custom_fields.some(custom_field=>custom_field.uuid === selectedField?.uuid)) ?? null);

	const compatibleBindables = $derived(
		bindableValues.filter((item) => {
			if (!selectedField) return false;
			const allowed = selectedField.props?.bindableTypes;
			return allowed == null
				? item.field_type === selectedField.field_type
				: Array.isArray(allowed) && allowed.includes(item.field_type);
		})
	);
	const selectedBindable = $derived(
		compatibleBindables.find(
			(item) =>
				item.uuid === rule.bindableValue?.uuid && item.bind_type === rule.bindableValue?.bind_type
		)
	);
	const availableInserts = $derived(selectedFieldType?.inserts ?? []);
	const selectedInsert = $derived(
		availableInserts.find((item) => item.value === rule.insertValue)
	);
	const InputComponent = $derived.by(() => {
		const fieldTypeName =
			selectedFieldType?.filterOperatorsToFieldType?.[rule.operator as FilterOperator] ?? null;
		if (fieldTypeName) {
			const fieldType = customTableFieldTypes.get(fieldTypeName);
			if (fieldType) {
				return fieldType?.FilterInputComponent ?? fieldType?.InputComponent;
			}
		}
		return selectedFieldType?.FilterInputComponent ?? selectedFieldType?.InputComponent;
	});

	const operatorLabels: Record<string, string> = {
		eq: 'Égal à',
		ne: 'Différent de',
		contains: 'Contient',
		starts_with: 'Commence par',
		ends_with: 'Se termine par',
		gt: 'Supérieur à',
		gte: 'Supérieur ou égal à',
		lt: 'Inférieur à',
		lte: 'Inférieur ou égal à',
		in: 'Dans la liste'
	};

	function selectFieldPath(path: CustomTableField[]) {
		const field = path[path.length - 1];
		const fieldType = field ? customTableFieldTypes.get(field.field_type) : undefined;
		if (!field || !fieldType?.filterOperators[0]) return;

		const defaultRule = createFilterRule(field);
		const nextRule: FilterRule = {
			...rule,
			fieldUuid: field.uuid,
			operator: defaultRule.operator,
			value: defaultRule.value,
			bindableValue: null,
			insertValue: null
		};

		if (path.length > 1) onSelectPath?.(path, nextRule);
		else onChange(nextRule);
	}

	function updateBindable(value: BindableValue | null) {
		onChange({ ...rule, bindableValue: value, insertValue: null, value: null });
	}

	function updateInsert(value: string | null) {
		onChange({ ...rule, insertValue: value, bindableValue: null, value: null });
	}

	function updateValue(value: unknown) {
		onChange({ ...rule, value });
	}

	function updateFallbackValue(event: Event) {
		const target = event.currentTarget as HTMLInputElement;
		updateValue(
			target.type === 'number' ? (target.value === '' ? null : Number(target.value)) : target.value
		);
	}

	function fallbackInputType() {
		if (selectedField?.field_type === 'id') {
			return ['starts_with', 'ends_with', 'contains'].includes(rule.operator) ? 'text' : 'number';
		}
		return 'text';
	}

    function changeOperator(operator: string) {
        onChange({ ...rule, operator })
    }
</script>

<div class="flex items-center gap-x-1 rounded-lg border border-border p-1">
	{#if showField}
		<DropdownMenu.Root>
			<DropdownMenu.Trigger>
				{#snippet child({ props })}
					<Button
						{...props}
						variant="outline"
						size="sm"
						class="w-fit justify-between"
						aria-label="Choisir un champ"
					>
						<span class="truncate">{selectedField?.name ?? 'Champ'}</span>
					</Button>
				{/snippet}
			</DropdownMenu.Trigger>
			<DropdownMenu.Content align="start" class="max-h-64 overflow-y-auto">
				<AdvancedFilterFieldMenu {fields} depth={relationDepth} onSelect={selectFieldPath} />
			</DropdownMenu.Content>
		</DropdownMenu.Root>
	{:else}
		<span class="truncate text-xs font-medium" title={selectedField?.name}>
			{selectedField?.name ?? 'Champ'}
		</span>
	{/if}

	{#if selectedFieldType}
		<DropdownMenu.Root>
			<DropdownMenu.Trigger>
				{#snippet child({ props })}
					<Button
						{...props}
						variant="outline"
						size="sm"
						class="w-fit justify-between"
						aria-label="Choisir une méthode de filtre"
					>
						<span class="truncate">{operatorLabels[rule.operator] ?? rule.operator}</span>
					</Button>
				{/snippet}
			</DropdownMenu.Trigger>
			<DropdownMenu.Content align="start">
				{#if availableInserts.length > 0}
					<DropdownMenu.Sub>
						<DropdownMenu.SubTrigger>Insertion dynamique</DropdownMenu.SubTrigger>
						<DropdownMenu.SubContent>
							<DropdownMenu.Item closeOnSelect onSelect={() => updateInsert(null)}>
								Valeur fixe
							</DropdownMenu.Item>
							<DropdownMenu.Separator />
							{#each availableInserts as insert (insert.value)}
								<DropdownMenu.Item
									closeOnSelect
									onSelect={() => updateInsert(insert.value)}
								>
									{insert.label}
								</DropdownMenu.Item>
							{/each}
						</DropdownMenu.SubContent>
					</DropdownMenu.Sub>
					<DropdownMenu.Separator />
				{/if}
				<DropdownMenu.RadioGroup
					value={rule.operator}
					onValueChange={(operator) => changeOperator(operator)}
				>
					{#each selectedFieldType.filterOperators as operator (operator)}
						<DropdownMenu.RadioItem value={operator} closeOnSelect>
							{operatorLabels[operator] ?? operator}
						</DropdownMenu.RadioItem>
					{/each}
				</DropdownMenu.RadioGroup>
			</DropdownMenu.Content>
		</DropdownMenu.Root>
		{#if !rule.bindableValue && !selectedInsert}
			<div class="flex h-8 items-center rounded-md border border-input px-1.5">
				{#if InputComponent}
					<InputComponent
						value={rule.value}
						config={selectedField?.props ?? selectedFieldType.defaultConfig()}
						onChange={updateValue}
                        table_uuid={relatedTable?.uuid ?? null}
					/>
				{:else}
					<Input
						type={fallbackInputType()}
						value={String(rule.value ?? "")}
						class="h-full border-0 px-0 shadow-none focus-visible:ring-0"
						placeholder="Valeur"
						oninput={updateFallbackValue}
					/>
				{/if}
			</div>
		{:else if selectedInsert}
			<div class="flex h-8 items-center rounded-md border border-input bg-muted/40 px-2 text-xs text-muted-foreground" title={selectedInsert.label}>
				{selectedInsert.label}
			</div>
		{/if}
	{:else}
		<div class="col-span-2 text-xs text-muted-foreground">Type de champ indisponible</div>
	{/if}
	{#if compatibleBindables.length > 0}
		<DropdownMenu.Root>
			<DropdownMenu.Trigger>
				{#snippet child({ props })}
					<Button
						{...props}
						variant="outline"
						size={selectedBindable ? 'sm' : 'icon-sm'}
						title={selectedBindable?.name ?? 'Lier une valeur'}
						aria-label={selectedBindable?.name ?? 'Lier une valeur'}
					>
						{#if selectedBindable}
							{selectedBindable.name}
						{:else}
							<Link2 class="size-3.5" />
						{/if}
					</Button>
				{/snippet}
			</DropdownMenu.Trigger>

			<DropdownMenu.Content align="start">
				<DropdownMenu.RadioGroup
					value={selectedBindable
						? `${selectedBindable.bind_type}:${selectedBindable.uuid}`
						: 'literal'}
					onValueChange={(value) => {
						if (value === 'literal') {
							updateBindable(null);
						} else {
							const item = compatibleBindables.find(
								(candidate) => `${candidate.bind_type}:${candidate.uuid}` === value
							);

							if (item) updateBindable(item);
						}
					}}
				>
					<DropdownMenu.RadioItem value="literal" closeOnSelect>Valeur fixe</DropdownMenu.RadioItem>

					{#each compatibleBindables as item (`${item.bind_type}:${item.uuid}`)}
						<DropdownMenu.RadioItem value={`${item.bind_type}:${item.uuid}`} closeOnSelect>
							{item.name}
						</DropdownMenu.RadioItem>
					{/each}
				</DropdownMenu.RadioGroup>
			</DropdownMenu.Content>
		</DropdownMenu.Root>
	{/if}
	<Button
		variant="ghost"
		size="icon-sm"
		class="text-muted-foreground"
		aria-label="Supprimer ce filtre"
		onclick={onRemove}
	>
		<X class="size-3" />
	</Button>
</div>
