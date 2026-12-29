<script>
	import { del, put } from '#lib/api.js';
	import { goto } from '$app/navigation';
	import * as AlertDialog from '#lib/components/ui/alert-dialog/index.js';
	import Button from '#lib/components/ui/button/button.svelte';
	import * as ButtonGroup from '#lib/components/ui/button-group/index.js';
	import * as Dialog from '#lib/components/ui/dialog/index.js';
	import * as DropdownMenu from '#lib/components/ui/dropdown-menu/index.js';
	import AdvancedFilter from '#lib/registry/custom-tables/components/advanced-filter.svelte';
	import AdvancedFilterCondition from '#lib/registry/custom-tables/components/advanced-filter-condition.svelte';
	import { resolveCalculationValues } from '#lib/registry/custom-table-fields/field-types/calculation/calculation-resolution';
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
		Filter,
		Edit,
		Trash2,
		Eraser,
		Link2,
		DoorOpen,

		FileDown,
		Download,
		CopyPlus,

		CircleGauge,

		FileTextSparkles



	} from '@lucide/svelte';
	import { toast } from 'svelte-sonner';
	import { localizeHref, path } from '#lib/path.js';
	import RelationMetadataDialog from './relation-metadata-dialog.svelte';
	import TableDetailsDialog from './table-details-dialog.svelte';
	import PortalAccessDialog from '#lib/registry/portal-access/components/portal-access-dialog.svelte';
	import { constants } from '#lib/registry/constants/constant-registry.ts';
	import CsvImportDialog from '#lib/registry/custom-tables/components/csv-import-dialog.svelte';
	import CsvExportDialog from '#lib/registry/custom-tables/components/csv-export-dialog.svelte';
	import DuplicateTableDialog from '#lib/registry/custom-tables/components/duplicate-table-dialog.svelte';
	import FilterPerformanceDialog from './filter-performance-dialog.svelte';
	import { serializeApiFilter } from '#lib/registry/custom-tables/components/advanced-filter-types.ts';
	import PdfProjectionMappingsDialog from '#lib/registry/pdf-editor/variables/pdf-projection-mappings-dialog.svelte';


	let {
		ctx = $bindable(null),
		addMode = $bindable(false),
		edited = $bindable({}),
		rows = $bindable(null),
		simpleFilters = $bindable([]),
		advancedFilter = $bindable(null),
		advancedFilterEnabled = $bindable(false)
	} = $props();

	let clearTableDialogOpen = $state(false);
	let deleteTableDialogOpen = $state(false);
	let portalAccessIsOpen = $state(false);
	let relationMetadataDialogOpen = $state(false);
	let tableDetailsDialogOpen = $state(false);
	let tableImportDialogOpen = $state(false);
	let tableExportDialogOpen = $state(false);
	let duplicateTableDialogOpen = $state(false);
	let filterPerformanceDialogOpen = $state(false);
	let advancedFilterDialogOpen = $state(false);
	let draftAdvancedFilter = $state(null);
    let pdfMappingTableIsOpen = $state(false);

	const allConstants = constants.selectAll();

	const currentFilter = $derived(
		advancedFilterEnabled
			? advancedFilter
			: serializeApiFilter(
					{ kind: 'group', id: 'simple-filters', mode: 'and', children: simpleFilters },
						ctx.table.custom_fields
					)
	);

	const bindableValues = $derived(
		($allConstants ?? []).map((constant) => ({
			field_type: constant.field_type,
			bind_type: 'constant',
			name: constant.name,
			uuid: constant.uuid
		}))
	);

	function openAdvancedFilterDialog() {
		draftAdvancedFilter = advancedFilterEnabled ? advancedFilter : null;
		advancedFilterDialogOpen = true;
	}

	function updateSimpleFilter(updatedFilter) {
		simpleFilters = simpleFilters.map((filter) =>
			filter.id === updatedFilter.id ? updatedFilter : filter
		);
		ctx.offset = 0;
		ctx.reload();
	}

	function removeSimpleFilter(filterId) {
		simpleFilters = simpleFilters.filter((filter) => filter.id !== filterId);
		ctx.offset = 0;
		ctx.reload();
	}

	async function applyAdvancedFilter() {
		advancedFilter = draftAdvancedFilter;
		advancedFilterEnabled = draftAdvancedFilter !== null;
		ctx.offset = 0;
		await ctx.reload();
		advancedFilterDialogOpen = false;
	}

	async function disableAdvancedFilter() {
		advancedFilter = null;
		advancedFilterEnabled = false;
		ctx.offset = 0;
		await ctx.reload();
	}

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
				await goto(localizeHref(`${path.home}/tables`));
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

<Dialog.Root bind:open={advancedFilterDialogOpen}>
	<Dialog.Content class="max-h-[85vh] overflow-y-auto sm:max-w-4xl">
		<Dialog.Header>
			<Dialog.Title>Filtres avancés</Dialog.Title>
			<Dialog.Description>
				Combinez des conditions avec ET ou OU, des groupes imbriqués et des champs liés.
			</Dialog.Description>
		</Dialog.Header>
		<AdvancedFilter
			tableUuid={ctx.table.uuid}
			filter={draftAdvancedFilter}
			{bindableValues}
			onChange={(filter) => (draftAdvancedFilter = filter)}
		/>
		<Dialog.Footer>
			<Button variant="ghost" onclick={() => (draftAdvancedFilter = null)}>
				<X class="size-3" />
				Effacer
			</Button>
			<Button variant="outline" onclick={() => (advancedFilterDialogOpen = false)}>Annuler</Button>
			<Button onclick={applyAdvancedFilter}>Appliquer</Button>
		</Dialog.Footer>
	</Dialog.Content>
