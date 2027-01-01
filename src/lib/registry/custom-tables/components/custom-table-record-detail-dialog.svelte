<script lang="ts">
	import { LoaderCircle, Pencil, Plus, Save, Trash2, X } from '@lucide/svelte';
	import Button from '#lib/components/ui/button/button.svelte';
	import { Input } from '#lib/components/ui/input/index.js';
	import * as AlertDialog from '#lib/components/ui/alert-dialog/index.js';
	import * as Dialog from '#lib/components/ui/dialog/index.js';
	import * as Tabs from '#lib/components/ui/tabs/index.js';
	import { del, get, post, put } from '#lib/api.js';
	import type { CustomTable } from '../custom-table-type';
	import RecordViewLayoutEditor from './record-view-layout-editor.svelte';
	import { evaluateRecordViewTabs, type RecordViewTab } from './record-view-type-registry';
	import {
		cloneViewLayout,
		createDefaultViewLayout,
		isCustomTableRecord,
		isCustomTableView,
		type CustomTableRecord,
		type CustomTableView,
		type ViewLayoutComponent
	} from './record-view-types';

	const DEFAULT_VIEW_VALUE = '__default__';

	let { open = $bindable(false), table, recordId }: {
		open?: boolean;
		table: CustomTable;
		recordId: string | number | null;
	} = $props();

	let record = $state<CustomTableRecord | null>(null);
	let views = $state<CustomTableView[]>([]);
	let tabs = $state<RecordViewTab[]>([]);
	let activeTabId = $state('general');
	let activeViewUuid = $state<string | null>(null);
	let loading = $state(false);
	let saving = $state(false);
	let deleting = $state(false);
	let error = $state('');
	let editing = $state(false);
	let editingViewUuid = $state<string | null>(null);
	let draftName = $state('');
	let draftLayout = $state<ViewLayoutComponent[]>([]);
	let deleteConfirmationOpen = $state(false);
	let requestSequence = 0;

	const activeTab = $derived(tabs.find((tab) => tab.id === activeTabId));
	const isGeneralTab = $derived(activeTab?.group === 'general');
	const activeView = $derived(views.find((view) => view.uuid === activeViewUuid));
	const defaultLayout = $derived(createDefaultViewLayout(table.custom_fields));
	const activeLayout = $derived(activeView?.layout ?? defaultLayout);
	const recordTitle = $derived(`${table.singular_name} #${recordId ?? ''}`);

	function isObject(value: unknown): value is Record<string, unknown> {
		return typeof value === 'object' && value !== null && !Array.isArray(value);
	}
	function errorMessage(requestError: unknown, fallback: string) {
		if (requestError instanceof Error && requestError.message) return requestError.message;
		if (isObject(requestError) && isObject(requestError.response) && isObject(requestError.response.data) && typeof requestError.response.data.error === 'string') return requestError.response.data.error;
		return fallback;
	}
	function copyLayout(layout: ViewLayoutComponent[]) { return cloneViewLayout(layout); }

	async function refreshTabs(currentRecord: CustomTableRecord, sequence: number) {
		try {
			const evaluated = await evaluateRecordViewTabs({ table, record: currentRecord, views, defaultLayout });
			if (sequence !== requestSequence) return;
			tabs = evaluated;
			if (!evaluated.some((tab) => tab.id === activeTabId)) activeTabId = evaluated[0]?.id ?? 'general';
		} catch (tabError) {
			if (sequence === requestSequence) error = errorMessage(tabError, 'Impossible de préparer les vues de cette entrée.');
		}
	}

	$effect(() => {
		const isOpen = open;
		const tableUuid = table.uuid;
		const selectedRecordId = recordId;
		const requestId = ++requestSequence;
		if (!isOpen || selectedRecordId == null) {
			record = null; tabs = []; loading = false; return;
		}
		loading = true; error = ''; editing = false; activeTabId = 'general';
		const recordUrl = `/custom-tables/${encodeURIComponent(tableUuid)}/records/${encodeURIComponent(String(selectedRecordId))}`;
		const viewsUrl = `/custom-tables/${encodeURIComponent(tableUuid)}/views`;
		Promise.all([get(recordUrl), get(viewsUrl)])
			.then(async ([recordResponse, viewsResponse]: [unknown, unknown]) => {
				if (requestId !== requestSequence) return;
				if (!isCustomTableRecord(recordResponse) || recordResponse.table_uuid !== tableUuid) throw new Error('La réponse de l’entrée est invalide.');
				if (!Array.isArray(viewsResponse) || !viewsResponse.every(isCustomTableView)) throw new Error('La réponse des vues est invalide.');
				record = recordResponse; views = viewsResponse;
				if (!views.some((view) => view.uuid === activeViewUuid)) activeViewUuid = null;
				await refreshTabs(recordResponse, requestId);
			})
			.catch((requestError: unknown) => {
				if (requestId === requestSequence) { record = null; error = errorMessage(requestError, 'Impossible de charger cette entrée.'); }
			})
			.finally(() => { if (requestId === requestSequence) loading = false; });
	});

	function beginCreateView() {
		if (!isGeneralTab) return;
		editingViewUuid = null; draftName = ''; draftLayout = copyLayout(activeLayout); editing = true; error = '';
	}
	function beginEditView() {
		if (!activeView || !isGeneralTab) return;
		editingViewUuid = activeView.uuid; draftName = activeView.name; draftLayout = copyLayout(activeView.layout); editing = true; error = '';
	}
	function cancelEditing() { editing = false; editingViewUuid = null; error = ''; }

	async function saveView() {
		const name = draftName.trim();
		if (!name) { error = 'Le nom de la vue est obligatoire.'; return; }
		saving = true; error = '';
		try {
			const url = `/custom-tables/${encodeURIComponent(table.uuid)}/views`;
			const savedView: unknown = editingViewUuid
				? await put(`${url}/${encodeURIComponent(editingViewUuid)}`, { name, layout: draftLayout })
				: await post(url, { name, layout: draftLayout });
			if (!isCustomTableView(savedView)) throw new Error('La réponse de la vue enregistrée est invalide.');
			views = editingViewUuid ? views.map((view) => view.uuid === savedView.uuid ? savedView : view) : [...views, savedView].sort((a, b) => a.name.localeCompare(b.name));
			activeViewUuid = savedView.uuid; editing = false; editingViewUuid = null;
			if (record) await refreshTabs(record, requestSequence);
		} catch (saveError) { error = errorMessage(saveError, 'Impossible d’enregistrer cette vue.'); }
		finally { saving = false; }
	}

	async function deleteView() {
		if (!activeView || deleting) return;
		deleting = true; error = '';
		try {
			await del(`/custom-tables/${encodeURIComponent(table.uuid)}/views/${encodeURIComponent(activeView.uuid)}`);
			views = views.filter((view) => view.uuid !== activeView.uuid); activeViewUuid = null; deleteConfirmationOpen = false;
			if (record) await refreshTabs(record, requestSequence);
		} catch (deleteError) { error = errorMessage(deleteError, 'Impossible de supprimer cette vue.'); }
		finally { deleting = false; }
	}
