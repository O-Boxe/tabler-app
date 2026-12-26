<script lang="ts">
	import { Button } from '#lib/components/ui/button/index.ts';
	import { Field, FieldGroup, FieldLabel } from '#lib/components/ui/field/index.ts';
	import { Input } from '#lib/components/ui/input/index.ts';
	import { Checkbox } from '#lib/components/ui/checkbox/index.ts';

	import {
		DropdownMenu,
		DropdownMenuTrigger,
		DropdownMenuContent,
		DropdownMenuItem,
		DropdownMenuSeparator,
		DropdownMenuSub,
		DropdownMenuSubTrigger,
		DropdownMenuSubContent
	} from '#lib/components/ui/dropdown-menu/index.ts';

	import { customTables } from '#lib/registry/custom-tables/custom-tables-registry.ts';

	import {
		Database,
		MoreHorizontal,
		Check,
		ListChecks,
		LoaderCircle,
		Plus,
		Filter,
		X,
		FilterX
	} from '@lucide/svelte';

	import type { TableRole } from '../role-type';
	import ChooseCustomTable from '#lib/registry/custom-tables/components/choose-custom-table.svelte';
	import { customTableFields } from '#lib/registry/custom-table-fields/custom-table-fields-registry.ts';
	import * as Dialog from '#lib/components/ui/dialog/index.ts';
	import AdvancedFilter from '#lib/registry/custom-tables/components/advanced-filter.svelte';
	import type { BindableValue } from '#lib/registry/custom-tables/components/advanced-filter-types.ts';
	import { ButtonGroup } from '#lib/components/ui/button-group/index.ts';

	type RecordPermission = keyof TableRole['record_permissions'];
	type TablePermission = keyof TableRole['table_permissions'];

	type PermissionGroup = 'records' | 'table';

	const recordPermissions: {
		key: RecordPermission;
		label: string;
	}[] = [
		{ key: 'read', label: 'Voir' },
		{ key: 'create', label: 'Créer' },
		{ key: 'update', label: 'Éditer' },
		{ key: 'delete', label: 'Supprimer' }
	];

	const tablePermissions: {
		key: TablePermission;
		label: string;
	}[] = [
		{ key: 'edit_general_settings', label: 'Éditer les paramètres du tableau' },
		{ key: 'edit_relation_settings', label: 'Éditer les paramètres de relation' },
		{ key: 'clear_records', label: 'Vider le tableau' },
		{ key: 'clear_column', label: 'Vider une colonne du tableau' },
		{ key: 'delete_table', label: 'Supprimer le tableau' }
	];

	let {
		uuid,
		name = $bindable(''),
		normalized_name = $bindable(''),
		slug = $bindable(''),
		table_roles = $bindable([]),
		table_uuid = $bindable(null),
		onSubmit
	}: {
		uuid?: string;
		name?: string;
		normalized_name?: string;
		slug?: string;
		table_roles?: TableRole[];
		table_uuid?: string | null;
		onSubmit?: (data: {
			uuid?: string;
			name: string;
			normalized_name: string;
			slug: string;
			table_roles: TableRole[];
			table_uuid?: string | null;
		}) => void | Promise<void>;
	} = $props();

	const id = $props.id();

	let loading = $state(false);
	let errorMessage = $state<string | null>(null);

	let tables = customTables.selectAll();

	let table = $derived(table_uuid ? customTables.select(table_uuid) : null);

	let bindableTableField: BindableValue[] = $derived(
		($table?.custom_fields ?? []).map((custom_field) => ({
			field_type: custom_field.field_type,
			bind_type: 'portal_user_field',
			name: custom_field.name,
			uuid: custom_field.uuid
		}))
	);

	let advancedFilterDialogOpen = $state(false);

	let targetTableRoleUuid: null | string = $state(null);
	let draftAdvancedFilter: null | any = $state(null);

	let changeTableDialogOpen = $state(false);
	let resolveTableChange: ((confirmed: boolean) => void) | null = null;

	// Permissions par défaut
	function createDefaultTableRole(tableUuid: string): TableRole {
		return {
			table_uuid: tableUuid,

			record_permissions: {
				read: false,
				create: false,
				update: false,
				delete: false
			},

			record_filters: null,

			table_permissions: {
				edit_general_settings: false,
				edit_relation_settings: false,
				clear_records: false,
				clear_column: false,
				delete_table: false
			}
		};
	}

	// Récupérer ou initialiser les permissions d'une table
	function getTableRole(tableUuid: string): TableRole {
		return (
			table_roles.find((item) => item.table_uuid === tableUuid) ?? createDefaultTableRole(tableUuid)
		);
	}

	// Modifier une permission individuelle
	function setPermission(
		tableUuid: string,
		group: PermissionGroup,
		permission: string,
		value: boolean
	) {
		const role = getTableRole(tableUuid);

		if (group === 'records') {
			role.record_permissions[permission as RecordPermission] = value;
		} else {
			role.table_permissions[permission as TablePermission] = value;
		}

		// Déclencher la réactivité du tableau
		table_roles = [...table_roles];
	}

	// Vérifier si toutes les permissions d'un groupe sont activées
	function isGroupFullyChecked(tableUuid: string, group: PermissionGroup): boolean {
		const role = getTableRole(tableUuid);

		const permissions = group === 'records' ? recordPermissions : tablePermissions;

		const values = group === 'records' ? role.record_permissions : role.table_permissions;

		return permissions.every((permission) => values[permission.key]);
	}

	// Vérifier si au moins une permission est activée
	function isGroupPartiallyChecked(tableUuid: string, group: PermissionGroup): boolean {
		const role = getTableRole(tableUuid);

		const permissions = group === 'records' ? recordPermissions : tablePermissions;

		const values = group === 'records' ? role.record_permissions : role.table_permissions;

		return permissions.some((permission) => values[permission.key]);
	}

	// Activer ou désactiver toutes les permissions d'un groupe
	function setGroupPermissions(tableUuid: string, group: PermissionGroup, value: boolean) {
		const role = getTableRole(tableUuid);

		if (group === 'records') {
			for (const permission of recordPermissions) {
				role.record_permissions[permission.key] = value;
			}
		} else {
			for (const permission of tablePermissions) {
				role.table_permissions[permission.key] = value;
			}
		}

		table_roles = [...table_roles];
	}

	// Activer ou désactiver toutes les permissions d'une table
	function setAllPermissions(tableUuid: string, value: boolean) {
		setGroupPermissions(tableUuid, 'records', value);
		setGroupPermissions(tableUuid, 'table', value);
	}

	// Appliquer une permission à toutes les tables
	function setPermissionForAllTables(group: PermissionGroup, permission: string, value: boolean) {
		for (const table of $tables) {
			const role = getTableRole(table.uuid);

			if (group === 'records') {
				role.record_permissions[permission as RecordPermission] = value;
			} else {
				role.table_permissions[permission as TablePermission] = value;
			}
		}

		table_roles = [...table_roles];
	}

	// Appliquer un groupe de permissions à toutes les tables
	function setGroupPermissionsForAllTables(group: PermissionGroup, value: boolean) {
		for (const table of $tables) {
			setGroupPermissions(table.uuid, group, value);
		}

		table_roles = [...table_roles];
	}

	// Appliquer toutes les permissions à toutes les tables
	function setAllPermissionsForAllTables(value: boolean) {
		for (const table of $tables) {
			const role = getTableRole(table.uuid);

			for (const permission of recordPermissions) {
				role.record_permissions[permission.key] = value;
			}

			for (const permission of tablePermissions) {
				role.table_permissions[permission.key] = value;
			}
		}

		table_roles = [...table_roles];
	}

	// Vérifier si une permission est activée sur toutes les tables
	function isPermissionFullyCheckedForAllTables(
		group: PermissionGroup,
		permission: string
	): boolean {
		return (
			$tables.length > 0 &&
			$tables.every((table) => {
				const role = getTableRole(table.uuid);

				return group === 'records'
					? role.record_permissions[permission as RecordPermission]
					: role.table_permissions[permission as TablePermission];
			})
		);
	}

	// Vérifier si au moins une table possède une permission
	function isPermissionPartiallyCheckedForAllTables(
		group: PermissionGroup,
		permission: string
	): boolean {
		return $tables.some((table) => {
			const role = getTableRole(table.uuid);

			return group === 'records'
				? role.record_permissions[permission as RecordPermission]
				: role.table_permissions[permission as TablePermission];
		});
	}

	// Vérifier un groupe sur toutes les tables
	function isGroupFullyCheckedForAllTables(group: PermissionGroup): boolean {
		return $tables.length > 0 && $tables.every((table) => isGroupFullyChecked(table.uuid, group));
	}

	function isGroupPartiallyCheckedForAllTables(group: PermissionGroup): boolean {
		return $tables.some((table) => isGroupPartiallyChecked(table.uuid, group));
	}

	// Vérifier toutes les permissions de toutes les tables
	function areAllPermissionsFullyCheckedForAllTables(): boolean {
		return isGroupFullyCheckedForAllTables('records') && isGroupFullyCheckedForAllTables('table');
	}

	// Normalisation automatique
	$effect(() => {
		const normalized = name
			.normalize('NFD')
			.replace(/[\u0300-\u036f]/g, '')
			.toLowerCase()
			.trim()
			.replace(/[^a-z0-9]+/g, '_')
			.replace(/^_|_$/g, '');

		const generatedSlug = name
			.normalize('NFD')
			.replace(/[\u0300-\u036f]/g, '')
			.toLowerCase()
			.trim()
			.replace(/[^a-z0-9]+/g, '-')
			.replace(/^-|-$/g, '');

		normalized_name = normalized;
		slug = generatedSlug;
	});

	// Initialiser les permissions des tables disponibles
	$effect(() => {
		const existingUuids = new Set(table_roles.map((role) => role.table_uuid));

		const missingRoles = $tables
			.filter((table) => !existingUuids.has(table.uuid))
			.map((table) => createDefaultTableRole(table.uuid));

		if (missingRoles.length > 0) {
			table_roles = [...table_roles, ...missingRoles];
		}
	});

	async function login(event: SubmitEvent) {
		event.preventDefault();

		if (loading) return;

		loading = true;
		errorMessage = null;

		try {
			await onSubmit?.({
				uuid,
				name,
				normalized_name,
				slug,
				table_roles,
				table_uuid
			});
		} catch (error) {
			console.error(error);
			errorMessage = 'Une erreur est survenue lors de l’enregistrement.';
		} finally {
			loading = false;
		}
	}

	function applyAdvancedFiltre() {
		if (!targetTableRoleUuid) {
			return;
		}

		const role = getTableRole(targetTableRoleUuid);

		role.record_filters = draftAdvancedFilter;

		// Déclencher la réactivité du tableau
		table_roles = [...table_roles];
		advancedFilterDialogOpen = false;
	}

	function openToEditAdvancedFilter(tableUuid: string) {
		targetTableRoleUuid = tableUuid;

		const role = getTableRole(targetTableRoleUuid);
		draftAdvancedFilter = { ...(role.record_filters as object) };

		advancedFilterDialogOpen = true;
	}
	function deleteAdvancedFilter(tableUuid: string) {
		const role = getTableRole(tableUuid);

		role.record_filters = null;

		table_roles = [...table_roles];
	}

	async function beforeChangeTable(newTableUuid: string | null): Promise<boolean> {
		// Aucun filtre avancé : changement direct.
		const hasAdvancedFilters = table_roles.some((role) => role.record_filters !== null);

		if (!hasAdvancedFilters) return true;

		// Attendre la confirmation utilisateur.
		changeTableDialogOpen = true;

		return new Promise<boolean>((resolve) => {
			resolveTableChange = resolve;
		});
	}

	function confirmChangeTable() {
		// Supprimer tous les filtres avancés de tous les rôles.
		table_roles = table_roles.map((role) => ({
			...role,
			record_filters: null
		}));

		const resolve = resolveTableChange;
		resolveTableChange = null;
		changeTableDialogOpen = false;

		resolve?.(true);
	}

	function cancelChangeTable() {
		const resolve = resolveTableChange;
		resolveTableChange = null;
		changeTableDialogOpen = false;

		resolve?.(false);
	}
	$effect(() => {
		if (!changeTableDialogOpen && resolveTableChange) {
			const resolve = resolveTableChange;
			resolveTableChange = null;
			resolve(false);
		}
	});
