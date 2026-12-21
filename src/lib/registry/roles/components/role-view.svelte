<script lang="ts">
	import { customTables } from '#lib/registry/custom-tables/custom-tables-registry.ts';
	import { Database, Check, X, ShieldCheck, Filter, Pen, Trash, ArrowUpRightIcon, Link2 } from '@lucide/svelte';

	import type { TableRole } from '../role-type';
	import { Button } from '#lib/components/ui/button/index.ts';
	import { localizeHref, path } from '#lib/path.js';
	import { del } from '#lib/api.js';
	import { toast } from 'svelte-sonner';
	import { goto } from '$app/navigation';
    import { Badge } from '#lib/components/ui/badge/index.ts';

	const recordPermissions = [
		{ key: 'read', label: 'Voir' },
		{ key: 'create', label: 'Créer' },
		{ key: 'update', label: 'Éditer' },
		{ key: 'delete', label: 'Supprimer' }
	] as const;

	const tablePermissions = [
		{ key: 'edit_general_settings', label: 'Éditer les paramètres du tableau' },
		{ key: 'edit_relation_settings', label: 'Éditer les paramètres de relation' },
		{ key: 'clear_records', label: 'Vider le tableau' },
		{ key: 'clear_column', label: 'Vider une colonne du tableau' },
		{ key: 'delete_table', label: 'Supprimer le tableau' }
	] as const;

	let {
		uuid = '',
		name = '',
		normalized_name = '',
		slug = '',
		table_roles = [],
		table_uuid = null
	}: {
		uuid?: string;
		name?: string;
		normalized_name?: string;
		slug?: string;
		table_roles?: TableRole[];
		table_uuid: string | null;
	} = $props();

	let tables = customTables.selectAll();

	const table = $derived(table_uuid ? customTables.select(table_uuid) : null);

	function getTableRole(tableUuid: string): TableRole | undefined {
		return table_roles.find((role) => role.table_uuid === tableUuid);
	}

	function countPermissions(role: TableRole | undefined): {
		enabled: number;
		total: number;
	} {
		if (!role) {
			return {
				enabled: 0,
				total: recordPermissions.length + tablePermissions.length
			};
		}

		const recordCount = recordPermissions.filter(
			(permission) => role.record_permissions[permission.key]
		).length;

		const tableCount = tablePermissions.filter(
			(permission) => role.table_permissions[permission.key]
		).length;

		return {
			enabled: recordCount + tableCount,
			total: recordPermissions.length + tablePermissions.length
		};
	}

	let summary = $derived.by(() => {
		let enabled = 0;
		let total = 0;
		let configuredTables = 0;

		for (const table of $tables) {
			const role = getTableRole(table.uuid);
			const counts = countPermissions(role);

			enabled += counts.enabled;
			total += counts.total;

			if (counts.enabled > 0) {
				configuredTables++;
			}
		}

		return {
			enabled,
			disabled: total - enabled,
			total,
			configuredTables,
			tableCount: $tables.length
		};
	});

	async function onDelete() {
		try {
			await del('/roles/' + uuid);
			goto(localizeHref(`${path.home}/roles`));
		} catch (error) {
			toast.error('Erreur !', {
				description: 'Erreur lors de la supression.'
			});
		}
	}
</script>

