<script lang="ts">
	import { customTables } from '#lib/registry/custom-tables/custom-tables-registry.ts';
	import * as DropdownMenu from '#lib/components/ui/dropdown-menu/index.js';
	import { Button } from '#lib/components/ui/button/index.js';
	import { Check, ChevronDown } from '@lucide/svelte';

	let {
		table_uuid = $bindable(null),
		beforeChange
	}: {
		table_uuid?: string | null;
		beforeChange?: (newValue: string | null, oldValue: string | null) => Promise<boolean> | boolean;
	} = $props();

	let isChanging = $state(false);

	const all_custom_tables = $derived(customTables.selectAll());
	const custom_table = $derived(table_uuid ? customTables.select(table_uuid) : null);

	async function handleValueChange(newValue: string) {
		if (newValue === table_uuid || isChanging) return;

		isChanging = true;

		try {
			const confirmed = beforeChange ? await beforeChange(newValue, table_uuid) : true;

			if (confirmed) {
				table_uuid = newValue;
			}
		} finally {
			isChanging = false;
		}
	}
</script>

<DropdownMenu.Root>
	<DropdownMenu.Trigger>
		<Button variant="outline" size="sm" class="w-full justify-between">
			{$custom_table?.plural_name ?? 'Choisir un tableau'}
			<ChevronDown class="text-muted-foreground"></ChevronDown>
		</Button>
	</DropdownMenu.Trigger>

	<DropdownMenu.Content>
		{#each $all_custom_tables ?? [] as table (table.uuid)}
			<DropdownMenu.Item onSelect={() => handleValueChange(table.uuid)}>
				{table.plural_name}
				{#if table.uuid === table_uuid}
					<Check></Check>
				{/if}
			</DropdownMenu.Item>
		{/each}
	</DropdownMenu.Content>
</DropdownMenu.Root>
