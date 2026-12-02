<script lang="ts">
	import { X } from '@lucide/svelte';
	import Button from '#lib/components/ui/button/button.svelte';
	import * as DropdownMenu from '#lib/components/ui/dropdown-menu/index.js';
	import { Input } from '#lib/components/ui/input/index.js';
	import { customTableFieldTypes } from '../../custom-table-fields/custom-table-field-types-registry';
	import type { CustomTableField } from '../../custom-table-fields/custom-table-field-type';
	import { getFilterableFields, type FilterRule } from './advanced-filter-types';

	let {
		rule,
		fields,
		onChange,
		onRemove
	}: {
		rule: FilterRule;
		fields: CustomTableField[];
		onChange: (rule: FilterRule) => void;
		onRemove: () => void;
	} = $props();

	const availableFields = $derived(getFilterableFields(fields));
	const selectedField = $derived(fields.find((field) => field.uuid === rule.fieldUuid));
	const selectedFieldType = $derived(
		selectedField ? customTableFieldTypes.get(selectedField.field_type) : undefined
	);
	const InputComponent = $derived(selectedFieldType?.InputComponent);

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

	function selectField(fieldUuid: string) {
		const field = availableFields.find((candidate) => candidate.uuid === fieldUuid);
		const fieldType = field ? customTableFieldTypes.get(field.field_type) : undefined;
		const operator = fieldType?.filterOperators[0];
		if (!field || !operator) return;

		let value: unknown = null;
		if (field.field_type === 'text' || field.field_type === 'uuid' || field.field_type === 'id') {
			value = '';
		} else if (field.field_type === 'multiselect' || field.field_type === 'multi_select') {
			value = [];
		} else if (field.field_type === 'boolean') {
			value = false;
		}

		onChange({ ...rule, fieldUuid, operator, value });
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
</script>

<div
	class="grid min-w-0 grid-cols-[minmax(7rem,1fr)_minmax(7rem,1fr)_minmax(8rem,1.3fr)_auto] items-center gap-1.5"
>
	<DropdownMenu.Root>
		<DropdownMenu.Trigger>
			{#snippet child({ props })}
				<Button
					{...props}
					variant="outline"
					size="xs"
					class="w-full min-w-0 justify-between"
					aria-label="Choisir un champ"
				>
					<span class="truncate">{selectedField?.name ?? 'Champ'}</span>
				</Button>
			{/snippet}
		</DropdownMenu.Trigger>
		<DropdownMenu.Content align="start" class="max-h-64 overflow-y-auto">
			<DropdownMenu.RadioGroup value={rule.fieldUuid} onValueChange={selectField}>
				{#each availableFields as field (field.uuid)}
					{@const fieldType = customTableFieldTypes.get(field.field_type)}
					<DropdownMenu.RadioItem value={field.uuid} closeOnSelect>
						<span>{field.name}</span>
						<span class="ms-2 text-xs text-muted-foreground">{fieldType?.label}</span>
					</DropdownMenu.RadioItem>
				{/each}
			</DropdownMenu.RadioGroup>
		</DropdownMenu.Content>
	</DropdownMenu.Root>

	{#if selectedFieldType}
		<DropdownMenu.Root>
			<DropdownMenu.Trigger>
				{#snippet child({ props })}
					<Button
						{...props}
						variant="outline"
						size="xs"
						class="w-full min-w-0 justify-between"
						aria-label="Choisir une méthode de filtre"
					>
						<span class="truncate">{operatorLabels[rule.operator] ?? rule.operator}</span>
					</Button>
				{/snippet}
			</DropdownMenu.Trigger>
			<DropdownMenu.Content align="start">
				<DropdownMenu.RadioGroup
					value={rule.operator}
					onValueChange={(operator) => onChange({ ...rule, operator })}
				>
					{#each selectedFieldType.filterOperators as operator (operator)}
						<DropdownMenu.RadioItem value={operator} closeOnSelect>
							{operatorLabels[operator] ?? operator}
						</DropdownMenu.RadioItem>
					{/each}
				</DropdownMenu.RadioGroup>
			</DropdownMenu.Content>
		</DropdownMenu.Root>

		<div class="flex h-8 min-w-0 items-center rounded-md border border-input px-1.5">
			{#if InputComponent}
				<InputComponent
					value={rule.value}
					config={selectedField?.props ?? selectedFieldType.defaultConfig()}
					onChange={updateValue}
				/>
			{:else}
				<Input
					type={fallbackInputType()}
					value={String(rule.value ?? '')}
					class="h-full border-0 px-0 shadow-none focus-visible:ring-0"
					placeholder="Valeur"
					oninput={updateFallbackValue}
				/>
			{/if}
		</div>
	{:else}
		<div class="col-span-2 text-xs text-muted-foreground">Type de champ indisponible</div>
	{/if}

	<Button
		variant="ghost"
		size="icon-xs"
		class="text-muted-foreground"
		aria-label="Supprimer ce filtre"
		onclick={onRemove}
	>
		<X class="size-3" />
	</Button>
</div>
