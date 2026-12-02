<script>
	import { del, put } from '#lib/api.js';
	import { goto } from '$app/navigation';
	import * as AlertDialog from '#lib/components/ui/alert-dialog/index.js';
	import Button from '#lib/components/ui/button/button.svelte';
	import * as ButtonGroup from '#lib/components/ui/button-group/index.js';
	import * as DropdownMenu from '#lib/components/ui/dropdown-menu/index.js';
	import {
		registerCustomTables,
		customTables
	} from '#lib/registry/custom-tables/custom-tables-registry.ts';
	import { customTableFieldTypes } from '#lib/registry/custom-table-fields/custom-table-field-types-registry.ts';
	import {
		Plus,
		Check,
		X,
		ChevronLeft,
		ChevronRight,
		ChevronDown,
		Settings2,
		Edit,
		Trash2,
		Eraser,
		Link2
	} from '@lucide/svelte';
	import { toast } from 'svelte-sonner';
	import { path } from '#lib/path.js';
	import RelationMetadataDialog from './relation-metadata-dialog.svelte';
	import TableDetailsDialog from './table-details-dialog.svelte';

	let {
		ctx = $bindable(null),
		addMode = $bindable(false),
		edited = $bindable({}),
		rows = $bindable(null)
	} = $props();

	let clearTableDialogOpen = $state(false);
	let deleteTableDialogOpen = $state(false);
	let relationMetadataDialogOpen = $state(false);
	let tableDetailsDialogOpen = $state(false);

	function saveRelationMetadata(metadata) {
		ctx.table = { ...ctx.table, ...metadata };
		customTables.update(ctx.table.uuid, metadata);
	}

	function saveTableDetails(details) {
		ctx.table = { ...ctx.table, ...details };
		customTables.update(ctx.table.uuid, details);
	}

	function clearTable() {
		toast.promise(
			(async () => {
				await del(`/custom-tables/${ctx.table.uuid}/records`);
				edited = {};
				ctx.offset = 0;
				await ctx.reload();
				clearTableDialogOpen = false;
			})(),
			{
				loading: 'Vidage de la table...',
				position: 'top-center',
				success: 'La table a été vidée.',
				error: (error) => error?.response?.data?.error ?? 'Impossible de vider la table.'
			}
		);
	}

	function deleteTable() {
		toast.promise(
			(async () => {
				await del(`/custom-tables/${ctx.table.uuid}`);
				await registerCustomTables();
				await goto(`${path.home}/settings/tables`);
			})(),
			{
				loading: 'Suppression de la table...',
				position: 'top-center',
				success: 'La table a été supprimée.',
				error: (error) => error?.response?.data?.error ?? 'Impossible de supprimer la table.'
			}
		);
	}
</script>

<AlertDialog.Root bind:open={clearTableDialogOpen}>
	<AlertDialog.Content size="sm">
		<AlertDialog.Header>
			<AlertDialog.Media class="bg-destructive/10 text-destructive dark:bg-destructive/20">
				<Eraser />
			</AlertDialog.Media>
			<AlertDialog.Title>Vider la table ?</AlertDialog.Title>
			<AlertDialog.Description>
				Tous les enregistrements de « {ctx.table.plural_name} » seront supprimés. Cette action est irréversible.
			</AlertDialog.Description>
		</AlertDialog.Header>
		<AlertDialog.Footer>
			<AlertDialog.Cancel variant="outline">Annuler</AlertDialog.Cancel>
			<AlertDialog.Action variant="destructive" onclick={clearTable}>Vider</AlertDialog.Action>
		</AlertDialog.Footer>
	</AlertDialog.Content>
</AlertDialog.Root>

<AlertDialog.Root bind:open={deleteTableDialogOpen}>
	<AlertDialog.Content size="sm">
		<AlertDialog.Header>
			<AlertDialog.Media class="bg-destructive/10 text-destructive dark:bg-destructive/20">
				<Trash2 />
			</AlertDialog.Media>
			<AlertDialog.Title>Supprimer la table ?</AlertDialog.Title>
			<AlertDialog.Description>
				La table « {ctx.table.plural_name} », ses colonnes et tous ses enregistrements seront supprimés.
				Cette action est irréversible.
			</AlertDialog.Description>
		</AlertDialog.Header>
		<AlertDialog.Footer>
			<AlertDialog.Cancel variant="outline">Annuler</AlertDialog.Cancel>
			<AlertDialog.Action variant="destructive" onclick={deleteTable}>Supprimer</AlertDialog.Action>
		</AlertDialog.Footer>
	</AlertDialog.Content>
</AlertDialog.Root>

