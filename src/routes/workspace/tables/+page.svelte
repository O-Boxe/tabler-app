<script lang="ts">
	import ArrowUpRightIcon from '@lucide/svelte/icons/arrow-up-right';
	import Sheet from '@lucide/svelte/icons/sheet';
	import Columns2 from '@lucide/svelte/icons/columns-2';
	import FingerprintPattern from '@lucide/svelte/icons/fingerprint-pattern';
	import CircleDot from '@lucide/svelte/icons/circle-dot';
	import * as Empty from '#lib/components/ui/empty/index.js';
	import { Button } from '#lib/components/ui/button/index.js';
	import * as Tooltip from '#lib/components/ui/tooltip/index.js';
	import { buttonVariants } from '#lib/components/ui/button/index.js';

	import { customTables } from '#lib/registry/custom-tables/custom-tables-registry';
	import CreateTableDialog from '#lib/registry/custom-tables/components/create-table-dialog.svelte';
	import { path } from '../../../lib/path';
	import TableRow from '#lib/registry/custom-tables/components/table-row.svelte';
	import { registerCustomTables } from '#lib/registry/custom-tables/custom-tables-registry.ts';

	const allTables = customTables.selectAll();

	let open = $state(false);
</script>

<CreateTableDialog bind:open onCreate={() => { registerCustomTables() }}></CreateTableDialog>

{#if $allTables.length <= 0}
	<Empty.Root>
		<Empty.Header>
			<Empty.Media variant="icon">
				<Sheet />
			</Empty.Media>
			<Empty.Title>Aucun tableaux</Empty.Title>
			<Empty.Description>
				Vous n'avez pour l'instant aucun tableaux. Commencer par créer un tableau pour stocker vos
				données.
			</Empty.Description>
		</Empty.Header>
		<Empty.Content class="flex-row justify-center gap-2">
			<Button
				onclick={() => {
					open = true;
				}}>Créer un tableau</Button
			>
		</Empty.Content>
		<!-- <Button variant="link" href="##" class="text-muted-foreground" size="sm">
		Learn More <ArrowUpRightIcon />
	</Button> -->
	</Empty.Root>
{:else}
	<div class="flex w-full items-center justify-center p-3 pt-30">
		<div class="flex w-full max-w-xl flex-col gap-y-3">
			<div class="flex items-center justify-between w-full">
                <div class="flex items-center gap-2">
					<Sheet class="size-5 text-green-500" />
					<h1 class="text-xl font-semibold">Tableaux</h1>
				</div>
                <Button
				onclick={() => {
					open = true;
				}}>Créer un tableau</Button
			>
            </div>

			{#each $allTables as table}
				<TableRow {table}></TableRow>
			{/each}
		</div>
	</div>
{/if}