<div class="flex flex-col gap-6">
	<!-- Informations du rôle -->
	<div class="flex flex-col gap-3">
		<div class="flex items-center justify-between">
			<div class="flex items-center gap-x-3">
				<div>
					<p class="text-sm text-muted-foreground">Rôle</p>
					<h2 class="text-xl font-semibold">{name}</h2>
				</div>
				{#if $table}
					<Badge href={localizeHref(`${path.home}/tables/${$table.uuid}`)}>
						{$table.plural_name} <Link2 data-icon="inline-end" />
					</Badge>
				{/if}
			</div>
			<div class="flex items-center gap-x-1">
				<Button size="icon-sm" href={localizeHref(`${path.home}/roles/${uuid}/edit`)}>
					<Pen></Pen>
				</Button>
				<Button size="icon-sm" variant="destructive" onclick={onDelete}>
					<Trash></Trash>
				</Button>
			</div>
		</div>

		<div class="grid gap-3 sm:grid-cols-2">
			<div class="rounded-md border p-3">
				<p class="text-xs text-muted-foreground">Nom normalisé</p>
				<p class="mt-1 text-sm font-medium">{normalized_name}</p>
			</div>

			<div class="rounded-md border p-3">
				<p class="text-xs text-muted-foreground">Slug</p>
				<p class="mt-1 text-sm font-medium">{slug}</p>
			</div>
		</div>
	</div>

	<!-- Résumé général -->
	<div class="grid grid-cols-2 gap-3 sm:grid-cols-4">
		<div class="rounded-md border p-3">
			<p class="text-xs text-muted-foreground">Tables</p>
			<p class="mt-1 text-2xl font-semibold tabular-nums">
				{summary.tableCount}
			</p>
		</div>

		<div class="rounded-md border p-3">
			<p class="text-xs text-muted-foreground">Tables autorisées</p>
			<p class="mt-1 text-2xl font-semibold tabular-nums">
				{summary.configuredTables}
			</p>
		</div>

		<div class="rounded-md border p-3">
			<p class="text-xs text-muted-foreground">Autorisations accordées</p>
			<p class="mt-1 text-2xl font-semibold text-primary tabular-nums">
				{summary.enabled}
			</p>
		</div>

		<div class="rounded-md border p-3">
			<p class="text-xs text-muted-foreground">Autorisations refusées</p>
			<p class="mt-1 text-2xl font-semibold tabular-nums">
				{summary.disabled}
			</p>
		</div>
	</div>

	<!-- Liste des tables -->
	{#if $tables.length > 0}
		<div class="overflow-hidden rounded-md border border-border">
			<div class="flex items-center justify-between gap-2 border-b bg-muted p-3">
				<div class="flex items-center gap-2">
					<ShieldCheck class="size-4 text-muted-foreground" />
					<p class="text-sm font-medium">Autorisations par table</p>
				</div>

				<p class="text-xs text-muted-foreground">
					{summary.enabled} / {summary.total}
				</p>
			</div>

			{#each $tables as table (table.uuid)}
				{@const role = getTableRole(table.uuid)}
				{@const counts = countPermissions(role)}

				<div class="border-b border-border p-4 last:border-b-0">
					<!-- En-tête de table -->
					<div class="mb-4 flex items-center justify-between gap-3">
						<div class="flex min-w-0 items-center gap-2">
							<Database class="size-4 shrink-0 text-muted-foreground" />
							<p class="truncate font-medium">{table.plural_name}</p>
						</div>

						<div class="flex shrink-0 items-center gap-2">
							<span class="text-xs text-muted-foreground tabular-nums">
								{counts.enabled}/{counts.total}
							</span>

							{#if counts.enabled === counts.total}
								<span class="rounded-full bg-primary/10 px-2 py-1 text-xs text-primary">
									Tout autorisé
								</span>
							{:else if counts.enabled > 0}
								<span class="rounded-full bg-muted px-2 py-1 text-xs text-muted-foreground">
									Partiel
								</span>
							{:else}
								<span class="rounded-full bg-muted px-2 py-1 text-xs text-muted-foreground">
									Aucun accès
								</span>
							{/if}
						</div>
					</div>

					<div class="grid gap-5 md:grid-cols-2">
						<!-- Permissions des entrées -->
						<div class="flex flex-col gap-3">
							<p class="text-sm font-medium text-muted-foreground">Entrées</p>

							<div class="flex flex-col gap-2">
								{#each recordPermissions as permission}
									<div class="flex items-center justify-between gap-2">
										<span class="text-sm">{permission.label}</span>

										{#if role?.record_permissions[permission.key]}
											<span class="flex items-center gap-1 text-xs text-primary">
												<Check class="size-4" />
												Autorisé
											</span>
										{:else}
											<span class="flex items-center gap-1 text-xs text-muted-foreground">
												<X class="size-4" />
												Refusé
											</span>
										{/if}
									</div>
								{/each}
							</div>
						</div>

						<!-- Permissions de la table -->
						<div class="flex flex-col gap-3">
							<p class="text-sm font-medium text-muted-foreground">Paramètres de la table</p>

							<div class="flex flex-col gap-2">
								{#each tablePermissions as permission}
									<div class="flex items-center justify-between gap-2">
										<span class="text-sm">{permission.label}</span>

										{#if role?.table_permissions[permission.key]}
											<span class="flex items-center gap-1 text-xs text-primary">
												<Check class="size-4" />
												Autorisé
											</span>
										{:else}
											<span class="flex items-center gap-1 text-xs text-muted-foreground">
												<X class="size-4" />
												Refusé
											</span>
										{/if}
									</div>
								{/each}
							</div>
						</div>
					</div>

					<!-- Filtres personnalisés -->
					{#if role?.record_filters}
						<div class="mt-4 flex items-center gap-2 rounded-md bg-muted/50 p-3">
							<Filter class="size-4 shrink-0 text-muted-foreground" />
							<div>
								<p class="text-sm font-medium">Filtrage personnalisé</p>
								<p class="text-xs text-muted-foreground">
									Ce rôle possède des restrictions sur les entrées accessibles.
								</p>
							</div>
						</div>
					{/if}
				</div>
			{/each}
		</div>
	{:else}
		<div class="flex flex-col items-center gap-2 rounded-md border border-dashed p-8 text-center">
			<Database class="size-8 text-muted-foreground" />
			<p class="font-medium">Aucune table disponible</p>
			<p class="text-sm text-muted-foreground">
				Les autorisations de ce rôle ne sont associées à aucune table.
			</p>
		</div>
	{/if}
</div>