<div class="sticky bottom-0 left-0 flex w-full flex-col border-t border-border bg-background">
	<!-- verifier si edited a une rowuuid avec des nouvelle valeur ou pas -->
	{#if Object.values(edited).find((editedRow) => Object.keys(editedRow).length > 0)}
		<div class="flex items-center justify-between border-b border-border p-1">
			<span class="text-sm text-orange-500">Vous avez des modifications non sauvegardées</span>

			<div class="flex items-center gap-x-1">
				<Button
					onclick={() => {
						edited = {};
					}}
					variant="outline"
					size="xs"
					aria-label="éditer"
				>
					<X></X>
					Annuler
				</Button>
				<Button
					onclick={async () => {
						const promises = Object.entries(edited).map(async ([rowId, editedRow]) => {
							return put(`/custom-tables/${ctx.table.uuid}/records/${rowId}`, editedRow);
						});

						toast.promise(Promise.all(promises), {
							loading: 'Sauvegarde en cours...',
							position: 'top-center',
							success: () => {
								edited = {};
								ctx.reload();
								return `Modifications sauvegardées avec succès !`;
							},
							error: (err) => {
								return `Erreur lors de la sauvegarde des modifications.`;
							}
						});
					}}
					size="xs"
					aria-label="éditer"
				>
					<Check></Check>
					Sauvegarder
				</Button>
			</div>
		</div>
	{/if}
	<div class="flex items-center justify-between p-1">
		<Button
			onclick={() => {
				addMode = true;
			}}
			variant="outline"
			size="xs"
			aria-label="éditer"
		>
			<Plus></Plus>
			Ajouter
		</Button>
		<div class="flex items-center gap-2">
			<ButtonGroup.Root>
				<Button
					onclick={async () => {
						ctx.offset = Math.max(0, ctx.offset - ctx.limit);
						await ctx.reload();
					}}
					variant="outline"
					size="icon-xs"
					disabled={ctx.offset === 0}
					aria-label="Page précédente"
				>
					<ChevronLeft></ChevronLeft>
				</Button>
				<Button variant="outline" size="xs" disabled aria-label="Page actuelle">
					{ctx.total === 0 ? 0 : Math.floor(ctx.offset / ctx.limit) + 1} / {Math.ceil(
						ctx.total / ctx.limit
					)}
				</Button>
				<Button
					onclick={async () => {
						ctx.offset += ctx.limit;
						await ctx.reload();
					}}
					variant="outline"
					size="icon-xs"
					disabled={!rows || ctx.offset + ctx.limit >= ctx.total}
					aria-label="Page suivante"
				>
					<ChevronRight></ChevronRight>
				</Button>
			</ButtonGroup.Root>
			<DropdownMenu.Root>
				<DropdownMenu.Trigger>
					{#snippet child({ props })}
						<Button {...props} variant="outline" size="xs" aria-label="Nombre de lignes par page">
							{ctx.limit} lignes
							<ChevronDown class="size-3" />
						</Button>
					{/snippet}
				</DropdownMenu.Trigger>
				<DropdownMenu.Content side="top" align="end">
					<DropdownMenu.Label>Nombre de lignes par page</DropdownMenu.Label>
					{#each ctx.pageSizeOptions as pageSize}
						<DropdownMenu.Item
							onclick={async () => {
								await ctx.setLimit(pageSize);
							}}
						>
							<span>{pageSize} lignes</span>
							{#if ctx.limit === pageSize}
								<Check class="ml-auto" />
							{/if}
						</DropdownMenu.Item>
					{/each}
				</DropdownMenu.Content>
			</DropdownMenu.Root>
		</div>
		<div class="flex items-center gap-1">
			<h5>{ctx.table.plural_name}</h5>
			<DropdownMenu.Root>
				<DropdownMenu.Trigger>
					{#snippet child({ props })}
						<Button {...props} variant="ghost" size="icon-xs" aria-label="Paramètres de la table">
							<Settings2 />
						</Button>
					{/snippet}
				</DropdownMenu.Trigger>
				<DropdownMenu.Content side="top" align="end" class="w-45">
				<DropdownMenu.Item onclick={() => (tableDetailsDialogOpen = true)}>
								<Edit />
								Général
							</DropdownMenu.Item>
					<DropdownMenu.Sub>
						<DropdownMenu.SubTrigger>
							<Settings2 />
							Configuration
						</DropdownMenu.SubTrigger>
						<DropdownMenu.SubContent>
							<DropdownMenu.Item onclick={() => (relationMetadataDialogOpen = true)}>
								<Link2 />
								Relation
							</DropdownMenu.Item>
						</DropdownMenu.SubContent>
					</DropdownMenu.Sub>
					<DropdownMenu.Item
						onclick={() => {
							clearTableDialogOpen = true;
						}}
					>
						<Eraser />
						Vider la table
					</DropdownMenu.Item>

					<DropdownMenu.Item
						variant="destructive"
						onclick={() => {
							deleteTableDialogOpen = true;
						}}
					>
						<Trash2 />
						Supprimer la table
					</DropdownMenu.Item>
				</DropdownMenu.Content>
			</DropdownMenu.Root>
		</div>
	</div>
</div>

<RelationMetadataDialog
	bind:open={relationMetadataDialogOpen}
	table={ctx.table}
	onSaved={saveRelationMetadata}
/>

<TableDetailsDialog
	bind:open={tableDetailsDialogOpen}
	table={ctx.table}
	onSaved={saveTableDetails}
/>
