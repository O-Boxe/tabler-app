<script lang="ts">
	import DatabaseIcon from '@lucide/svelte/icons/database';
	import { page } from '$app/state';
	import * as Sidebar from '#lib/components/ui/sidebar/index.js';
	import { customTables } from '#lib/registry/custom-tables/custom-tables-registry.ts';
	import { localizeHref, path } from '../path';
	import Button from './ui/button/button.svelte';
	import { Sheet } from '@lucide/svelte';

	const tables = customTables.selectAll();
</script>

{#if $tables.length > 0}
	<Sidebar.Group>
		<div class="flex items-center justify-between text-sm font-medium text-muted-foreground">
			<Sidebar.GroupLabel>Tableaux</Sidebar.GroupLabel>
			<Button variant="ghost" size="icon-xs" href={localizeHref(`${path.home}/tables`)}>
				<Sheet class="size-4"></Sheet>
			</Button>
		</div>
		<Sidebar.Menu>
			{#each $tables as table (table.uuid)}
				<Sidebar.MenuItem>
					<Sidebar.MenuButton
						isActive={page.params.table_uuid === table.uuid}
						tooltipContent={table.plural_name}
					>
						{#snippet child({ props })}
							<a href={localizeHref(`${path.home}/tables/${table.uuid}`)} {...props}>
								<DatabaseIcon />
								<span>{table.plural_name}</span>
							</a>
						{/snippet}
					</Sidebar.MenuButton>
				</Sidebar.MenuItem>
			{/each}
		</Sidebar.Menu>
	</Sidebar.Group>
{/if}
