<script lang="ts">
	import { onMount } from 'svelte';
	import { page } from '$app/state';
	import { Button } from '#lib/components/ui/button/index.js';
	import { Input } from '#lib/components/ui/input/index.js';
	import * as Sidebar from '#lib/components/ui/sidebar/index.js';
	import * as Collapsible from '#lib/components/ui/collapsible/index.js';
	import * as Dialog from '#lib/components/ui/dialog/index.js';
	import * as DropdownMenu from '#lib/components/ui/dropdown-menu/index.js';
	import {
		customTables,
		registerCustomTables
	} from '#lib/registry/custom-tables/custom-tables-registry';
	import CreateTableDialog from '#lib/registry/custom-tables/components/create-table-dialog.svelte';
	import { dashboardApi, subscribeDashboardSheets } from '#lib/registry/dashboard/dashboard-api';
	import type { DashboardSheet } from '#lib/registry/dashboard/dashboard-types';
	import { localizeHref, path } from '#lib/path.js';
	import {
		hiddenCustomTables,
		navigationGroupContents,
		navigationGroups,
		registerNavigation
	} from '../navigation-registry';
	import { navigationApi } from '../navigation-api';
	import type { NavigationGroup, NavigationGroupContent } from '../navigation-types';
	import {
		Database,
		GripVertical,
		LayoutDashboard,
		Folder,
		Plus,
		Pencil,
		Trash2,
		Eye,
		EyeOff,
		X,
		Check,
		ChevronRight,
		FolderPlusCorner,
		MoreHorizontal,
		ArrowUpRight,
		Home
	} from '@lucide/svelte';

	let { mode = 'settings' }: { mode?: 'settings' | 'sidebar' } = $props();
	const groups = navigationGroups.selectAll();
	const tables = customTables.selectAll();
	const hidden = hiddenCustomTables.selectAll();
	const contents = navigationGroupContents.selectAll();
	let sheets = $state<DashboardSheet[]>([]);
	let loading = $state(true);
	let error = $state('');
	let newGroupName = $state('');
	let createDialogOpen = $state(false);
	let createSheetDialogOpen = $state(false);
	let createTableDialogOpen = $state(false);
	let newSheetName = $state('');
	let hiddenDialogOpen = $state(false);
	let editMode = $state(false);
	let editingGroup = $state<string | null>(null);
	let editingName = $state('');
	let dragging = $state<{ kind: 'table' | 'sheet'; uuid: string; fromGroup?: string } | null>(null);
	let draggingGroup = $state<string | null>(null);
	let groupDropIndicator = $state<{ uuid: string; side: 'before' | 'after' } | null>(null);
	let dropTarget = $state<string | null>(null);
	let dropIndicator = $state<{
		groupUuid: string;
		kind: 'table' | 'sheet';
		uuid: string;
		side: 'before' | 'after';
	} | null>(null);

	const isSettings = $derived(mode === 'settings');
	function isActive(kind: 'table' | 'sheet', uuid: string) {
		const target = localizeHref(
			`${path.home}/${kind === 'table' ? 'tables' : 'dashboards'}/${uuid}`
		);
		const currentPath = page.url.pathname.endsWith('/')
			? page.url.pathname.slice(0, -1)
			: page.url.pathname;
		const targetPath = target.endsWith('/') ? target.slice(0, -1) : target;
		return currentPath === targetPath;
	}
	const groupedTables = $derived(
		new Set($contents.flatMap((c) => c.tables.map((t) => t.table_uuid)))
	);
	const groupedSheets = $derived(
		new Set($contents.flatMap((c) => c.sheets.map((s) => s.dashboard_sheet_uuid)))
	);
	const visibleTables = $derived($tables.filter((t) => !$hidden.some((h) => h.uuid === t.uuid)));
	const ungroupedTables = $derived(visibleTables.filter((t) => !groupedTables.has(t.uuid)));
	const ungroupedSheets = $derived(sheets.filter((s) => !groupedSheets.has(s.uuid)));

	type NavigationDisplayItem = { kind: 'table' | 'sheet'; uuid: string; position: number };
	function groupItems(content: NavigationGroupContent | undefined): NavigationDisplayItem[] {
		if (!content) return [];
		return [
			...content.tables.map((item) => ({
				kind: 'table' as const,
				uuid: item.table_uuid,
				position: item.position
			})),
			...content.sheets.map((item) => ({
				kind: 'sheet' as const,
				uuid: item.dashboard_sheet_uuid,
				position: item.position
			}))
		].sort((a, b) => a.position - b.position);
	}

	onMount(() => {
		void initialize();
		return subscribeDashboardSheets(() => {
			void loadSheets();
		});
	});
	async function initialize() {
		try {
			await Promise.all([registerNavigation(), loadSheets()]);
		} catch {
			error = 'Impossible de charger la navigation.';
		} finally {
			loading = false;
		}
	}
	async function loadSheets() {
		sheets = await dashboardApi.sheets();
	}
	async function createSheet(): Promise<boolean> {
		const name = newSheetName.trim();
		if (!name) return false;
		try {
			await dashboardApi.createSheet(name);
			newSheetName = '';
			await loadSheets();
			return true;
		} catch {
			error = 'Impossible de créer la feuille de calcul.';
			return false;
		}
	}
	function contentFor(groupUuid: string) {
		return $contents.find((c) => c.group_uuid === groupUuid);
	}
	function startGroupDrag(event: DragEvent, groupUuid: string) {
		if (!editMode) {
			event.preventDefault();
			return;
		}
		dragging = null;
		dropTarget = null;
		dropIndicator = null;
		groupDropIndicator = null;
		draggingGroup = groupUuid;
		event.dataTransfer?.setData('text/plain', JSON.stringify({ kind: 'group', uuid: groupUuid }));
		if (event.dataTransfer) event.dataTransfer.effectAllowed = 'move';
	}
	async function dropGroupOnGroup(event: DragEvent, targetUuid: string, targetIndex: number) {
		if (!editMode || !draggingGroup) return;
		event.preventDefault();
		event.stopPropagation();
		const sourceUuid = draggingGroup;
		draggingGroup = null;
		groupDropIndicator = null;
		if (sourceUuid === targetUuid) return;
		const ordered = [...$groups].sort((a, b) => a.position - b.position);
		const originalOrder = ordered.map((group) => group.uuid);
		const sourceIndex = ordered.findIndex((group) => group.uuid === sourceUuid);
		if (sourceIndex < 0) return;
		const bounds = (event.currentTarget as HTMLElement).getBoundingClientRect();
		const insertAfter = event.clientY >= bounds.top + bounds.height / 2;
		let insertAt = targetIndex + (insertAfter ? 1 : 0);
		const [moved] = ordered.splice(sourceIndex, 1);
		if (sourceIndex < insertAt) insertAt -= 1;
		ordered.splice(Math.max(0, Math.min(insertAt, ordered.length)), 0, moved);
		if (ordered.every((group, index) => group.uuid === originalOrder[index])) return;
		try {
			for (let index = 0; index < ordered.length; index++) {
				if (ordered[index].position !== index) {
					await navigationApi.updateGroup(ordered[index].uuid, { position: index });
				}
			}
			await registerNavigation();
		} catch {
			error = 'Impossible de réorganiser les groupes.';
		}
	}
	function startDrag(event: DragEvent, kind: 'table' | 'sheet', uuid: string, fromGroup?: string) {
		if (!isSettings && !editMode) {
			event.preventDefault();
			return;
		}
		dragging = { kind, uuid, fromGroup };
		event.dataTransfer?.setData('text/plain', JSON.stringify({ kind, uuid, fromGroup }));
		if (event.dataTransfer) event.dataTransfer.effectAllowed = 'move';
	}
	function dragOver(event: DragEvent, target: string) {
		if (!isSettings && !editMode) return;
		event.preventDefault();
		dropTarget = target;
		if (event.dataTransfer) event.dataTransfer.dropEffect = 'move';
	}
	async function dropInGroup(event: DragEvent, groupUuid: string, position = 0) {
		if (!isSettings && !editMode) return;
		event.preventDefault();
		const raw = event.dataTransfer?.getData('text/plain');
		let item = dragging;
		if (raw) {
			try {
				item = JSON.parse(raw);
			} catch {
				/* ignore invalid drag payload */
			}
		}
		dragging = null;
		dropTarget = null;
		dropIndicator = null;
		if (!item) return;

		const targetItems = groupItems(contentFor(groupUuid));
		const sourceIndex = targetItems.findIndex(
			(entry) => entry.kind === item.kind && entry.uuid === item.uuid
		);
		let targetPosition = position;

		// Normalize the insertion index after removing the item from its current position.
		if (sourceIndex >= 0 && sourceIndex < targetPosition) targetPosition -= 1;
		targetPosition = Math.max(
			0,
			Math.min(targetPosition, targetItems.length - (sourceIndex >= 0 ? 1 : 0))
		);

		// The item is already in this group at the requested position: do not call the API.
		if (sourceIndex === targetPosition) return;

		try {
			if (item.kind === 'table')
				await navigationApi.moveTable(item.uuid, {
					group_uuid: groupUuid,
					position: targetPosition
				});
			else
				await navigationApi.moveSheet(item.uuid, {
					group_uuid: groupUuid,
					position: targetPosition
				});
			await registerNavigation();
		} catch {
			error = 'Impossible de déplacer cet élément.';
		}
	}
	function clearEntryDropIndicator(
		event: DragEvent,
		groupUuid: string,
		kind: 'table' | 'sheet',
		uuid: string
	) {
		const element = event.currentTarget as HTMLElement;
		const relatedTarget = event.relatedTarget as Node | null;
		if (relatedTarget && element.contains(relatedTarget)) return;
		if (
			dropIndicator?.groupUuid === groupUuid &&
			dropIndicator.kind === kind &&
			dropIndicator.uuid === uuid
		) {
			dropIndicator = null;
		}
	}
	function showEntryDropIndicator(
		event: DragEvent,
		groupUuid: string,
		kind: 'table' | 'sheet',
		uuid: string
	) {
		if ((!isSettings && !editMode) || draggingGroup) {
			dropIndicator = null;
			return;
		}
		event.preventDefault();
		event.stopPropagation();
		const element = event.currentTarget as HTMLElement;
		const bounds = element.getBoundingClientRect();
		dropIndicator = {
			groupUuid,
			kind,
			uuid,
			side: event.clientY >= bounds.top + bounds.height / 2 ? 'after' : 'before'
		};
		if (event.dataTransfer) event.dataTransfer.dropEffect = 'move';
	}
	async function dropOnEntry(
		event: DragEvent,
		groupUuid: string,
		kind: 'table' | 'sheet',
		uuid: string,
		targetIndex: number
	) {
		if (draggingGroup) {
			const orderedGroups = [...$groups].sort((a, b) => a.position - b.position);
			const targetGroupIndex = orderedGroups.findIndex((group) => group.uuid === groupUuid);
			await dropGroupOnGroup(event, groupUuid, targetGroupIndex);
			return;
		}
		event.preventDefault();
		event.stopPropagation();
		const element = event.currentTarget as HTMLElement;
		const bounds = element.getBoundingClientRect();
		const insertAfter = event.clientY >= bounds.top + bounds.height / 2;
		const item = dragging;
		let position = targetIndex + (insertAfter ? 1 : 0);
		dropIndicator = null;
		await dropInGroup(event, groupUuid, position);
	}
	async function dropOutside(event: DragEvent) {
		if (!isSettings && !editMode) return;
		event.preventDefault();
		const raw = event.dataTransfer?.getData('text/plain');
		let item = dragging;
		if (raw) {
			try {
				item = JSON.parse(raw);
			} catch {
				/* ignore */
			}
		}
		dragging = null;
		dropTarget = null;
		if (!item?.fromGroup) return;
		try {
			if (item.kind === 'table') await navigationApi.unlinkTable(item.fromGroup, item.uuid);
			else await navigationApi.unlinkSheet(item.fromGroup, item.uuid);
			await registerNavigation();
		} catch {
			error = 'Impossible de retirer cet élément du groupe.';
		}
	}
	async function createGroup(): Promise<boolean> {
		const name = newGroupName.trim();
		if (!name) return false;
		try {
			await navigationApi.createGroup(name, $groups.length);
			newGroupName = '';
			await registerNavigation();
			return true;
		} catch {
			error = 'Impossible de créer le groupe.';
			return false;
		}
	}
	function beginRename(group: NavigationGroup) {
		editingGroup = group.uuid;
		editingName = group.name;
	}
	async function saveRename(uuid: string) {
		const name = editingName.trim();
		if (!name) return;
		try {
			await navigationApi.updateGroup(uuid, { name });
			editingGroup = null;
			await registerNavigation();
		} catch {
			error = 'Impossible de renommer le groupe.';
		}
	}
	async function deleteGroup(group: NavigationGroup) {
		if (
			!confirm(
				`Supprimer le groupe « ${group.name} » ? Les éléments seront retirés du groupe, pas supprimés.`
			)
		)
			return;
		try {
			await navigationApi.deleteGroup(group.uuid);
			await registerNavigation();
		} catch {
			error = 'Impossible de supprimer le groupe.';
		}
	}
	async function hideTable(uuid: string) {
		try {
			await navigationApi.hideTable(uuid);
			await registerNavigation();
		} catch {
			error = 'Impossible de masquer ce tableau.';
		}
	}
	async function showTable(uuid: string) {
		try {
			await navigationApi.showTable(uuid);
			await registerNavigation();
		} catch {
			error = 'Impossible de réafficher ce tableau.';
		}
	}
