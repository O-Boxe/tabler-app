<script lang="ts">
	import { LoaderCircle, Pencil, Plus, Save, Trash2, X } from '@lucide/svelte';
	import Button from '#lib/components/ui/button/button.svelte';
	import { Input } from '#lib/components/ui/input/index.js';
	import * as AlertDialog from '#lib/components/ui/alert-dialog/index.js';
	import * as Dialog from '#lib/components/ui/dialog/index.js';
	import * as DropdownMenu from '#lib/components/ui/dropdown-menu/index.js';
	import { del, get, post, put } from '#lib/api.js';
	import type { CustomTable } from '../custom-table-type';
	import RecordViewLayoutEditor from './record-view-layout-editor.svelte';
	import { recordViewTypeRegistry, type RecordViewType } from './record-view-type-registry';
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

	let {
		open = $bindable(false),
		table,
		recordId
	}: {
		open?: boolean;
		table: CustomTable;
		recordId: string | number | null;
	} = $props();

	let record = $state<CustomTableRecord | null>(null);
	let views = $state<CustomTableView[]>([]);
	let activeViewUuid = $state<string | null>(null);
	let activeViewType = $state<RecordViewType>('record');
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

	const activeView = $derived(views.find((view) => view.uuid === activeViewUuid));
	const activeViewTypeDefinition = $derived(recordViewTypeRegistry[activeViewType]);
	const defaultLayout = $derived(createDefaultViewLayout(table.custom_fields));
	const activeLayout = $derived(activeView?.layout ?? defaultLayout);
	const recordTitle = $derived(`${table.singular_name} #${recordId ?? ''}`);

	function isObject(value: unknown): value is Record<string, unknown> {
		return typeof value === 'object' && value !== null && !Array.isArray(value);
	}

	function errorMessage(requestError: unknown, fallback: string) {
		if (requestError instanceof Error && requestError.message) return requestError.message;
		if (
			isObject(requestError) &&
			isObject(requestError.response) &&
			isObject(requestError.response.data) &&
			typeof requestError.response.data.error === 'string'
		) {
			return requestError.response.data.error;
		}
		return fallback;
	}

	function copyLayout(layout: ViewLayoutComponent[]): ViewLayoutComponent[] {
		return cloneViewLayout(layout);
	}

	$effect(() => {
		const isOpen = open;
		const tableUuid = table.uuid;
		const selectedRecordId = recordId;
		const requestId = ++requestSequence;

		if (!isOpen || selectedRecordId == null) {
			record = null;
			loading = false;
			return;
		}

		loading = true;
		error = '';
		editing = false;
		activeViewType = 'record';

		const recordUrl = `/custom-tables/${encodeURIComponent(tableUuid)}/records/${encodeURIComponent(String(selectedRecordId))}`;
		const viewsUrl = `/custom-tables/${encodeURIComponent(tableUuid)}/views`;

		Promise.all([get(recordUrl), get(viewsUrl)])
			.then(([recordResponse, viewsResponse]: [unknown, unknown]) => {
				if (requestId !== requestSequence) return;
				if (!isCustomTableRecord(recordResponse) || recordResponse.table_uuid !== tableUuid) {
					throw new Error('La réponse de l’entrée est invalide.');
				}
				if (!Array.isArray(viewsResponse) || !viewsResponse.every(isCustomTableView)) {
					throw new Error('La réponse des vues est invalide.');
				}

				record = recordResponse;
				views = viewsResponse;
				if (!views.some((view) => view.uuid === activeViewUuid)) activeViewUuid = null;
			})
			.catch((requestError: unknown) => {
				if (requestId === requestSequence) {
					record = null;
					error = errorMessage(requestError, 'Impossible de charger cette entrée.');
				}
			})
			.finally(() => {
				if (requestId === requestSequence) loading = false;
			});
	});

	function beginCreateView() {
		editingViewUuid = null;
		draftName = '';
		draftLayout = copyLayout(activeLayout);
		editing = true;
		error = '';
	}

	function beginEditView() {
		if (!activeView) return;
		editingViewUuid = activeView.uuid;
		draftName = activeView.name;
		draftLayout = copyLayout(activeView.layout);
		editing = true;
		error = '';
	}

	function cancelEditing() {
		editing = false;
		editingViewUuid = null;
		error = '';
	}

	async function saveView() {
		const name = draftName.trim();
		if (!name) {
			error = 'Le nom de la vue est obligatoire.';
			return;
		}

		saving = true;
		error = '';
		try {
			const url = `/custom-tables/${encodeURIComponent(table.uuid)}/views`;
			const savedView: unknown = editingViewUuid
				? await put(`${url}/${encodeURIComponent(editingViewUuid)}`, {
						name,
						layout: draftLayout
					})
				: await post(url, { name, layout: draftLayout });

			if (!isCustomTableView(savedView))
				throw new Error('La réponse de la vue enregistrée est invalide.');

			views = editingViewUuid
				? views.map((view) => (view.uuid === savedView.uuid ? savedView : view))
				: [...views, savedView].sort((first, second) => first.name.localeCompare(second.name));
			activeViewUuid = savedView.uuid;
			editing = false;
			editingViewUuid = null;
		} catch (saveError) {
			error = errorMessage(saveError, 'Impossible d’enregistrer cette vue.');
		} finally {
			saving = false;
		}
	}

	async function deleteView() {
		if (!activeView || deleting) return;

		deleting = true;
		error = '';
		try {
			await del(
				`/custom-tables/${encodeURIComponent(table.uuid)}/views/${encodeURIComponent(activeView.uuid)}`
			);
			views = views.filter((view) => view.uuid !== activeView.uuid);
			activeViewUuid = null;
			deleteConfirmationOpen = false;
		} catch (deleteError) {
			error = errorMessage(deleteError, 'Impossible de supprimer cette vue.');
		} finally {
			deleting = false;
		}
	}
