<script lang="ts">
	import * as Field from '#lib/components/ui/field/index.js';
	import { Input } from '#lib/components/ui/input/index.js';
	import { customTables } from '#lib/registry/custom-tables/custom-tables-registry.ts';
	import type { RelationFieldConfig } from '../types';

	let {
		config,
		onChange
	}: {
		config: RelationFieldConfig;
		onChange: (config: RelationFieldConfig) => void;
	} = $props();

	const tables = customTables.selectAll();
</script>

<Field.Field>
	<Field.Label for="relation-table">Table liée</Field.Label>
	{#if $tables.length > 0}
		<select
			id="relation-table"
			class="h-9 w-full rounded-md border border-input bg-background px-3 text-sm text-foreground shadow-xs outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
			value={config.table_uuid}
			onchange={(event) => onChange({ ...config, table_uuid: event.currentTarget.value })}
		>
			<option value="">Choisir une table</option>
			{#each $tables as table}
				<option value={table.uuid}>{table.singular_name}</option>
			{/each}
		</select>
	{:else}
		<Input
			id="relation-table"
			value={config.table_uuid}
			placeholder="UUID de la table"
			oninput={(event) => onChange({ ...config, table_uuid: event.currentTarget.value })}
		/>
	{/if}
	<Field.Description>La relation stocke l’identifiant de l’enregistrement lié.</Field.Description>
</Field.Field>
