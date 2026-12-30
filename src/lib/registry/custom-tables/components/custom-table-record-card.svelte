<script lang="ts">
	import { Check, ChevronDown } from '@lucide/svelte';
	import Button from '#lib/components/ui/button/button.svelte';
	import { customTables } from '../custom-tables-registry.ts';
	import RelationDisplay from '#lib/registry/custom-table-fields/field-types/relation/components/RelationDisplay.svelte';
	import type { RelationFieldConfig, RelationFieldValue } from '#lib/registry/custom-table-fields/field-types/relation/types';

	type TableField = {
		uuid: string;
		normalized_name: string;
		field_type: string;
		props?: Record<string, unknown> | null;
	};

	type TableRecord = {
		id: string | number;
		values: Record<string, unknown>;
	};

	let {
		record,
		tableUuid,
		asButton = false,
		triggerProps = {},
		placeholder = '',
		variant = 'outline',
		ariaLabel,
		disabled = false,
		required = false,
		showChevron = true,
		selected = false,
		onSelect
	}: {
		record: TableRecord | null;
		tableUuid: string;
		asButton?: boolean;
		triggerProps?: Record<string, unknown>;
		placeholder?: string;
		variant?: "outline" | "ghost"
		ariaLabel?: string;
		disabled?: boolean;
		required?: boolean;
		showChevron?: boolean;
		selected?: boolean;
		onSelect?: () => void;
	} = $props();

	const tables = customTables.selectAll();
	const table = $derived($tables.find((candidate) => candidate.uuid === tableUuid));
	const displayGroups = $derived.by(() => {
		if (!record) return [];

		const fields: TableField[] = table?.custom_fields ?? [];
		const idField = fields.find(
			(field) => field.field_type === 'id' || field.normalized_name === 'id'
		);
		const configuredGroups = table?.relation_display_fields;
		const groups = configuredGroups == null ? (idField ? [[idField.uuid]] : []) : configuredGroups;

		const validGroups = groups
			.map((group) => group.filter((uuid) => fields.some((field) => field.uuid === uuid)))
			.filter((group) => group.length > 0);

		return validGroups.length > 0 ? validGroups : idField ? [[idField.uuid]] : [];
	});
	const displayLines = $derived(
		displayGroups.map((group) =>
			group
				.map((uuid) => {
					const field = table?.custom_fields?.find((candidate) => candidate.uuid === uuid);
					return field ? valueLabel(record?.values[field.normalized_name]) : '';
				})
				.filter(Boolean)
				.join(' ')
		)
	);
	function valueLabel(value: unknown): string {
		if (typeof value === 'string' || typeof value === 'number') return String(value);
		if (typeof value === 'boolean') return value ? 'Oui' : 'Non';
		if (Array.isArray(value)) return value.map(valueLabel).filter(Boolean).join(', ');
		return '';
	}
</script>

{#if asButton}
	<Button
		{...triggerProps}
		{variant}
		size="xs"
		class="h-auto min-h-6 w-full min-w-0 justify-between rounded-sm px-1 py-1"
		{disabled}
		aria-required={required}
		aria-label={ariaLabel}
		onclick={onSelect}
	>
		{#if record}
			<span class="flex min-w-0 flex-1 flex-col">
				{#each displayLines as line, index (index)}
					<span class="min-w-0 truncate whitespace-nowrap text-left">{line}</span>
				{/each}
			</span>
		{:else}
			<span class="min-w-0 flex-1 truncate whitespace-nowrap text-left">{placeholder}</span>
		{/if}
		{#if selected}
			<Check class="size-3 shrink-0 text-muted-foreground/70" aria-hidden="true" />
		{:else if showChevron}
			<ChevronDown class="size-3 shrink-0 text-muted-foreground/70" aria-hidden="true" />
		{/if}
	</Button>
{:else}
	<div
		class="flex min-w-0 flex-1 flex-col rounded-sm px-1"
		aria-label={displayLines.join(' ')}
	>
		{#each displayGroups as group, groupIndex (groupIndex)}
			<div class="flex min-w-0 flex-nowrap items-center gap-x-1 overflow-hidden">
				{#each group as fieldUuid (fieldUuid)}
					{@const field = table?.custom_fields?.find((candidate) => candidate.uuid === fieldUuid)}
					{@const fieldValue = field ? record?.values[field.normalized_name] : null}
					{#if field?.field_type === 'relation' && fieldValue != null}
						<span class="min-w-0 max-w-full truncate whitespace-nowrap">
							<RelationDisplay
								value={fieldValue as RelationFieldValue}
								config={(field.props ?? {}) as RelationFieldConfig}
							/>
						</span>
					{:else if field}
						<span class="min-w-0 truncate whitespace-nowrap">{valueLabel(fieldValue)}</span>
					{/if}
				{/each}
			</div>
		{/each}
	</div>
{/if}
