<script lang="ts">
	import { onMount } from 'svelte';
	import { get, del } from '#lib/api.js';
	import { Check, ChevronDown, Plus, Table2, Pencil, Trash2 } from '@lucide/svelte';
	import Button from '#lib/components/ui/button/button.svelte';
	import * as DropdownMenu from '#lib/components/ui/dropdown-menu';
	import {
		customTableViews,
		customTableViewTypes,
		selectedCustomTableViewUuid
	} from '../custom-table-views-registry';
	import { getDefaultCustomTableViewUuid } from '../custom-table-view-type';
	import CreateCustomTableViewDialog from './create-custom-table-view-dialog.svelte';

	interface Props {
		tableUuid: string;
		value?: string;
		onValueChange?: (viewUuid: string) => void;
	}
	let { tableUuid, value = $bindable(getDefaultCustomTableViewUuid(tableUuid)), onValueChange }: Props = $props();

	const configuredViewsStore = customTableViews.selectAll();
	const viewTypesStore = customTableViewTypes.selectAll();
	let createDialogOpen = $state(false);
	let selectedType = $state(null);
	let editingView = $state(null);
	let loadingViews = $state(false);
	let deletingUuid = $state(null);

	$effect(() => {
		const selectedUuid = $selectedCustomTableViewUuid;
		if (selectedUuid) value = selectedUuid;
	});

	let configuredViews = $derived($configuredViewsStore.filter((view) => view.table_uuid === tableUuid));
	let selectedView = $derived(configuredViews.find((view) => view.uuid === value));
	let selectedDefinition = $derived(selectedView ? $viewTypesStore.find((type) => type.type === selectedView.type) : null);
	let selectedLabel = $derived(selectedView?.name ?? selectedDefinition?.label ?? 'Vue par défaut');
	let dialogDefinition = $derived(editingView ? $viewTypesStore.find((type) => type.type === editingView.type) ?? null : selectedType);

	async function loadSavedViews() {
		loadingViews = true;
		try {
			const response = await get(`/custom-tables/${tableUuid}/saved-views`);
			const views = Array.isArray(response) ? response : (response?.views ?? response?.data ?? []);
			customTableViews.registerMany(views.map((view) => ({
				uuid: view.uuid,
				table_uuid: view.table_uuid ?? tableUuid,
				type: view.view_type ?? view.type,
				name: view.name,
				props: view.config ?? view.props ?? {}
			})));
		} catch (error) {
			console.error('Impossible de charger les vues enregistrées.', error);
		} finally {
			loadingViews = false;
		}
	}

	function selectView(viewUuid: string) {
		value = viewUuid;
		selectedCustomTableViewUuid.set(viewUuid);
		onValueChange?.(viewUuid);
	}

	function chooseType(type: string) {
		editingView = null;
		selectedType = $viewTypesStore.find((item) => item.type === type) ?? null;
		createDialogOpen = Boolean(selectedType);
	}

	function editView(view) {
		editingView = view;
		selectedType = null;
		createDialogOpen = true;
	}

	function handleCreated(view) {
		customTableViews.register(view);
		selectView(view.uuid);
	}

	function handleUpdated(view) {
		customTableViews.update(view.uuid, view);
	}

	async function deleteView(view) {
		if (deletingUuid) return;
		deletingUuid = view.uuid;
		try {
			await del(`/custom-tables/${tableUuid}/saved-views/${view.uuid}`);
			customTableViews.unregister(view.uuid);
			if (value === view.uuid) selectView(getDefaultCustomTableViewUuid(tableUuid));
		} catch (error) {
			console.error('Impossible de supprimer cette vue.', error);
		} finally {
			deletingUuid = null;
		}
	}

	onMount(loadSavedViews);
</script>

<CreateCustomTableViewDialog
	bind:open={createDialogOpen}
	{tableUuid}
	definition={dialogDefinition}
	view={editingView}
	onCreated={handleCreated}
	onUpdated={handleUpdated}
/>

<DropdownMenu.Root>
	<DropdownMenu.Trigger>
		<Button variant="outline" size="sm" class="h-8 gap-2">
			{#if selectedDefinition}
				{@const SelectedIcon = selectedDefinition.icon}
				<SelectedIcon class="size-4" />
			{:else}<Table2 class="size-4" />{/if}
			<span>{selectedLabel}</span>
			<ChevronDown class="size-3.5 text-muted-foreground" />
		</Button>
	</DropdownMenu.Trigger>
	<DropdownMenu.Content align="start" class="min-w-64">
		<DropdownMenu.Item onSelect={() => selectView(getDefaultCustomTableViewUuid(tableUuid))}>
			<Table2 class="size-4" />
			<span>Vue par défaut</span>
			{#if value === getDefaultCustomTableViewUuid(tableUuid) || !selectedView}<Check class="ml-auto size-4" />{/if}
		</DropdownMenu.Item>
		{#if configuredViews.length}
			<DropdownMenu.Separator />
			{#each configuredViews as view (view.uuid)}
				{@const definition = $viewTypesStore.find((type) => type.type === view.type)}
				<DropdownMenu.Sub>
					<DropdownMenu.SubTrigger>
						{#if definition}
							{@const ViewIcon = definition.icon}
							<ViewIcon class="size-4" />
						{:else}<Table2 class="size-4" />{/if}
						<span class="min-w-0 flex-1 truncate">{view.name ?? definition?.label ?? view.type}</span>
						{#if value === view.uuid}<Check class="ml-auto size-4" />{/if}
					</DropdownMenu.SubTrigger>
					<DropdownMenu.SubContent class="min-w-44">
						<DropdownMenu.Item onSelect={() => selectView(view.uuid)}>
							{#if definition}
								{@const ViewIcon = definition.icon}
								<ViewIcon class="size-4" />
							{/if}
							<span>Ouvrir la vue</span>
							{#if value === view.uuid}<Check class="ml-auto size-4" />{/if}
						</DropdownMenu.Item>
						<DropdownMenu.Item onSelect={() => editView(view)}>
							<Pencil class="size-4" />
							<span>Modifier</span>
						</DropdownMenu.Item>
						<DropdownMenu.Item class="text-destructive focus:text-destructive" disabled={deletingUuid === view.uuid} onSelect={() => deleteView(view)}>
							<Trash2 class="size-4" />
							<span>{deletingUuid === view.uuid ? 'Suppression…' : 'Supprimer'}</span>
						</DropdownMenu.Item>
					</DropdownMenu.SubContent>
				</DropdownMenu.Sub>
			{/each}
		{/if}
		<DropdownMenu.Separator />
		<DropdownMenu.Sub>
			<DropdownMenu.SubTrigger><Plus class="size-4" /><span>Créer une nouvelle vue</span></DropdownMenu.SubTrigger>
			<DropdownMenu.SubContent class="min-w-48">
				{#each $viewTypesStore as type (type.type)}
					<DropdownMenu.Item onSelect={() => chooseType(type.type)}>
						{@const ViewIcon = type.icon}
						<ViewIcon class="size-4" />
						<span>{type.label}</span>
					</DropdownMenu.Item>
				{/each}
			</DropdownMenu.SubContent>
		</DropdownMenu.Sub>
	</DropdownMenu.Content>
</DropdownMenu.Root>