</script>

{#if loading}
	<p class="p-4 text-sm text-muted-foreground">Chargement de la navigation…</p>
{:else}
	<div class={isSettings ? 'w-full space-y-5' : 'space-y-1'}>
		{#if error}<p class="text-sm text-destructive" role="alert">{error}</p>{/if}
		{#if isSettings}
			<div class="flex flex-wrap items-center gap-2">
				<Input
					class="max-w-sm"
					placeholder="Nom du nouveau groupe"
					bind:value={newGroupName}
					onkeydown={(e) => e.key === 'Enter' && createGroup()}
				/>
				<Button onclick={createGroup} disabled={!newGroupName.trim()}
					><Plus class="mr-2 size-4" />Créer un groupe</Button
				>
			</div>
		{:else}
			<div class="flex h-7 items-center justify-between gap-2 px-2 py-0">
				<Sidebar.GroupLabel class="px-0">Navigation</Sidebar.GroupLabel>
				{#if editMode}
					<Button
						size="sm"
						variant="secondary"
						class="h-7 gap-1.5 px-2 text-xs"
						onclick={() => {
							editMode = false;
							dragging = null;
							dropTarget = null;
							dropIndicator = null;
						}}
					>
						<Check class="size-3.5" />
						Quitter le mode édition
					</Button>
				{:else}
					<DropdownMenu.Root>
						<DropdownMenu.Trigger>
							{#snippet child({ props })}
								<Button
									{...props}
									size="icon"
									variant="ghost"
									class="size-7"
									aria-label="Options de navigation"
								>
									<MoreHorizontal class="size-4" />
								</Button>
							{/snippet}
						</DropdownMenu.Trigger>
						<DropdownMenu.Content align="end" class="w-60">
							<DropdownMenu.Item onSelect={() => (createTableDialogOpen = true)}>
								<Database class="mr-2 size-4" />
								Créer un tableau
							</DropdownMenu.Item>
							<DropdownMenu.Item
								onSelect={() => {
									newSheetName = '';
									createSheetDialogOpen = true;
								}}
							>
								<LayoutDashboard class="mr-2 size-4" />
								Créer une feuille de calcul
							</DropdownMenu.Item>
							<DropdownMenu.Separator />
							<DropdownMenu.Label class="px-2 py-1.5 text-xs font-medium text-muted-foreground">
								Navigation
							</DropdownMenu.Label>
							<DropdownMenu.Item
								onSelect={() => {
									newGroupName = '';
									createDialogOpen = true;
								}}
							>
								<FolderPlusCorner class="mr-2 size-4" />
								Créer un groupe
							</DropdownMenu.Item>
							<DropdownMenu.Item onSelect={() => (hiddenDialogOpen = true)}>
								<EyeOff class="mr-2 size-4" />
								Onglets masqués
								{#if $hidden.length > 0}
									<span class="ml-auto text-xs text-muted-foreground">{$hidden.length}</span>
								{/if}
							</DropdownMenu.Item>
							<DropdownMenu.Item
								onSelect={() => {
									editMode = true;
									dragging = null;
									dropTarget = null;
									dropIndicator = null;
								}}
							>
								<Pencil class="mr-2 size-4" />
								Modifier la navigation
							</DropdownMenu.Item>
						</DropdownMenu.Content>
					</DropdownMenu.Root>
				{/if}
			</div>
			<CreateTableDialog
				bind:open={createTableDialogOpen}
				onCreate={async () => {
					await registerCustomTables();
					await registerNavigation();
				}}
			/>
			<Dialog.Root bind:open={createDialogOpen}>
				<Dialog.Content class="sm:max-w-sm">
					<Dialog.Header>
						<Dialog.Title>Créer un groupe</Dialog.Title>
						<Dialog.Description>Ajoutez un groupe à votre barre de navigation.</Dialog.Description>
					</Dialog.Header>
					<Input
						placeholder="Nom du groupe"
						bind:value={newGroupName}
						onkeydown={async (e) => {
							if (e.key === 'Enter' && (await createGroup())) createDialogOpen = false;
						}}
					/>
					<Dialog.Footer>
						<Button variant="outline" onclick={() => (createDialogOpen = false)}>Annuler</Button>
						<Button
							disabled={!newGroupName.trim()}
							onclick={async () => {
								if (await createGroup()) createDialogOpen = false;
							}}>Créer</Button
						>
					</Dialog.Footer>
				</Dialog.Content>
			</Dialog.Root>
			<Dialog.Root bind:open={createSheetDialogOpen}>
				<Dialog.Content class="sm:max-w-sm">
					<Dialog.Header>
						<Dialog.Title>Ajouter une feuille de calcul</Dialog.Title>
						<Dialog.Description
							>Donnez un nom à votre nouvelle feuille de calcul.</Dialog.Description
						>
					</Dialog.Header>
					<Input
						placeholder="Nom de la feuille"
						bind:value={newSheetName}
						onkeydown={async (e) => {
							if (e.key === 'Enter' && (await createSheet())) createSheetDialogOpen = false;
						}}
					/>
					<Dialog.Footer>
						<Button variant="outline" onclick={() => (createSheetDialogOpen = false)}
							>Annuler</Button
						>
						<Button
							disabled={!newSheetName.trim()}
							onclick={async () => {
								if (await createSheet()) createSheetDialogOpen = false;
							}}>Créer</Button
						>
					</Dialog.Footer>
				</Dialog.Content>
			</Dialog.Root>
			<Dialog.Root bind:open={hiddenDialogOpen}>
				<Dialog.Content class="sm:max-w-md">
					<Dialog.Header>
						<Dialog.Title>Tableaux masqués</Dialog.Title>
						<Dialog.Description
							>Réaffichez les tableaux que vous avez retirés de la navigation.</Dialog.Description
						>
					</Dialog.Header>
					<div class="max-h-80 space-y-1 overflow-y-auto">
						{#each $hidden as item (item.uuid)}
							{@const table = $tables.find((t) => t.uuid === item.uuid)}
							{#if table}
								<div class="flex items-center gap-2 rounded-md px-2 py-2 text-sm hover:bg-muted">
									<Database class="size-4 text-muted-foreground" />
									<span class="min-w-0 flex-1 truncate">{table.plural_name}</span>
									<Button
										size="icon"
										variant="secondary"
										class="size-8"
										aria-label={`Afficher ${table.plural_name} dans la navigation`}
										title="Afficher dans la navigation"
										onclick={() => showTable(table.uuid)}
									>
										<Eye class="size-4" />
									</Button>
									<Button
										href={localizeHref(`${path.home}/tables/${table.uuid}`)}
										onclick={() => {
											hiddenDialogOpen = false;
										}}
										size="icon"
										variant="secondary"
										class="size-8"
										aria-label={`Ouvrir ${table.plural_name}`}
										title="Ouvrir le tableau"
									>
										<ArrowUpRight class="size-4" />
									</Button>
								</div>
							{/if}
						{/each}
						{#if $hidden.length === 0}<p class="py-6 text-center text-sm text-muted-foreground">
								Aucun tableau masqué.
							</p>{/if}
					</div>
				</Dialog.Content>
			</Dialog.Root>
		{/if}
		<Sidebar.Group>
			<Sidebar.MenuButton>
				<Home></Home>
				<a href={localizeHref('/workspace')}>
					<span>Accueil</span>
				</a>
			</Sidebar.MenuButton>
		</Sidebar.Group>
		{#each $groups as group (group.uuid)}
			{@const content = contentFor(group.uuid)}
			{@const items = groupItems(content)}
			{#if isSettings}
				<section
					class="rounded-lg border bg-card transition-colors {dropTarget === group.uuid && dragging
						? 'border-primary bg-primary/10 ring-2 ring-primary'
						: ''}"
					ondragover={(e) => {
						if (editMode && draggingGroup) {
							e.preventDefault();
							const bounds = (e.currentTarget as HTMLElement).getBoundingClientRect();
							groupDropIndicator = {
								uuid: group.uuid,
								side: e.clientY >= bounds.top + bounds.height / 2 ? 'after' : 'before'
							};
						} else if (dragging) {
							e.preventDefault();
							dropTarget = group.uuid;
						}
					}}
					ondragleave={() => {
						if (dropTarget === group.uuid) dropTarget = null;
					}}
					ondrop={(e) => dropInGroup(e, group.uuid, items.length)}
				>
					<header class="flex items-center gap-2 border-b px-3 py-2">
						<Folder class="size-4 text-muted-foreground" />
						{#if editingGroup === group.uuid}
							<Input
								class="h-8 max-w-xs"
								bind:value={editingName}
								onkeydown={(e) => e.key === 'Enter' && saveRename(group.uuid)}
							/>
							<Button
								size="icon"
								variant="ghost"
								onclick={() => saveRename(group.uuid)}
								aria-label="Enregistrer"><Check class="size-4" /></Button
							>
							<Button
								size="icon"
								variant="ghost"
								onclick={() => (editingGroup = null)}
								aria-label="Annuler"><X class="size-4" /></Button
							>
						{:else}
							<strong class="min-w-0 flex-1 truncate text-sm">{group.name}</strong>
							<Button
								size="icon"
								variant="ghost"
								onclick={() => beginRename(group)}
								aria-label="Renommer le groupe"><Pencil class="size-4" /></Button
							>
							<Button
								size="icon"
								variant="ghost"
								class="text-destructive"
								onclick={() => deleteGroup(group)}
								aria-label="Supprimer le groupe"><Trash2 class="size-4" /></Button
							>
						{/if}
					</header>
					<div class="min-h-12 space-y-1 p-2">
						{#each items as entry, index (`${entry.kind}-${entry.uuid}`)}
							{@const table =
								entry.kind === 'table' ? $tables.find((t) => t.uuid === entry.uuid) : undefined}
							{@const sheet =
								entry.kind === 'sheet' ? sheets.find((s) => s.uuid === entry.uuid) : undefined}
							<div
								draggable={isSettings || editMode}
								ondragstart={(e) => startDrag(e, entry.kind, entry.uuid, group.uuid)}
								ondragend={() => {
									dragging = null;
									dropTarget = null;
									dropIndicator = null;
								}}
								ondragover={(e) => showEntryDropIndicator(e, group.uuid, entry.kind, entry.uuid)}
								ondragleave={(e) => clearEntryDropIndicator(e, group.uuid, entry.kind, entry.uuid)}
								ondrop={(e) => dropOnEntry(e, group.uuid, entry.kind, entry.uuid, index)}
								class={`relative flex items-center gap-2 rounded-md px-2 py-1.5 text-sm hover:bg-muted ${isActive(entry.kind, entry.uuid) ? 'bg-sidebar-accent font-medium text-sidebar-accent-foreground' : ''} ${dropIndicator?.groupUuid === group.uuid && dropIndicator.kind === entry.kind && dropIndicator.uuid === entry.uuid ? (dropIndicator.side === 'before' ? 'border-t-2 border-t-primary bg-primary/10' : 'border-b-2 border-b-primary bg-primary/10') : 'border-y-2 border-transparent'}`}
							>
								<GripVertical class="size-4 shrink-0 cursor-grab text-muted-foreground" />
								{#if table && !$hidden.some((h) => h.uuid === table.uuid)}
									<Database class="size-4 shrink-0" /><a
										class="min-w-0 flex-1 truncate"
										href={localizeHref(`${path.home}/tables/${table.uuid}`)}
										aria-current={isActive('table', table.uuid) ? 'page' : undefined}
										>{table.plural_name}</a
									>
									<Button
										size="icon"
										variant="ghost"
										onclick={() => hideTable(table.uuid)}
										aria-label="Masquer"><EyeOff class="size-4" /></Button
									>
								{:else if sheet}
									<LayoutDashboard class="size-4 shrink-0" /><a
										class="min-w-0 flex-1 truncate"
										href={localizeHref(`${path.home}/dashboards/${sheet.uuid}`)}
										aria-current={isActive('sheet', sheet.uuid) ? 'page' : undefined}
										>{sheet.name}</a
									>
								{/if}
							</div>
						{/each}
						{#if items.length === 0}<p class="px-2 py-2 text-xs text-muted-foreground">
								Déposez ici des tableaux ou des feuilles de dashboard.
							</p>{/if}
					</div>
				</section>
			{:else}
				<Sidebar.Group
					class={`px-2 py-0.5 transition-colors ${dragging && dropTarget === group.uuid ? 'rounded-md bg-primary/15 ring-1 ring-primary ring-inset' : ''} ${groupDropIndicator?.uuid === group.uuid ? (groupDropIndicator.side === 'before' ? 'border-t-2 border-primary' : 'border-b-2 border-primary') : ''} ${draggingGroup === group.uuid ? 'opacity-40' : ''}`}
					ondragover={(e) => {
						if (editMode && draggingGroup) {
							e.preventDefault();
							const bounds = (e.currentTarget as HTMLElement).getBoundingClientRect();
							groupDropIndicator = {
								uuid: group.uuid,
								side: e.clientY >= bounds.top + bounds.height / 2 ? 'after' : 'before'
							};
						} else if (dragging && items.length === 0) {
							e.preventDefault();
							dropTarget = group.uuid;
						} else if (dragging) {
							e.preventDefault();
							dropTarget = group.uuid;
							if (e.dataTransfer) e.dataTransfer.dropEffect = 'move';
						}
					}}
					ondragleave={() => {
						if (dropTarget === group.uuid) dropTarget = null;
						if (groupDropIndicator?.uuid === group.uuid) groupDropIndicator = null;
					}}
					ondrop={(e) =>
						draggingGroup
							? dropGroupOnGroup(
									e,
									group.uuid,
									$groups.findIndex((g) => g.uuid === group.uuid)
								)
							: dropInGroup(e, group.uuid, items.length)}
				>
					<Sidebar.Menu>
						<Collapsible.Root open={true}>
							{#snippet child({ props })}
								<Sidebar.MenuItem {...props}>
									<Sidebar.MenuButton tooltipContent={group.name}>
										{#snippet child({ props })}
											<Collapsible.Trigger>
												{#snippet child({ props: triggerProps })}
													<button
														type="button"
														class="flex w-full items-center gap-2"
														draggable={editMode}
														ondragstart={(e) => startGroupDrag(e, group.uuid)}
														ondragend={() => {
															draggingGroup = null;
															groupDropIndicator = null;
														}}
														{...props}
														{...triggerProps}
													>
														{#if editMode}<GripVertical
																class="size-3.5 shrink-0 cursor-grab text-muted-foreground"
															/>{/if}
														<Folder class="size-4 shrink-0" />
														<span class="min-w-0 flex-1 truncate text-left">{group.name}</span>
													</button>
												{/snippet}
											</Collapsible.Trigger>
										{/snippet}
									</Sidebar.MenuButton>

									<Collapsible.Content>
										<Sidebar.MenuSub>
											{#each items as entry, index (`${entry.kind}-${entry.uuid}`)}
												{@const table =
													entry.kind === 'table'
														? $tables.find((t) => t.uuid === entry.uuid)
														: undefined}
												{@const sheet =
													entry.kind === 'sheet'
														? sheets.find((s) => s.uuid === entry.uuid)
														: undefined}
												{#if table && !$hidden.some((h) => h.uuid === table.uuid)}
													<Sidebar.MenuSubItem>
														<Sidebar.MenuSubButton>
															{#snippet child({ props })}
																<a
																	href={localizeHref(`${path.home}/tables/${table.uuid}`)}
																	draggable={isSettings || editMode}
																	ondragstart={(e) =>
																		startDrag(e, entry.kind, entry.uuid, group.uuid)}
																	ondragend={() => {
																		dragging = null;
																		dropTarget = null;
																		dropIndicator = null;
																	}}
																	ondragover={(e) =>
																		showEntryDropIndicator(e, group.uuid, entry.kind, entry.uuid)}
																	ondragleave={(e) =>
																		clearEntryDropIndicator(e, group.uuid, entry.kind, entry.uuid)}
																	ondrop={(e) =>
																		dropOnEntry(e, group.uuid, entry.kind, entry.uuid, index)}
																	{...props}
																	class={`${props.class ?? ''} group relative block w-full ${dragging?.kind === entry.kind && dragging?.uuid === entry.uuid ? 'opacity-40' : 'opacity-100'} transition-opacity ${isActive(entry.kind, entry.uuid) ? 'bg-sidebar-accent font-medium text-sidebar-accent-foreground' : ''} ${dropIndicator?.groupUuid === group.uuid && dropIndicator.kind === entry.kind && dropIndicator.uuid === entry.uuid ? (dropIndicator.side === 'before' ? 'border-t-2 border-t-primary bg-primary/20 ring-1 ring-primary ring-inset' : 'border-b-2 border-b-primary bg-primary/20 ring-1 ring-primary ring-inset') : 'border-y-2 border-transparent'}`}
																>
																	{#if editMode}<GripVertical
																			class="size-3.5 shrink-0 cursor-grab text-muted-foreground"
																		/>{/if}
																	<Database class="size-4 shrink-0" />
																	<span>{table.plural_name}</span>
																</a>
															{/snippet}
														</Sidebar.MenuSubButton>
													</Sidebar.MenuSubItem>
												{:else if sheet}
													<Sidebar.MenuSubItem>
														<Sidebar.MenuSubButton>
															{#snippet child({ props })}
																<a
																	href={localizeHref(`${path.home}/dashboards/${sheet.uuid}`)}
																	draggable="true"
																	ondragstart={(e) =>
																		startDrag(e, entry.kind, entry.uuid, group.uuid)}
																	ondragend={() => {
																		dragging = null;
																		dropTarget = null;
																		dropIndicator = null;
																	}}
																	ondragover={(e) =>
																		showEntryDropIndicator(e, group.uuid, entry.kind, entry.uuid)}
																	ondragleave={(e) =>
																		clearEntryDropIndicator(e, group.uuid, entry.kind, entry.uuid)}
																	ondrop={(e) =>
																		dropOnEntry(e, group.uuid, entry.kind, entry.uuid, index)}
																	{...props}
																	class={`${props.class ?? ''} group relative block w-full ${dragging?.kind === entry.kind && dragging?.uuid === entry.uuid ? 'opacity-40' : 'opacity-100'} transition-opacity ${isActive(entry.kind, entry.uuid) ? 'bg-sidebar-accent font-medium text-sidebar-accent-foreground' : ''} ${dropIndicator?.groupUuid === group.uuid && dropIndicator.kind === entry.kind && dropIndicator.uuid === entry.uuid ? (dropIndicator.side === 'before' ? 'border-t-2 border-t-primary bg-primary/20 ring-1 ring-primary ring-inset' : 'border-b-2 border-b-primary bg-primary/20 ring-1 ring-primary ring-inset') : 'border-y-2 border-transparent'}`}
																>
																	{#if editMode}<GripVertical
																			class="size-3.5 shrink-0 cursor-grab text-muted-foreground"
																		/>{/if}
																	<LayoutDashboard class="size-4 shrink-0" />
																	<span>{sheet.name}</span>
																</a>
															{/snippet}
														</Sidebar.MenuSubButton>
													</Sidebar.MenuSubItem>
												{/if}
											{/each}
										</Sidebar.MenuSub>
									</Collapsible.Content>
								</Sidebar.MenuItem>
							{/snippet}
						</Collapsible.Root>
					</Sidebar.Menu>
				</Sidebar.Group>
			{/if}
		{/each}

		{#if isSettings}
			<section
				class="rounded-lg border border-dashed p-3"
				ondragover={(e) => dragOver(e, 'ungrouped')}
				ondrop={dropOutside}
			>
				<p class="mb-2 text-xs font-medium text-muted-foreground">Éléments sans groupe</p>
				<div class="space-y-1">
					{#each ungroupedTables as table (table.uuid)}
						<div
							draggable="true"
							ondragstart={(e) => startDrag(e, 'table', table.uuid)}
							ondragend={() => {
								dragging = null;
								dropTarget = null;
							}}
							class={`flex items-center gap-2 rounded-md px-2 py-1.5 text-sm hover:bg-muted ${isActive('table', table.uuid) ? 'bg-sidebar-accent font-medium text-sidebar-accent-foreground' : ''}`}
						>
							{#if isSettings || editMode}<GripVertical
									class="size-4 cursor-grab text-muted-foreground"
								/>{/if}<Database class="size-4" /><a
								class="min-w-0 flex-1 truncate"
								href={localizeHref(`${path.home}/tables/${table.uuid}`)}>{table.plural_name}</a
							>
							<Button
								size="icon"
								variant="ghost"
								onclick={() => hideTable(table.uuid)}
								aria-label="Masquer"><EyeOff class="size-4" /></Button
							>
						</div>
					{/each}
					{#each ungroupedSheets as sheet (sheet.uuid)}
						<div
							draggable="true"
							ondragstart={(e) => startDrag(e, 'sheet', sheet.uuid)}
							ondragend={() => {
								dragging = null;
								dropTarget = null;
							}}
							class={`flex items-center gap-2 rounded-md px-2 py-1.5 text-sm hover:bg-muted ${isActive('sheet', sheet.uuid) ? 'bg-sidebar-accent font-medium text-sidebar-accent-foreground' : ''}`}
						>
							<GripVertical class="size-4 cursor-grab text-muted-foreground" /><LayoutDashboard
								class="size-4"
							/><a
								class="min-w-0 flex-1 truncate"
								href={localizeHref(`${path.home}/dashboards/${sheet.uuid}`)}>{sheet.name}</a
							>
						</div>
					{/each}
					{#if ungroupedTables.length === 0 && ungroupedSheets.length === 0}<p
							class="px-2 py-2 text-xs text-muted-foreground"
						>
							Aucun élément sans groupe.
						</p>{/if}
				</div>
			</section>
		{:else}
			<Sidebar.Group
				class="px-2 py-1"
				ondragover={(e) => dragOver(e, 'ungrouped')}
				ondrop={dropOutside}
			>
				<Sidebar.GroupLabel>Sans groupe</Sidebar.GroupLabel>
				<Sidebar.GroupContent>
					<Sidebar.Menu>
						{#each ungroupedTables as table (table.uuid)}
							<Sidebar.MenuItem>
								<div
									draggable={editMode}
									ondragstart={(e) => startDrag(e, 'table', table.uuid)}
									ondragend={() => {
										dragging = null;
										dropTarget = null;
									}}
									class={`flex h-8 items-center gap-2 rounded-md px-2 text-sm hover:bg-sidebar-accent ${isActive('table', table.uuid) ? 'bg-sidebar-accent font-medium text-sidebar-accent-foreground' : ''}`}
								>
									{#if editMode}<GripVertical
											class="size-3.5 cursor-grab text-muted-foreground"
										/>{/if}<Database class="size-4" />
									<a
										class="min-w-0 flex-1 truncate"
										href={localizeHref(`${path.home}/tables/${table.uuid}`)}>{table.plural_name}</a
									>
								</div>
							</Sidebar.MenuItem>
						{/each}
						{#each ungroupedSheets as sheet (sheet.uuid)}
							<Sidebar.MenuItem>
								<div
									draggable={editMode}
									ondragstart={(e) => startDrag(e, 'sheet', sheet.uuid)}
									ondragend={() => {
										dragging = null;
										dropTarget = null;
									}}
									class={`flex h-8 items-center gap-2 rounded-md px-2 text-sm hover:bg-sidebar-accent ${isActive('sheet', sheet.uuid) ? 'bg-sidebar-accent font-medium text-sidebar-accent-foreground' : ''}`}
								>
									{#if editMode}<GripVertical
											class="size-3.5 cursor-grab text-muted-foreground"
										/>{/if}
									<LayoutDashboard class="size-4" />
									<a
										class="min-w-0 flex-1 truncate"
										href={localizeHref(`${path.home}/dashboards/${sheet.uuid}`)}>{sheet.name}</a
									>
								</div>
							</Sidebar.MenuItem>
						{/each}
					</Sidebar.Menu>
				</Sidebar.GroupContent>
			</Sidebar.Group>
		{/if}
		{#if isSettings && $hidden.length > 0}
			<section class="space-y-2">
				<h3 class="text-sm font-semibold">Tableaux masquéss</h3>
				<div class="divide-y rounded-lg border">
					{#each $hidden as item (item.uuid)}
						{@const table = $tables.find((t) => t.uuid === item.uuid)}
						{#if table}
							<div class="flex items-center gap-2 px-3 py-2 text-sm">
								<Database class="size-4 text-muted-foreground" /><span class="flex-1"
									>{table.plural_name}</span
								><Button size="sm" variant="outline" onclick={() => showTable(table.uuid)}
									><Eye class="mr-2 size-4" />Afficher</Button
								>
							</div>
						{/if}
					{/each}
				</div>
			</section>
		{/if}
	</div>
{/if}