</script>

<Dialog.Root bind:open>
	<Dialog.Content class="fixed inset-y-0 right-0 left-auto flex h-dvh max-h-dvh w-full max-w-3xl translate-x-0 translate-y-0 flex-col overflow-hidden rounded-none border-l sm:max-w-3xl">
		<Dialog.Header>
			<Dialog.Title>{recordTitle}</Dialog.Title>
			<Dialog.Description>Consultez cet enregistrement dans l’une de ses vues disponibles.</Dialog.Description>
		</Dialog.Header>
		{#if error}<p class="text-sm text-destructive" role="alert">{error}</p>{/if}
		{#if loading}
			<div class="flex min-h-40 items-center justify-center gap-2 text-sm text-muted-foreground" role="status">
				<LoaderCircle class="size-4 animate-spin" aria-hidden="true" />Chargement de l’entrée et des vues…
			</div>
		{:else if record}
			<Tabs.Root bind:value={activeTabId} class="flex min-h-0 flex-1 flex-col">
				<Tabs.List class="w-full shrink-0 justify-start overflow-x-auto">
					{#each tabs as tab (tab.id)}
						<Tabs.Trigger value={tab.id} onclick={() => { if (activeTabId !== tab.id) editing = false; }}>{tab.label}</Tabs.Trigger>
					{/each}
				</Tabs.List>
				<div class="min-h-0 flex-1 overflow-y-auto py-4">
					{#each tabs as tab (tab.id)}
						<Tabs.Content value={tab.id} class="mt-0 space-y-4">
							{#if tab.group === 'general'}
								<div class="flex flex-wrap items-center gap-2 border-b pb-3">
									<DropdownViewSelector
										views={views}
										value={activeViewUuid}
										onChange={(value) => { activeViewUuid = value; editing = false; }}
									/>
									{#if !editing}
										<Button variant="outline" size="sm" class="gap-1" onclick={beginCreateView}><Plus class="size-3" />Créer une vue</Button>
										{#if activeView}
											<Button variant="ghost" size="sm" class="gap-1" onclick={beginEditView}><Pencil class="size-3" />Configurer</Button>
											<Button variant="ghost" size="icon-sm" class="text-destructive" aria-label={`Supprimer la vue ${activeView.name}`} onclick={() => deleteConfirmationOpen = true}><Trash2 class="size-4" /></Button>
										{/if}
									{:else}
										<Button variant="ghost" size="sm" class="gap-1" onclick={cancelEditing}><X class="size-3" />Annuler</Button>
										<Button size="sm" class="gap-1" disabled={saving} onclick={saveView}>
											{#if saving}<LoaderCircle class="size-3 animate-spin" />Enregistrement…{:else}<Save class="size-3" />Enregistrer{/if}
										</Button>
									{/if}
								</div>
								{#if editing}
									<div class="space-y-4">
										<div class="space-y-1.5"><label for="record-view-name" class="text-sm font-medium">Nom de la vue</label><Input id="record-view-name" bind:value={draftName} placeholder="Ex. Informations principales" maxlength={100} disabled={saving} /></div>
										<RecordViewLayoutEditor fields={table.custom_fields} layout={draftLayout} onChange={(layout) => draftLayout = layout} />
									</div>
								{:else}
									{@const ViewComponent = tab.Component}
									<ViewComponent {...tab.props} />
								{/if}
							{:else}
								{@const ViewComponent = tab.Component}
								<ViewComponent {...tab.props} />
							{/if}
						</Tabs.Content>
					{/each}
				</div>
			</Tabs.Root>
		{/if}
	</Dialog.Content>
</Dialog.Root>

<AlertDialog.Root bind:open={deleteConfirmationOpen}>
	<AlertDialog.Content size="sm">
		<AlertDialog.Header><AlertDialog.Title>Supprimer cette vue ?</AlertDialog.Title><AlertDialog.Description>La vue « {activeView?.name} » sera supprimée pour toute la table.</AlertDialog.Description></AlertDialog.Header>
		<AlertDialog.Footer>
			<AlertDialog.Cancel variant="outline" disabled={deleting}>Annuler</AlertDialog.Cancel>
			<Button variant="destructive" disabled={deleting} onclick={deleteView}>{deleting ? 'Suppression…' : 'Supprimer'}</Button>
		</AlertDialog.Footer>
	</AlertDialog.Content>
</AlertDialog.Root>

<script lang="ts" module>
	import * as DropdownMenu from '#lib/components/ui/dropdown-menu/index.js';
	import { ChevronDown } from '@lucide/svelte';
	import Button from '#lib/components/ui/button/button.svelte';
	import type { CustomTableView } from './record-view-types';

	let DropdownViewSelector = $state<any>();
</script>

{#snippet DropdownViewSelector({ views, value, onChange }: { views: CustomTableView[]; value: string | null; onChange: (value: string | null) => void })}
	<DropdownMenu.Root>
		<DropdownMenu.Trigger>
			{#snippet child({ props })}
				<Button {...props} variant="outline" size="sm" class="min-w-40 justify-between"><span class="truncate">{views.find((view) => view.uuid === value)?.name ?? 'Vue par défaut'}</span><ChevronDown class="ml-2 size-3.5 opacity-60" /></Button>
			{/snippet}
		</DropdownMenu.Trigger>
		<DropdownMenu.Content align="start">
			<DropdownMenu.RadioGroup value={value ?? '__default__'} onValueChange={(next) => onChange(next === '__default__' ? null : next)}>
				<DropdownMenu.RadioItem value="__default__" closeOnSelect>Vue par défaut</DropdownMenu.RadioItem>
				{#each views as view (view.uuid)}<DropdownMenu.RadioItem value={view.uuid} closeOnSelect>{view.name}</DropdownMenu.RadioItem>{/each}
			</DropdownMenu.RadioGroup>
		</DropdownMenu.Content>
	</DropdownMenu.Root>
{/snippet}
