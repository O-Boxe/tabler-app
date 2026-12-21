<script lang="ts">
	import { customTables } from '../custom-tables-registry';
	import AdvancedFilterGroup from './advanced-filter-group.svelte';
	import {
		createFilterGroup,
		parseApiFilter,
		serializeApiFilter,
		type ApiFilter,
		type FilterGroup
	} from './advanced-filter-types';

	let {
		tableUuid,
		filter = null,
		bindableValues = [],
		onChange
	}: {
		tableUuid: string;
		filter?: unknown;
		bindableValues?: import('./advanced-filter-types').BindableValue[];
		onChange?: (filter: ApiFilter) => void;
	} = $props();

	const tables = customTables.selectAll();
	const table = $derived($tables.find((candidate) => candidate.uuid === tableUuid));
	const fields = $derived(table?.custom_fields ?? []);

	let group = $state<FilterGroup>(createFilterGroup());
	let lastInputSignature = '';

	function inputSignature(filterValue: unknown) {
		const schema = fields.map(
			(field) => `${field.uuid}:${field.field_type}:${field.normalized_name}`
		);
		return `${tableUuid}:${schema.join('|')}:${JSON.stringify(bindableValues)}:${JSON.stringify(filterValue ?? null)}`;
	}

	$effect(() => {
		const signature = inputSignature(filter);
		if (signature === lastInputSignature) return;

		group = parseApiFilter(filter, fields, bindableValues);
		lastInputSignature = signature;
	});

	function updateGroup(updated: FilterGroup) {
		group = updated;
		const nextFilter = serializeApiFilter(updated, fields, bindableValues);
		lastInputSignature = inputSignature(nextFilter);
		onChange?.(nextFilter);
	}
</script>

{#if table}
	<AdvancedFilterGroup {group} {fields} {bindableValues} heading="Filtres avancés" onChange={updateGroup} />
{:else}
	<p class="text-sm text-muted-foreground">La table à filtrer est introuvable.</p>
{/if}
