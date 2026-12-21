<script>
	import { customTables } from '#lib/registry/custom-tables/custom-tables-registry.ts';
	import * as Select from '#lib/components/ui/select/index.js';
	import { Button } from '#lib/components/ui/button/index.js';
	import * as Empty from '#lib/components/ui/empty/index.js';

	let { table_uuid = $bindable(null) } = $props();

	const all_custom_tables = $derived(customTables.selectAll());
	const custom_table = $derived(customTables.get(table_uuid));

	const custom_tables = $derived(
		($all_custom_tables ?? []).map((custom_table) => ({
			value: custom_table.uuid,
			label: custom_table.plural_name
		}))
	);
</script>

<Select.Root type="single" bind:value={table_uuid} items={custom_tables}>
	<Select.Trigger>
		<Select.Value placeholder="Choisissé un tableau" />
	</Select.Trigger>
	<Select.Content>
		<Select.Group>
			<Select.Item value={null} label="Choisissé un tableau">
				Aucun
			</Select.Item>
            <Select.Separator></Select.Separator>
			<Select.Label>Tableaux</Select.Label>
			{#if custom_tables.length === 0}
				<Empty.Root class="bg-muted/30 p-2">
					<Empty.Header>
						<Empty.Title>Aucun tableau</Empty.Title>
						<Empty.Description class="max-w-xs text-pretty">
							Aucun tableau n'est disponible !
						</Empty.Description>
					</Empty.Header>
				</Empty.Root>
			{:else}
				{#each custom_tables as custom_table}
					<Select.Item value={custom_table.value} label={custom_table.label}>
						{custom_table.label}
					</Select.Item>
				{/each}
			{/if}
		</Select.Group>
	</Select.Content>
</Select.Root>