</Dialog.Root>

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
						const updates = [];
						for (const [rowId, editedRow] of Object.entries(edited)) {
							if (Object.keys(editedRow).length === 0) continue;

							const row = rows?.find((candidate) => String(candidate.id) === rowId);
							if (!row) {
								toast.error(`L’entrée « ${rowId} » est introuvable.`);
								return;
							}

							const resolution = resolveCalculationValues(ctx.table.custom_fields, {
								...row.values,
								...editedRow
							});
							const firstError = Object.entries(resolution.errors)[0];
							if (firstError) {
								const [fieldName, message] = firstError;
								const field = ctx.table.custom_fields.find(
									(candidate) => candidate.normalized_name === fieldName
								);
								toast.error(`Calcul « ${field?.name ?? fieldName} » : ${message}`);
								return;
							}

							const calculationValues = Object.fromEntries(
								ctx.table.custom_fields
									.filter((field) => field.field_type === 'calculation')
									.map((field) => [field.normalized_name, resolution.values[field.normalized_name]])
							);
							updates.push(
								put(`/custom-tables/${ctx.table.uuid}/records/${rowId}`, {
									...editedRow,
									...calculationValues
								})
							);
						}

						toast.promise(Promise.all(updates), {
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
	{#if !advancedFilterEnabled && simpleFilters.length > 0}
		<div class="overflow-x-auto border-b border-border p-1">
			<div class="flex w-max min-w-full items-center gap-2">
				{#each simpleFilters as filter, index (filter.id)}
					{@const field = ctx.table.custom_fields.find(
						(candidate) => candidate.uuid === filter.fieldUuid
					)}
					{#if field}
						{#if index > 0}
							<span class="text-xs font-medium text-muted-foreground">ET</span>
						{/if}
						<AdvancedFilterCondition
							rule={filter}
							fields={[field]}
							showField={false}
							onChange={updateSimpleFilter}
							onRemove={() => removeSimpleFilter(filter.id)}
						/>
					{/if}
				{/each}
			</div>
		</div>
	{/if}
	<div class="flex items-center justify-between p-1">
		<div class="flex items-center gap-1">
			<DropdownMenu.Root>
				<DropdownMenu.Trigger>
					{#snippet child({ props })}
						<Button {...props} variant="ghost" size="icon-xs" aria-label="Paramètres de la table">
							<Settings2 />
						</Button>
					{/snippet}
				</DropdownMenu.Trigger>
				<DropdownMenu.Content side="top" align="start" class="w-45">

					<DropdownMenu.Item onclick={() => (tableExportDialogOpen = true)}>
						<Download />
						Exporter en CSV
					</DropdownMenu.Item>
					<DropdownMenu.Item onclick={() => (tableImportDialogOpen = true)}>
						<FileDown />
						Importer
					</DropdownMenu.Item>
                    <DropdownMenu.Separator></DropdownMenu.Separator>
					<DropdownMenu.Item onclick={() => (tableDetailsDialogOpen = true)}>
						<Edit />
						Général
					</DropdownMenu.Item>
					<DropdownMenu.Sub>
						<DropdownMenu.SubTrigger>
							<CircleGauge />
							Performance
						</DropdownMenu.SubTrigger>
						<DropdownMenu.SubContent>
							<DropdownMenu.Item onclick={() => (filterPerformanceDialogOpen = true)}>
								<Filter />
								Filtres
							</DropdownMenu.Item>
						</DropdownMenu.SubContent>
					</DropdownMenu.Sub>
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
							<DropdownMenu.Item onclick={() => (portalAccessIsOpen = true)}>
								<DoorOpen />
								Accès au portail
							</DropdownMenu.Item>
							<DropdownMenu.Item onclick={() => (pdfMappingTableIsOpen = true)}>
								<FileTextSparkles />
								Relié les pdfs
							</DropdownMenu.Item>
						</DropdownMenu.SubContent>
					</DropdownMenu.Sub>
                    <DropdownMenu.Separator></DropdownMenu.Separator>
					<DropdownMenu.Item onclick={() => (duplicateTableDialogOpen = true)}>
						<CopyPlus />
						Dupliquer la table
					</DropdownMenu.Item>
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

			<h5>{ctx.table.plural_name}</h5>
		</div>
		<div class="flex items-center gap-2">
			<ButtonGroup.Root>
				<Button onclick={openAdvancedFilterDialog} variant="outline" size="xs">
					<Filter class="size-3" />
					Filtres avancés
				</Button>
				{#if advancedFilterEnabled}
					<Button
						onclick={disableAdvancedFilter}
						variant="outline"
						size="icon-xs"
						aria-label="Désactiver les filtres avancés"
					>
						<X class="size-3" />
					</Button>
				{/if}
			</ButtonGroup.Root>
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
	</div>
</div>

<PortalAccessDialog bind:open={portalAccessIsOpen} table_uuid={ctx.table.uuid}></PortalAccessDialog>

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
<CsvImportDialog
	bind:open={tableImportDialogOpen}
	table_uuid={ctx.table.uuid}
    onComplete={()=>{ctx.reload()}}
/>
<CsvExportDialog
	bind:open={tableExportDialogOpen}
	table_uuid={ctx.table.uuid}
	table_name={ctx.table.plural_name}
	current_filter={currentFilter}
/>
<DuplicateTableDialog bind:open={duplicateTableDialogOpen} table_uuid={ctx.table.uuid} />

<FilterPerformanceDialog bind:open={filterPerformanceDialogOpen} table_uuid={ctx.table.uuid} table_name={ctx.table.plural_name} />

<PdfProjectionMappingsDialog
mode="uuid"
  table_uuid={ctx.table.uuid}
  allowConstants={true}
    bind:open={pdfMappingTableIsOpen}
/>