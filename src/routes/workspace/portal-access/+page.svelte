<script lang="ts">
	import { DoorOpen, Pencil, Plus, Trash2 } from '@lucide/svelte';
	import * as Card from '#lib/components/ui/card/index.js';
	import * as Empty from '#lib/components/ui/empty/index.js';
	import * as Field from '#lib/components/ui/field/index.js';
	import * as Select from '#lib/components/ui/select/index.js';
	import { Button } from '#lib/components/ui/button/index.js';
	import { customTables } from '#lib/registry/custom-tables/custom-tables-registry.ts';
	import { portal_accesses } from '#lib/registry/portal-access/portal-accesses-registry.ts';
	import PortalAccessDialog from '#lib/registry/portal-access/components/portal-access-dialog.svelte';
	import type { CustomTable } from '#lib/registry/custom-tables/custom-table-type.ts';
	import type { PortalAccess } from '#lib/registry/portal-access/portal-access-type.ts';

	const allTables = customTables.selectAll();
	const allPortalAccesses = portal_accesses.selectAll();

	let dialogOpen = $state(false);
	let selectedTableUuid = $state<string | undefined>();

	const configuredTables = $derived(
		$allPortalAccesses
			.map((access) => ({ access, table: customTables.get(access.table_uuid) }))
			.filter(
				(item): item is { access: PortalAccess; table: NonNullable<typeof item.table> } =>
					!!item.table
			)
	);
	const configuredTableUuids = $derived(
		new Set($allPortalAccesses.map((access) => access.table_uuid))
	);
	const availableTables = $derived(
		$allTables.filter((table) => !configuredTableUuids.has(table.uuid))
	);

	function fieldName(table: CustomTable, uuid: string) {
		return table.custom_fields.find((field) => field.uuid === uuid)?.name ?? 'Non configuré';
	}

	function openDialog(tableUuid: string) {
		selectedTableUuid = tableUuid;
		dialogOpen = true;
	}

	function startAdding() {
		if (!selectedTableUuid) return;
		openDialog(selectedTableUuid);
	}
</script>

{#if selectedTableUuid}
	<PortalAccessDialog bind:open={dialogOpen} table_uuid={selectedTableUuid} />
{/if}

<div class="flex w-full items-center justify-center p-3 pt-20 sm:pt-30">
	<div class="flex w-full max-w-3xl flex-col gap-y-6">
		<div class="flex items-start justify-between gap-4">
			<div>
				<div class="flex items-center gap-2">
					<DoorOpen class="size-5 text-violet-500" />
					<h1 class="text-xl font-semibold">Accès au portail</h1>
				</div>
				<p class="mt-1 text-sm text-muted-foreground">
					Donnez à vos clients, contacts et travailleurs un accès personnalisé à vos tableaux, avec des autorisations adaptées à chacun.
				</p>
			</div>
		</div>

		<Card.Root class="gap-4 p-4">
			<Card.Header class="p-0">
				<Card.Title class="text-base">Ajouter un accès</Card.Title>
				<Card.Description>
					Sélectionnez un tableau pour configurer son accès au portail.
				</Card.Description>
			</Card.Header>
			<div class="flex flex-col gap-3 sm:flex-row sm:items-end">
				<Field.Field class="flex-1">
					<Field.Label for="portal-access-table">Tableau cible</Field.Label>
					<Select.Root
						type="single"
						bind:value={selectedTableUuid}
						items={availableTables.map((table) => ({
							value: table.uuid,
							label: table.plural_name
						}))}
					>
						<Select.Trigger id="portal-access-table" class="w-full">
							<Select.Value placeholder="Choisissez un tableau" />
						</Select.Trigger>
						<Select.Content>
							<Select.Group>
								<Select.Label>Tableaux disponibles</Select.Label>
								{#each availableTables as table}
									<Select.Item value={table.uuid} label={table.plural_name}>
										{table.plural_name}
									</Select.Item>
								{/each}
							</Select.Group>
						</Select.Content>
					</Select.Root>
				</Field.Field>
				<Button disabled={!selectedTableUuid || availableTables.length === 0} onclick={startAdding}>
					<Plus />
					Ajouter
				</Button>
			</div>
			{#if availableTables.length === 0}
				<p class="text-sm text-muted-foreground">Tous vos tableaux ont déjà un accès au portail.</p>
			{/if}
		</Card.Root>

		<section class="space-y-3">
			<div class="flex items-center justify-between">
				<h2 class="text-sm font-medium text-muted-foreground">Tableaux avec accès</h2>
				<span class="text-xs text-muted-foreground">{configuredTables.length} configuré(s)</span>
			</div>

			{#if configuredTables.length === 0}
				<Empty.Root class="rounded-xl border bg-card py-10">
					<Empty.Header>
						<Empty.Media variant="icon"><DoorOpen /></Empty.Media>
						<Empty.Title>Aucun accès au portail</Empty.Title>
						<Empty.Description>
							Ajoutez un accès en sélectionnant un tableau ci-dessus.
						</Empty.Description>
					</Empty.Header>
				</Empty.Root>
			{:else}
				<div class="grid gap-3">
					{#each configuredTables as { access, table }}
						<Card.Root class="gap-0 p-4">
							<div class="flex items-start justify-between gap-4">
								<div class="min-w-0">
									<Card.Title class="truncate text-base">{table.plural_name}</Card.Title>
									<Card.Description class="mt-1">
										Les utilisateurs autorisés peuvent accéder à ce tableau.
									</Card.Description>
								</div>
								<div class="flex shrink-0 gap-1">
									<Button
										variant="ghost"
										size="icon"
										aria-label="Modifier l'accès"
										onclick={() => openDialog(table.uuid)}
									>
										<Pencil />
									</Button>
								</div>
							</div>
							<div class="mt-4 grid gap-2 border-t pt-3 text-sm sm:grid-cols-3">
								<div>
									<p class="text-xs text-muted-foreground">Identifiant</p>
									<p class="truncate">{fieldName(table, access.login_field_uuid)}</p>
								</div>
								<div>
									<p class="text-xs text-muted-foreground">Compte activé</p>
									<p class="truncate">{fieldName(table, access.access_field_uuid)}</p>
								</div>
								<div>
									<p class="text-xs text-muted-foreground">Rôle</p>
									<p class="truncate">{fieldName(table, access.role_field_uuid)}</p>
								</div>
							</div>
						</Card.Root>
					{/each}
				</div>
			{/if}
		</section>
	</div>
</div>