</script>

<Dialog.Root bind:open>
	<Dialog.Content class="flex max-h-[90vh] flex-col overflow-hidden sm:max-w-3xl">
		<Dialog.Header>
			<Dialog.Title>{recordTitle}</Dialog.Title>
			<Dialog.Description>
				Consultez les valeurs de cette entrée avec la vue sélectionnée.
			</Dialog.Description>
		</Dialog.Header>

		{#if error}
			<p class="text-sm text-destructive" role="alert">{error}</p>
		{/if}

		{#if loading}
			<div
				class="flex min-h-40 items-center justify-center gap-2 text-sm text-muted-foreground"
				role="status"
			>
				<LoaderCircle class="size-4 animate-spin" aria-hidden="true" />
				Chargement de l’entrée et de ses vues...
			</div>
		{:else if record}
			<div class="flex flex-wrap items-center gap-2 border-b border-border pb-3">
				<DropdownMenu.Root>
					<DropdownMenu.Trigger>
						{#snippet child({ props })}
							<Button {...props} variant="outline" size="sm" class="min-w-40 justify-between">
								<span class="truncate">{activeViewTypeDefinition.label}</span>
						</Button>
						{/snippet}
					</DropdownMenu.Trigger>
					<DropdownMenu.Content align="start">
						<DropdownMenu.RadioGroup
							value={activeViewType}
							onValueChange={(value) => {
								activeViewType = value as RecordViewType;
								editing = false;
							}}
						>
							{#each Object.values(recordViewTypeRegistry) as viewType (viewType.type)}
								<DropdownMenu.RadioItem value={viewType.type} closeOnSelect>
									{viewType.label}
								</DropdownMenu.RadioItem>
							{/each}
						</DropdownMenu.RadioGroup>
					</DropdownMenu.Content>
				</DropdownMenu.Root>

				{#if activeViewType === 'record'}
					<DropdownMenu.Root>
						<DropdownMenu.Trigger>
							{#snippet child({ props })}
								<Button {...props} variant="outline" size="sm" class="min-w-40 justify-between">
									<span class="truncate">{activeView?.name ?? 'Vue par défaut'}</span>
								</Button>
							{/snippet}
						</DropdownMenu.Trigger>
						<DropdownMenu.Content align="start">
							<DropdownMenu.RadioGroup
								value={activeViewUuid ?? DEFAULT_VIEW_VALUE}
								onValueChange={(value) => {
									activeViewUuid = value === DEFAULT_VIEW_VALUE ? null : value;
									editing = false;
								}}
							>
								<DropdownMenu.RadioItem value={DEFAULT_VIEW_VALUE} closeOnSelect>Vue par défaut</DropdownMenu.RadioItem>
								{#each views as view (view.uuid)}
									<DropdownMenu.RadioItem value={view.uuid} closeOnSelect>{view.name}</DropdownMenu.RadioItem>
								{/each}
							</DropdownMenu.RadioGroup>
						</DropdownMenu.Content>
					</DropdownMenu.Root>

					{#if !editing}
						<Button variant="outline" size="sm" class="gap-1" onclick={beginCreateView}>
							<Plus class="size-3" />Créer une vue
						</Button>
						{#if activeView}
							<Button variant="ghost" size="sm" class="gap-1" onclick={beginEditView}>
								<Pencil class="size-3" />Configurer
							</Button>
							<Button
								variant="ghost"
								size="icon-sm"
								class="text-destructive"
								aria-label={`Supprimer la vue ${activeView.name}`}
								onclick={() => (deleteConfirmationOpen = true)}
							>
								<Trash2 class="size-4" />
							</Button>
						{/if}
					{:else}
						<Button variant="ghost" size="sm" class="gap-1" onclick={cancelEditing}>
							<X class="size-3" />Annuler
						</Button>
						<Button size="sm" class="gap-1" disabled={saving} onclick={saveView}>
							{#if saving}<LoaderCircle class="size-3 animate-spin" />Enregistrement...{:else}<Save class="size-3" />Enregistrer{/if}
						</Button>
					{/if}
				{/if}
			</div>

			<div class="min-h-0 flex-1 overflow-y-auto py-3">
				{#if editing}
					<div class="space-y-4">
						<div class="space-y-1.5">
							<label for="record-view-name" class="text-sm font-medium">Nom de la vue</label>
							<Input
								id="record-view-name"
								bind:value={draftName}
								placeholder="Ex. Informations principales"
								maxlength={100}
								disabled={saving}
							/>
						</div>
						<RecordViewLayoutEditor
							fields={table.custom_fields}
							layout={draftLayout}
							onChange={(layout) => (draftLayout = layout)}
						/>
					</div>
				{:else}
					{@const ViewComponent = activeViewTypeDefinition.Component}
					<ViewComponent
						tableUuid={table.uuid}
						recordId={record.id}
						fields={table.custom_fields}
						{record}
						layout={activeLayout}
					/>
				{/if}
			</div>
		{/if}
	</Dialog.Content>
</Dialog.Root>

<AlertDialog.Root bind:open={deleteConfirmationOpen}>
	<AlertDialog.Content size="sm">
		<AlertDialog.Header>
			<AlertDialog.Title>Supprimer cette vue ?</AlertDialog.Title>
			<AlertDialog.Description>
				La vue « {activeView?.name} » sera supprimée pour toute la table.
			</AlertDialog.Description>
		</AlertDialog.Header>
		<AlertDialog.Footer>
			<AlertDialog.Cancel variant="outline" disabled={deleting}>Annuler</AlertDialog.Cancel>
			<Button variant="destructive" disabled={deleting} onclick={deleteView}>
				{deleting ? 'Suppression...' : 'Supprimer'}
			</Button>
		</AlertDialog.Footer>
	</AlertDialog.Content>
</AlertDialog.Root>
