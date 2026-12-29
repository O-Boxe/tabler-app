<script lang="ts">
	import { onMount } from 'svelte';
	import { del, get, put } from '#lib/api.js';
	import { goto } from '$app/navigation';
	import * as AlertDialog from '#lib/components/ui/alert-dialog/index.js';
	import { customTables, registerCustomTables } from '#lib/registry/custom-tables/custom-tables-registry.ts';
	import { localizeHref, path as appPath } from '#lib/path.js';
	import Button from '#lib/components/ui/button/button.svelte';
	import * as Select from '#lib/components/ui/select/index.js';
	import { customTableFieldTypes } from '#lib/registry/custom-table-fields/custom-table-field-types-registry.ts';
	import { optionValue, optionLabel } from '#lib/registry/custom-table-fields/field-types/select/types.ts';
	import CustomTableRecordCard from '#lib/registry/custom-tables/components/custom-table-record-card.svelte';
	import CustomTableRecordDetailDialog from '#lib/registry/custom-tables/components/custom-table-record-detail-dialog.svelte';
	import ViewRowCountControl from '../../components/view-row-count-control.svelte';
	import TableSettingsDropdown from '../../components/table-settings-dropdown.svelte';
	import TableDetailsDialog from '../database-table/table-details-dialog.svelte';
	import RelationMetadataDialog from '../database-table/relation-metadata-dialog.svelte';
	import { customTableViews } from '../../custom-table-views-registry';
	import { LayoutGrid, Rows3, Eye, Save } from '@lucide/svelte';

	let { table, props = {}, viewUuid } = $props();
	let rows = $state([]);
	let loading = $state(false);
	let selectedFieldUuid = $state(props.select_field ?? null);
	let draftFieldUuid = $state(null);
	let displayMode = $state(props.display_mode === 'compact' ? 'compact' : 'normal');
	let edited = $state({});
	let detailOpen = $state(false);
	let selectedRecordId = $state(null);
	let saving = $state(false);
	let generalDialogOpen = $state(false);
	let relationDialogOpen = $state(false);
	let deleteDialogOpen = $state(false);

	const selectFields = $derived(table.custom_fields.filter((field) => field.field_type === 'select'));
	const suggestedField = $derived(selectFields[0] ?? null);
	const selectedField = $derived(selectFields.find((field) => field.uuid === selectedFieldUuid) ?? null);
	const selectType = customTableFieldTypes.get('select');

	let ctx = $state({
		limit: 50,
		pageSizeOptions: [10, 25, 50, 100],
		setLimit: async (limit) => {
			ctx.limit = limit;
			await loadRows();
		}
	});

	async function loadRows() {
		loading = true;
		try {
			const response = await get(`/custom-tables/${table.uuid}/records`, {
				params: { offset: 0, limit: ctx.limit }
			});
			rows = response.records ?? [];
		} finally {
			loading = false;
		}
	}

	function updateViewProps(nextProps) {
		props = { ...props, ...nextProps };
		if (viewUuid && !viewUuid.startsWith('default:')) {
			customTableViews.update(viewUuid, { props });
		}
	}

	function confirmField() {
		if (!draftFieldUuid) return;
		selectedFieldUuid = draftFieldUuid;
		updateViewProps({ select_field: draftFieldUuid });
	}

	function setDisplayMode(mode) {
		displayMode = mode;
		updateViewProps({ display_mode: mode });
	}

	function getColumnValue(row, option) {
		const value = row.values?.[selectedField.normalized_name];
		return value === optionValue(option) || String(value ?? '') === String(optionValue(option));
	}

	function handleChange(row, field, value) {
		const actual = row.values?.[field.normalized_name];
		if (actual === value || (actual == null && value === '')) {
			if (edited[row.id]) {
				const next = { ...edited[row.id] };
				delete next[field.normalized_name];
				edited = { ...edited, [row.id]: next };
			}
			return;
		}
		edited = {
			...edited,
			[row.id]: { ...(edited[row.id] ?? {}), [field.normalized_name]: value }
		};
	}

	async function saveChanges() {
		if (saving) return;
		saving = true;
		try {
			await Promise.all(
				Object.entries(edited)
					.filter(([, values]) => Object.keys(values).length > 0)
					.map(([id, values]) => put(`/custom-tables/${table.uuid}/records/${id}`, values))
			);
			edited = {};
			await loadRows();
		} finally {
			saving = false;
		}
	}

	function saveTableDetails(details) {
		customTables.update(table.uuid, details);
	}

	function saveRelationMetadata(metadata) {
		customTables.update(table.uuid, metadata);
	}

	async function deleteTable() {
		await del(`/custom-tables/${table.uuid}`);
		await registerCustomTables();
		await goto(localizeHref(`${appPath.home}/tables`));
	}

	function openRecord(recordId) {
		selectedRecordId = recordId;
		detailOpen = true;
	}

	onMount(() => {
		if (!selectedFieldUuid && suggestedField) draftFieldUuid = suggestedField.uuid;
		loadRows();
	});
