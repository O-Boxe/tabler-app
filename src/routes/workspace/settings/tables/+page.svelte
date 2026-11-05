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
	import { path } from '../../../../lib/path';

	const allTables = customTables.selectAll();

	let open = $state(false);
</script>

<CreateTableDialog bind:open></CreateTableDialog>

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
                <h3 class="text-muted-foreground">Tableaux</h3>
                <Button
				onclick={() => {
					open = true;
				}}>Créer un tableau</Button
			>
            </div>

			{#each $allTables as table}
				<a href="{path.home}/settings/tables/{table.uuid}" class="flex justify-between gap-x-1 rounded-2xl px-3 py-2 hover:bg-muted">
					<h5>{table.plural_name}</h5>
					<div class="flex items-center gap-x-3">
						{@render stat(table.custom_fields.length, 'total_fields')}
						{@render stat(
							table.custom_fields.filter((c) => c.is_required).length,
							'require_fields'
						)}
						{@render stat(table.custom_fields.filter((c) => c.is_unique).length, 'unique_fields')}
					</div>
				</a>
			{/each}
		</div>
	</div>
{/if}

{#snippet stat(number, type)}
	<Tooltip.Provider>
		<Tooltip.Root>
			<Tooltip.Trigger class="flex items-center gap-x-0.5">
				<h6 class="text-secondary-foreground">{number}</h6>
				{#if type === 'total_fields'}
					<Columns2 class="size-4 text-muted-foreground"></Columns2>
				{:else if type === 'require_fields'}
					<CircleDot class="size-4 text-muted-foreground"></CircleDot>
				{:else if type === 'unique_fields'}
					<FingerprintPattern class="size-4 text-muted-foreground"></FingerprintPattern>
				{/if}
			</Tooltip.Trigger>
			<Tooltip.Content>
				<h6>
					{#if type === 'total_fields'}
						Nombre de colonne
					{:else if type === 'require_fields'}
						Nombre de colonne obligatoire
					{:else if type === 'unique_fields'}
						Nombre de colonne unique
					{/if}
				</h6>
			</Tooltip.Content>
		</Tooltip.Root>
	</Tooltip.Provider>
{/snippet}
