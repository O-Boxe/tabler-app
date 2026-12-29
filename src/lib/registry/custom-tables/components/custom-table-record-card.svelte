<script lang="ts">
	import { Check, ChevronDown } from '@lucide/svelte';
	import Button from '#lib/components/ui/button/button.svelte';
	import RelationDisplay from '../../custom-table-fields/field-types/relation/components/RelationDisplay.svelte';
	import { customTables } from '../custom-tables-registry.ts';

	type TableRecord = {
		id: string | number;
		values: Record<string, unknown>;
	};

	type DisplayField = {
		uuid: string;
		name: string;
		normalized_name: string;
		field_type: string;
		props?: Record<string, unknown> | null;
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
		variant?: 'outline' | 'ghost';
		ariaLabel?: string;
		disabled?: boolean;
		required?: boolean;
		showChevron?: boolean;
		selected?: boolean;
		onSelect?: () => void;
	} = $props();

	const tables = customTables.selectAll();
	const table = $derived($tables.find((candidate) => candidate.uuid === tableUuid));
	const displayGroups = $derived.by((): DisplayField[][] => {
		if (!record) return [];

		const fields = table?.custom_fields ?? [];
		const idField = fields.find(
			(field) => field.field_type === 'id' || field.normalized_name === 'id'
		);
		const configuredGroups = table?.relation_display_fields;
		const groups = configuredGroups == null ? (idField ? [[idField.uuid]] : []) : configuredGroups;
		const resolved = groups
			.map((group) =>
				group
					.map((uuid) => fields.find((field) => field.uuid === uuid))
					.filter((field): field is DisplayField => Boolean(field))
					.filter((field) =>
						field.field_type === 'relation'
							? record.values[field.normalized_name] != null
							: valueLabel(record.values[field.normalized_name]) !== ''
					)
			)
			.filter((group) => group.length > 0);

		if (resolved.length > 0) return resolved;
		return idField ? [[idField]] : [];
	});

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
				{#each displayGroups as group, groupIndex (groupIndex)}
					<span class="flex min-w-0 flex-col text-left">
						{#each group as field (field.uuid)}
							{#if field.field_type === 'relation'}
								<span class="min-w-0 truncate">{valueLabel(record.values[field.normalized_name])}</span>
							{:else}
								<span class="min-w-0 truncate">{valueLabel(record.values[field.normalized_name])}</span>
							{/if}
						{/each}
					</span>
				{/each}
			</span>
		{:else}
			<span class="min-w-0 flex-1 truncate text-left">{placeholder}</span>
		{/if}
		{#if selected}
			<Check class="size-3 shrink-0 text-muted-foreground/70" aria-hidden="true" />
		{:else if showChevron}
			<ChevronDown class="size-3 shrink-0 text-muted-foreground/70" aria-hidden="true" />
		{/if}
	</Button>
{:else}
	<span class="flex min-w-0 flex-1 flex-col rounded-sm px-1" aria-label={record ? `Entrée #${record.id}` : ''}>
		{#each displayGroups as group, groupIndex (groupIndex)}
			<span class="flex min-w-0 flex-col">
				{#each group as field (field.uuid)}
					{#if field.field_type === 'relation'}
						<RelationDisplay
							value={record?.values[field.normalized_name] as string | number | null}
							config={field.props as { table_uuid: string }}
						/>
					{:else}
						<span class="min-w-0 truncate">{valueLabel(record?.values[field.normalized_name])}</span>
					{/if}
				{/each}
			</span>
		{/each}
	</span>
{/if}