</script>

{#if !selectFields.length}
	<div class="flex min-h-64 flex-col items-center justify-center gap-2 px-6 text-center">
		<h3 class="text-sm font-medium">Un champ de type Sélection est nécessaire</h3>
		<p class="max-w-md text-sm text-muted-foreground">
			Pour utiliser la vue Kanban, ajoutez d’abord un champ « Sélection » à cette table. Chaque option deviendra une colonne du tableau Kanban.
		</p>
	</div>
{:else if !selectedField}
	<div class="flex min-h-64 flex-col items-center justify-center gap-3 px-6 text-center">
		<div>
			<h3 class="text-sm font-medium">Configurer la vue Kanban</h3>
			<p class="mt-1 text-sm text-muted-foreground">Choisissez le champ Sélection qui déterminera les colonnes.</p>
		</div>
		<div class="flex w-full max-w-sm items-center gap-2">
			<Select.Root type="single" bind:value={draftFieldUuid}>
				<Select.Trigger class="flex-1">
					{selectFields.find((field) => field.uuid === draftFieldUuid)?.name ?? 'Sélectionner un champ'}
				</Select.Trigger>
				<Select.Content>
					{#each selectFields as field (field.uuid)}
						<Select.Item value={field.uuid}>{field.name}</Select.Item>
					{/each}
				</Select.Content>
			</Select.Root>
			<Button disabled={!draftFieldUuid} onclick={confirmField}>Confirmer</Button>
		</div>
		{#if suggestedField}
			<p class="text-xs text-muted-foreground">Suggestion : {suggestedField.name}</p>
		{/if}
	</div>
{:else}
	<div class="flex min-h-0 flex-1 flex-col overflow-hidden">
		<div class="min-h-0 flex-1 overflow-auto p-3">
			<div class="flex w-max min-w-full items-start gap-3">
				{#each (selectedField.props?.options ?? []) as option, index}
					{@const columnRows = rows.filter((row) => getColumnValue(row, option))}
					<section class="flex w-72 shrink-0 flex-col rounded-lg border bg-muted/30">
						<header class="sticky top-0 z-10 flex items-center justify-between rounded-t-lg border-b bg-background px-3 py-2">
							<h3 class="truncate text-sm font-medium">{optionLabel(option)}</h3>
							<span class="text-xs text-muted-foreground">{columnRows.length}</span>
						</header>
						<div class="flex flex-col gap-2 p-2">
							{#each columnRows as row (String(row.id))}
								<article class="min-w-0 rounded-md border bg-background p-2 shadow-sm">
									{#if displayMode === 'compact'}
										<div class="mb-2 flex items-start gap-2">
											<div class="min-w-0 flex-1">
												<CustomTableRecordCard tableUuid={table.uuid} record={row} />
											</div>
											<Button size="icon-xs" variant="ghost" aria-label="Voir l'enregistrement" onclick={() => openRecord(row.id)}>
												<Eye class="size-3.5" />
											</Button>
										</div>
										<div class="flex flex-col gap-1.5">
											{#each table.custom_fields.filter((field) => field.field_type !== 'id' && field.uuid !== selectedField.uuid) as field (field.uuid)}
												{@const fieldType = customTableFieldTypes.get(field.field_type)}
												{@const InputComponent = fieldType?.InputComponent}
												{#if fieldType?.InputComponent}
													<div class="min-w-0">
														<div class="mb-0.5 text-[10px] text-muted-foreground">{field.name}</div>
														<InputComponent
															config={field.props ?? {}}
															value={Object.hasOwn(edited[row.id] ?? {}, field.normalized_name) ? edited[row.id][field.normalized_name] : (row.values?.[field.normalized_name] ?? null)}
															table_uuid={field.table_uuid}
															required={field.is_required}
															onChange={(value) => handleChange(row, field, value)}
														/>
													</div>
												{/if}
											{/each}
										</div>
								{:else}
									<div class="mb-2 flex items-center justify-between">
										<span class="text-xs text-muted-foreground">#{row.id}</span>
										<Button size="icon-xs" variant="ghost" aria-label="Voir l'enregistrement" onclick={() => openRecord(row.id)}>
											<Eye class="size-3.5" />
										</Button>
									</div>
									{#each table.custom_fields.filter((field) => field.field_type !== 'id' && field.uuid !== selectedField.uuid) as field (field.uuid)}
										{@const fieldType = customTableFieldTypes.get(field.field_type)}
										{#if fieldType?.DisplayComponent}
											<div class="mb-1 min-w-0">
												<div class="text-[10px] text-muted-foreground">{field.name}</div>
												{@const DisplayComponent = fieldType.DisplayComponent}
												<DisplayComponent value={row.values?.[field.normalized_name]} config={field.props ?? {}} />
											</div>
										{/if}
									{/each}
								{/if}
								</article>
							{/each}
						</div>
					</section>
				{/each}
			</div>
		</div>
		<div class="flex items-center justify-between border-t bg-background p-2">
			<div class="flex items-center gap-2">
				<span class="text-sm text-muted-foreground">{rows.length} enregistrements affichés</span>
				{#if Object.values(edited).some((values) => Object.keys(values).length > 0)}
					<Button size="xs" onclick={saveChanges} disabled={saving}>
						<Save class="size-3" />{saving ? 'Sauvegarde...' : 'Sauvegarder'}
					</Button>
				{/if}
			</div>
			<div class="flex items-center gap-2">
				<TableSettingsDropdown
					onGeneral={() => (generalDialogOpen = true)}
					onRelation={() => (relationDialogOpen = true)}
					onDelete={() => (deleteDialogOpen = true)}
				/>
				<div class="flex items-center rounded-md border p-0.5">
					<Button size="icon-xs" variant={displayMode === 'normal' ? 'secondary' : 'ghost'} aria-label="Mode normal" onclick={() => setDisplayMode('normal')}>
						<Rows3 class="size-3.5" />
					</Button>
					<Button size="icon-xs" variant={displayMode === 'compact' ? 'secondary' : 'ghost'} aria-label="Mode compact" onclick={() => setDisplayMode('compact')}>
						<LayoutGrid class="size-3.5" />
					</Button>
				</div>
				<ViewRowCountControl {ctx} />
			</div>
		</div>
	</div>
{/if}

<CustomTableRecordDetailDialog bind:open={detailOpen} table={table} recordId={selectedRecordId} />

<TableDetailsDialog bind:open={generalDialogOpen} {table} onSaved={saveTableDetails} />
<RelationMetadataDialog bind:open={relationDialogOpen} {table} onSaved={saveRelationMetadata} />

<AlertDialog.Root bind:open={deleteDialogOpen}>
	<AlertDialog.Content size="sm">
		<AlertDialog.Header>
			<AlertDialog.Title>Supprimer la table ?</AlertDialog.Title>
			<AlertDialog.Description>
				La table « {table.plural_name} », ses colonnes et tous ses enregistrements seront supprimés. Cette action est irréversible.
			</AlertDialog.Description>
		</AlertDialog.Header>
		<AlertDialog.Footer>
			<AlertDialog.Cancel variant="outline">Annuler</AlertDialog.Cancel>
			<AlertDialog.Action variant="destructive" onclick={deleteTable}>Supprimer</AlertDialog.Action>
		</AlertDialog.Footer>
	</AlertDialog.Content>
</AlertDialog.Root>