</script>

<Dialog.Root bind:open={changeTableDialogOpen}>
	<Dialog.Content class="sm:max-w-md">
		<Dialog.Header>
			<Dialog.Title>Changer de tableau ?</Dialog.Title>
			<Dialog.Description>
				Attention, cette modification entraînera la suppression de tous les filtres avancés
				configurés sur les rôles de tableaux. Cette opération ne pourra pas être annulée.
			</Dialog.Description>
		</Dialog.Header>

		<Dialog.Footer>
			<Button variant="outline" onclick={cancelChangeTable}>Annuler</Button>

			<Button variant="destructive" onclick={confirmChangeTable}>Confirmer le changement</Button>
		</Dialog.Footer>
	</Dialog.Content>
</Dialog.Root>

<Dialog.Root bind:open={advancedFilterDialogOpen}>
	<Dialog.Content class="max-h-[85vh] overflow-y-auto sm:max-w-4xl">
		<Dialog.Header>
			<Dialog.Title>Filtres avancés</Dialog.Title>
			<Dialog.Description>
				Combinez des conditions avec ET ou OU, des groupes imbriqués et des champs liés.
			</Dialog.Description>
		</Dialog.Header>
		{#if table_uuid}
			<AdvancedFilter
				tableUuid={targetTableRoleUuid}
				filter={draftAdvancedFilter}
				bindableValues={bindableTableField}
				onChange={(filter) => {
					draftAdvancedFilter = filter;
				}}
			/>
		{/if}
		<Dialog.Footer>
			<Button onclick={() => (draftAdvancedFilter = null)} variant="ghost">
				<X class="size-3" />
				Effacer
			</Button>
			<Button variant="outline" onclick={() => (advancedFilterDialogOpen = false)}>Annuler</Button>
			<Button onclick={applyAdvancedFiltre}>Appliquer</Button>
		</Dialog.Footer>
	</Dialog.Content>
</Dialog.Root>

<form onsubmit={login}>
	<FieldGroup>
		<Field>
			<FieldLabel for="name-{id}">Nom</FieldLabel>
			<Input
				bind:value={name}
				id="name-{id}"
				placeholder="Administrateur"
				required
				disabled={loading}
			/>
		</Field>

		<Field>
			<FieldLabel for="normalized_name-{id}">Nom normalisé</FieldLabel>
			<Input
				bind:value={normalized_name}
				id="normalized_name-{id}"
				placeholder="administrateur"
				required
				disabled={loading}
			/>
		</Field>

		<Field>
			<FieldLabel for="slug-{id}">Slug</FieldLabel>
			<Input
				bind:value={slug}
				id="slug-{id}"
				placeholder="administrateur"
				required
				disabled={loading}
			/>
		</Field>
		<Field>
			<FieldLabel for="slug-{id}">Restreindre le role pour un tableau</FieldLabel>
			<ChooseCustomTable bind:table_uuid beforeChange={beforeChangeTable} />
		</Field>

		{#if $tables.length > 0}
			<div class="w-full overflow-clip rounded-md border border-border">
				<!-- Actions générales pour toutes les tables -->
				<div
					class="sticky top-0 z-2 flex items-center justify-between gap-2 border-b border-border bg-muted p-3"
				>
					<div class="flex min-w-0 items-center gap-2">
						<ListChecks class="size-4 shrink-0 text-muted-foreground" />
						<div class="min-w-0">
							<p class="text-sm font-medium">Toutes les tables</p>
							<p class="text-xs text-muted-foreground">Appliquer les permissions globalement</p>
						</div>
					</div>

					<DropdownMenu>
						<DropdownMenuTrigger>
							<Button type="button" variant="outline" size="sm" class="shrink-0" disabled={loading}>
								<MoreHorizontal class="mr-2 size-4" />
								Actions globales
							</Button>
						</DropdownMenuTrigger>

						<DropdownMenuContent align="end" class="w-72">
							<div class="flex items-center gap-2 px-2 py-1.5 text-sm font-medium">
								<Database class="size-4 text-muted-foreground" />
								Permissions de toutes les tables
							</div>

							<DropdownMenuSeparator />

							<!-- Toutes les permissions -->
							<DropdownMenuItem
								closeOnSelect={false}
								onSelect={() =>
									setAllPermissionsForAllTables(!areAllPermissionsFullyCheckedForAllTables())}
							>
								{#if areAllPermissionsFullyCheckedForAllTables()}
									<Check class="size-4 text-primary" />
								{:else}
									<div class="size-4" />
								{/if}
								Toutes les autorisations
							</DropdownMenuItem>

							<DropdownMenuSeparator />

							<!-- Sous-menu Entrées -->
							<DropdownMenuSub>
								<DropdownMenuSubTrigger>
									<div class="flex w-full items-center gap-2">
										<span>Entrées</span>

										{#if isGroupFullyCheckedForAllTables('records')}
											<Check class="ml-auto size-4 text-primary" />
										{:else if isGroupPartiallyCheckedForAllTables('records')}
											<span class="ml-auto size-1.5 rounded-full bg-primary" />
										{/if}
									</div>
								</DropdownMenuSubTrigger>

								<DropdownMenuSubContent>
									<DropdownMenuItem
										closeOnSelect={false}
										onSelect={() =>
											setGroupPermissionsForAllTables(
												'records',
												!isGroupFullyCheckedForAllTables('records')
											)}
									>
										{#if isGroupFullyCheckedForAllTables('records')}
											<Check class="size-4 text-primary" />
										{:else}
											<div class="size-4" />
										{/if}
										Toutes les permissions
									</DropdownMenuItem>

									<DropdownMenuSeparator />

									{#each recordPermissions as permission}
										<DropdownMenuItem
											closeOnSelect={false}
											onSelect={() =>
												setPermissionForAllTables(
													'records',
													permission.key,
													!isPermissionFullyCheckedForAllTables('records', permission.key)
												)}
										>
											{#if isPermissionFullyCheckedForAllTables('records', permission.key)}
												<Check class="size-4 text-primary" />
											{:else if isPermissionPartiallyCheckedForAllTables('records', permission.key)}
												<span class="size-1.5 rounded-full bg-primary" />
											{:else}
												<div class="size-4" />
											{/if}
											{permission.label}
										</DropdownMenuItem>
									{/each}
								</DropdownMenuSubContent>
							</DropdownMenuSub>

							<!-- Sous-menu Paramètres -->
							<DropdownMenuSub>
								<DropdownMenuSubTrigger>
									<div class="flex w-full items-center gap-2">
										<span>Paramètres des tables</span>

										{#if isGroupFullyCheckedForAllTables('table')}
											<Check class="ml-auto size-4 text-primary" />
										{:else if isGroupPartiallyCheckedForAllTables('table')}
											<span class="ml-auto size-1.5 rounded-full bg-primary" />
										{/if}
									</div>
								</DropdownMenuSubTrigger>

								<DropdownMenuSubContent>
									<DropdownMenuItem
										closeOnSelect={false}
										onSelect={() =>
											setGroupPermissionsForAllTables(
												'table',
												!isGroupFullyCheckedForAllTables('table')
											)}
									>
										{#if isGroupFullyCheckedForAllTables('table')}
											<Check class="size-4 text-primary" />
										{:else}
											<div class="size-4" />
										{/if}
										Toutes les permissions
									</DropdownMenuItem>

									<DropdownMenuSeparator />

									{#each tablePermissions as permission}
										<DropdownMenuItem
											closeOnSelect={false}
											onSelect={() =>
												setPermissionForAllTables(
													'table',
													permission.key,
													!isPermissionFullyCheckedForAllTables('table', permission.key)
												)}
										>
											{#if isPermissionFullyCheckedForAllTables('table', permission.key)}
												<Check class="size-4 text-primary" />
											{:else if isPermissionPartiallyCheckedForAllTables('table', permission.key)}
												<span class="size-1.5 rounded-full bg-primary" />
											{:else}
												<div class="size-4" />
											{/if}
											{permission.label}
										</DropdownMenuItem>
									{/each}
								</DropdownMenuSubContent>
							</DropdownMenuSub>
						</DropdownMenuContent>
					</DropdownMenu>
				</div>
				{#each $tables as table (table.uuid)}
					{@const role = getTableRole(table.uuid)}

					<div class="w-full border-border not-last:border-b">
						<!-- En-tête de la table -->
						<div class="flex w-full items-center justify-between gap-2 p-3">
							<div class="flex min-w-0 items-center gap-2">
								<Database class="size-4 shrink-0 text-muted-foreground" />
								<p class="truncate font-medium">{table.plural_name}</p>
							</div>

							<!-- Actions groupées -->
							<DropdownMenu>
								<DropdownMenuTrigger>
									<Button
										type="button"
										variant="ghost"
										size="icon"
										class="size-8 shrink-0"
										disabled={loading}
										aria-label="Actions groupées"
									>
										<MoreHorizontal class="size-4" />
									</Button>
								</DropdownMenuTrigger>

								<DropdownMenuContent align="end" class="w-64">
									<div class="flex items-center gap-2 px-2 py-1.5 text-sm font-medium">
										<ListChecks class="size-4 text-muted-foreground" />
										Actions groupées
									</div>

									<DropdownMenuSeparator />

									<!-- Toutes les permissions -->
									<DropdownMenuItem
										closeOnSelect={false}
										onSelect={() =>
											setAllPermissions(
												table.uuid,
												!isGroupFullyChecked(table.uuid, 'records') ||
													!isGroupFullyChecked(table.uuid, 'table')
											)}
									>
										{#if isGroupFullyChecked(table.uuid, 'records') && isGroupFullyChecked(table.uuid, 'table')}
											<Check class="size-4 text-primary" />
										{:else}
											<div class="size-4" />
										{/if}
										Toutes les autorisations
									</DropdownMenuItem>

									<DropdownMenuSeparator />

									<!-- Sous-menu Entrées -->
									<DropdownMenuSub>
										<DropdownMenuSubTrigger>
											<div class="flex w-full items-center gap-2">
												<span>Entrées</span>
												{#if isGroupFullyChecked(table.uuid, 'records')}
													<Check class="ml-auto size-4 text-primary" />
												{:else if isGroupPartiallyChecked(table.uuid, 'records')}
													<span class="ml-auto size-1.5 rounded-full bg-primary" />
												{/if}
											</div>
										</DropdownMenuSubTrigger>

										<DropdownMenuSubContent>
											<DropdownMenuItem
												closeOnSelect={false}
												onSelect={() =>
													setGroupPermissions(
														table.uuid,
														'records',
														!isGroupFullyChecked(table.uuid, 'records')
													)}
											>
												{#if isGroupFullyChecked(table.uuid, 'records')}
													<Check class="size-4 text-primary" />
												{:else}
													<div class="size-4" />
												{/if}
												Toutes les permissions
											</DropdownMenuItem>

											<DropdownMenuSeparator />

											{#each recordPermissions as permission}
												<DropdownMenuItem
													closeOnSelect={false}
													onSelect={() =>
														setPermission(
															table.uuid,
															'records',
															permission.key,
															!role.record_permissions[permission.key]
														)}
												>
													{#if role.record_permissions[permission.key]}
														<Check class="size-4 text-primary" />
													{:else}
														<div class="size-4" />
													{/if}
													{permission.label}
												</DropdownMenuItem>
											{/each}
										</DropdownMenuSubContent>
									</DropdownMenuSub>

									<!-- Sous-menu Paramètres -->
									<DropdownMenuSub>
										<DropdownMenuSubTrigger>
											<div class="flex w-full items-center gap-2">
												<span>Paramètres de la table</span>
												{#if isGroupFullyChecked(table.uuid, 'table')}
													<Check class="ml-auto size-4 text-primary" />
												{:else if isGroupPartiallyChecked(table.uuid, 'table')}
													<span class="ml-auto size-1.5 rounded-full bg-primary" />
												{/if}
											</div>
										</DropdownMenuSubTrigger>

										<DropdownMenuSubContent>
											<DropdownMenuItem
												closeOnSelect={false}
												onSelect={() =>
													setGroupPermissions(
														table.uuid,
														'table',
														!isGroupFullyChecked(table.uuid, 'table')
													)}
											>
												{#if isGroupFullyChecked(table.uuid, 'table')}
													<Check class="size-4 text-primary" />
												{:else}
													<div class="size-4" />
												{/if}
												Toutes les permissions
											</DropdownMenuItem>

											<DropdownMenuSeparator />

											{#each tablePermissions as permission}
												<DropdownMenuItem
													closeOnSelect={false}
													onSelect={() =>
														setPermission(
															table.uuid,
															'table',
															permission.key,
															!role.table_permissions[permission.key]
														)}
												>
													{#if role.table_permissions[permission.key]}
														<Check class="size-4 text-primary" />
													{:else}
														<div class="size-4" />
													{/if}
													{permission.label}
												</DropdownMenuItem>
											{/each}
										</DropdownMenuSubContent>
									</DropdownMenuSub>
								</DropdownMenuContent>
							</DropdownMenu>
						</div>

						<div class="flex w-full flex-col gap-4 p-4 pt-1">
							<!-- Permissions sur les entrées -->
							<div class="flex flex-col gap-2">
								<div class="flex items-center justify-between gap-2">
									<p class="text-sm font-medium">Entrées</p>

									{#if isGroupFullyChecked(table.uuid, 'records')}
										<span class="flex items-center gap-1 text-xs text-primary">
											<Check class="size-3.5" />
											Tout autorisé
										</span>
									{/if}
								</div>

								<div class="flex flex-wrap gap-x-4 gap-y-2">
									{#each recordPermissions as permission}
										{@const checkboxId = `${id}-${table.uuid}-${permission.key}`}

										<Field class="w-fit" orientation="horizontal">
											<Checkbox
												id={checkboxId}
												checked={role.record_permissions[permission.key]}
												onCheckedChange={(checked) =>
													setPermission(table.uuid, 'records', permission.key, checked === true)}
											/>
											<FieldLabel for={checkboxId}>
												{permission.label}
											</FieldLabel>
										</Field>
									{/each}
								</div>
							</div>

							<!-- Permissions sur la structure -->
							<div class="flex flex-col gap-2">
								<div class="flex items-center justify-between gap-2">
									<p class="text-sm font-medium">Paramètres de la table</p>

									{#if isGroupFullyChecked(table.uuid, 'table')}
										<span class="flex items-center gap-1 text-xs text-primary">
											<Check class="size-3.5" />
											Tout autorisé
										</span>
									{/if}
								</div>

								<div class="flex flex-col gap-2">
									{#each tablePermissions as permission}
										{@const checkboxId = `${id}-${table.uuid}-${permission.key}`}

										<Field class="w-fit" orientation="horizontal">
											<Checkbox
												id={checkboxId}
												checked={role.table_permissions[permission.key]}
												onCheckedChange={(checked) =>
													setPermission(table.uuid, 'table', permission.key, checked === true)}
											/>
											<FieldLabel for={checkboxId}>
												{permission.label}
											</FieldLabel>
										</Field>
									{/each}
								</div>
							</div>
							<!-- filtres custom -->
							<div class="flex flex-col gap-2">
								<div class="flex items-center justify-between gap-2">
									<div>
										<p class="text-sm font-medium">Filtres avancées</p>
										<p class="text-sm text-muted-foreground">
											Restreindre l'accès aux ressources a l'aide de filtre avancées
										</p>
									</div>
									{#if role.record_filters === null}
										<Button
											onclick={() => {
												targetTableRoleUuid = role.table_uuid;
												draftAdvancedFilter = null;
												advancedFilterDialogOpen = true;
											}}
											variant="secondary"
											size="icon-sm"
										>
											<Filter></Filter>
										</Button>
									{:else}
										<ButtonGroup>
											<Button
												onclick={() => {
													openToEditAdvancedFilter(role.table_uuid);
												}}
												variant="secondary"
												size="icon-sm"
											>
												<Filter></Filter>
											</Button>
											<Button
												onclick={() => {
													deleteAdvancedFilter(role.table_uuid);
												}}
												variant="destructive"
												size="icon-sm"
											>
												<FilterX></FilterX>
											</Button>
										</ButtonGroup>
									{/if}
								</div>
							</div>
						</div>
					</div>
				{/each}
			</div>
		{/if}

		{#if errorMessage}
			<p class="text-sm text-destructive">{errorMessage}</p>
		{/if}

		<div class="flex w-full items-center justify-end">
			<Button type="submit" class="w-fit" disabled={loading}>
				{#if loading}
					<LoaderCircle class="mr-2 size-4 animate-spin" />
					Enregistrement...
				{:else}
					{uuid ? 'Enregistrer les modifications' : 'Créer'}
				{/if}
			</Button>
		</div>
	</FieldGroup>
</form>
