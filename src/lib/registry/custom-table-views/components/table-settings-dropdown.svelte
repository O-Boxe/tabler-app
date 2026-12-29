<script lang="ts">
	import { del } from '#lib/api.js';
	import { goto } from '$app/navigation';
	import * as AlertDialog from '#lib/components/ui/alert-dialog/index.js';
	import * as DropdownMenu from '#lib/components/ui/dropdown-menu/index.js';
	import { registerCustomTables, customTables } from '#lib/registry/custom-tables/custom-tables-registry.ts';
	import { localizeHref, path } from '#lib/path.js';
	import { toast } from 'svelte-sonner';
	import {
		Settings2, Edit, Link2, DoorOpen, FileTextSparkles, CircleGauge, Database,
		Filter, Download, FileDown, CopyPlus, Eraser, Trash2, Plus
	} from '@lucide/svelte';
	import ChooseFieldTypeDialog from '#lib/registry/custom-table-fields/components/choose-field-type-dialog.svelte';
	import CreateFieldDialog from '#lib/registry/custom-table-fields/components/create-field-dialog.svelte';
	import DeleteFieldDialog from '#lib/registry/custom-table-fields/components/delete-field-dialog.svelte';
	import { page } from '$app/state';
	import { customTableFieldTypes } from '#lib/registry/custom-table-fields/custom-table-field-types-registry.ts';
	import Button from '#lib/components/ui/button/button.svelte';
	import RelationMetadataDialog from '../custom-table-view-types/database-table/relation-metadata-dialog.svelte';
	import TableDetailsDialog from '../custom-table-view-types/database-table/table-details-dialog.svelte';
	import PortalAccessDialog from '#lib/registry/portal-access/components/portal-access-dialog.svelte';
	import CsvImportDialog from '#lib/registry/custom-tables/components/csv-import-dialog.svelte';
	import CsvExportDialog from '#lib/registry/custom-tables/components/csv-export-dialog.svelte';
	import DuplicateTableDialog from '#lib/registry/custom-tables/components/duplicate-table-dialog.svelte';
	import FilterPerformanceDialog from '../custom-table-view-types/database-table/filter-performance-dialog.svelte';
	import WritePerformanceDialog from '../custom-table-view-types/database-table/write-performance-dialog.svelte';
	import PdfProjectionMappingsDialog from '#lib/registry/pdf-editor/variables/pdf-projection-mappings-dialog.svelte';

	let {
		table,
		current_filter = null,
		onReload,
		onQuickFilter
	}: {
		table: any;
		current_filter?: any;
		onReload?: () => void | Promise<void>;
		onQuickFilter?: (field: any) => void;
	} = $props();

	let clearOpen = $state(false);
	let deleteOpen = $state(false);
	let generalOpen = $state(false);
	let relationOpen = $state(false);
	let portalOpen = $state(false);
	let pdfOpen = $state(false);
	let performanceOpen = $state(false);
	let writePerformanceOpen = $state(false);
	let importOpen = $state(false);
	let exportOpen = $state(false);
	let duplicateOpen = $state(false);
	let chooseFieldOpen = $state(false);
	let createFieldOpen = $state(false);
	let deleteFieldOpen = $state(false);
	let clearFieldOpen = $state(false);
	let targetField = $state(null);
	let fieldType = $state(null);
	let clearingField = $state(false);

	function selectFieldType(selectedType: any) {
		fieldType = selectedType;
		chooseFieldOpen = false;
		createFieldOpen = true;
	}

	async function clearFieldValues() {
		if (!targetField || clearingField) return;
		clearingField = true;
		try {
			await del('/custom-tables/' + encodeURIComponent(table.uuid) + '/fields/' + encodeURIComponent(targetField.uuid) + '/values');
			clearFieldOpen = false;
			await reload();
			toast.success('La colonne « ' + targetField.name + ' » a été vidée.');
		} catch (error) {
			toast.error(error?.response?.data?.error ?? 'Impossible de vider cette colonne.');
		} finally {
			clearingField = false;
		}
	}

	async function deleteField() {
		if (!targetField) return;
		try {
			await del('/custom-fields/' + targetField.uuid);
			await registerCustomTables();
			deleteFieldOpen = false;
			await reload();
		} catch (error) {
			toast.error(error?.response?.data?.error ?? 'Impossible de supprimer cette colonne.');
		}
	}

	function reload() {
		return onReload?.();
	}

	function saveTableDetails(details: any) {
		table = { ...table, ...details };
		customTables.update(table.uuid, details);
	}

	function saveRelationMetadata(metadata: any) {
		table = { ...table, ...metadata };
		customTables.update(table.uuid, metadata);
	}

	function clearTable() {
		toast.promise(
			(async () => {
				await del(`/custom-tables/${table.uuid}/records`);
				await reload();
				clearOpen = false;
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
				await del(`/custom-tables/${table.uuid}`);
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

<DropdownMenu.Root>
	<DropdownMenu.Trigger>
		{#snippet child({ props })}
			<Button {...props} variant="ghost" size="icon-xs" aria-label="Options de la table">
				<Settings2 />
			</Button>
		{/snippet}
	</DropdownMenu.Trigger>
	<DropdownMenu.Content side="top" align="start" class="w-52">
		<DropdownMenu.Item onclick={() => (exportOpen = true)}><Download />Exporter en CSV</DropdownMenu.Item>
		<DropdownMenu.Item onclick={() => (importOpen = true)}><FileDown />Importer</DropdownMenu.Item>
		<DropdownMenu.Separator />
		<DropdownMenu.Item onclick={() => (generalOpen = true)}><Edit />Général</DropdownMenu.Item>
		<DropdownMenu.Sub>
			<DropdownMenu.SubTrigger><CircleGauge />Performance</DropdownMenu.SubTrigger>
			<DropdownMenu.SubContent>
				<DropdownMenu.Item onclick={() => (writePerformanceOpen = true)}><Database />Écritures</DropdownMenu.Item>
				<DropdownMenu.Item onclick={() => (performanceOpen = true)}><Filter />Filtres</DropdownMenu.Item>
			</DropdownMenu.SubContent>
		</DropdownMenu.Sub>
		<DropdownMenu.Sub>
			<DropdownMenu.SubTrigger><Settings2 />Configuration</DropdownMenu.SubTrigger>
			<DropdownMenu.SubContent>
				<DropdownMenu.Sub>
					<DropdownMenu.SubTrigger><Settings2 />Colonnes</DropdownMenu.SubTrigger>
					<DropdownMenu.SubContent class="max-h-[min(70vh,32rem)] w-56 overflow-y-auto">
						<DropdownMenu.Item onclick={() => { targetField = null; fieldType = null; chooseFieldOpen = true; }}><Plus />Ajouter un champ</DropdownMenu.Item>
						<DropdownMenu.Separator />
						{#each (table.custom_fields ?? []) as field (field.uuid)}
							<DropdownMenu.Sub>
								<DropdownMenu.SubTrigger>{field.name}</DropdownMenu.SubTrigger>
								<DropdownMenu.SubContent class="w-48">
									{#if field.field_type === 'id'}
										<DropdownMenu.Item disabled={!onQuickFilter} onclick={() => onQuickFilter?.(field)}><Filter />Filtre rapide</DropdownMenu.Item>
									{:else}
										{#if (customTableFieldTypes.get(field.field_type)?.filterOperators.length ?? 0) > 0}
											<DropdownMenu.Item disabled={!onQuickFilter} onclick={() => onQuickFilter?.(field)}><Filter />Filtre rapide</DropdownMenu.Item>
										{/if}
										<DropdownMenu.Item onclick={() => { targetField = field; fieldType = customTableFieldTypes.get(field.field_type); createFieldOpen = true; }}><Edit />Éditer</DropdownMenu.Item>
										{#if !field.is_required}
											<DropdownMenu.Item onclick={() => { targetField = field; clearFieldOpen = true; }}><Eraser />Vider la colonne</DropdownMenu.Item>
										{/if}
										<DropdownMenu.Item variant="destructive" onclick={() => { targetField = field; deleteFieldOpen = true; }}><Trash2 />Supprimer</DropdownMenu.Item>
									{/if}
								</DropdownMenu.SubContent>
							</DropdownMenu.Sub>
						{/each}
					</DropdownMenu.SubContent>
				</DropdownMenu.Sub>
				<DropdownMenu.Separator />
				<DropdownMenu.Item onclick={() => (relationOpen = true)}><Link2 />Relation</DropdownMenu.Item>
				<DropdownMenu.Item onclick={() => (portalOpen = true)}><DoorOpen />Accès au portail</DropdownMenu.Item>
				<DropdownMenu.Item onclick={() => (pdfOpen = true)}><FileTextSparkles />Relier les PDF</DropdownMenu.Item>
			</DropdownMenu.SubContent>
		</DropdownMenu.Sub>
		<DropdownMenu.Separator />
		<DropdownMenu.Item onclick={() => (duplicateOpen = true)}><CopyPlus />Dupliquer la table</DropdownMenu.Item>
		<DropdownMenu.Item onclick={() => (clearOpen = true)}><Eraser />Vider la table</DropdownMenu.Item>
		<DropdownMenu.Item variant="destructive" onclick={() => (deleteOpen = true)}><Trash2 />Supprimer la table</DropdownMenu.Item>
	</DropdownMenu.Content>
</DropdownMenu.Root>

<AlertDialog.Root bind:open={clearOpen}>
	<AlertDialog.Content size="sm">
		<AlertDialog.Header>
			<AlertDialog.Media class="bg-destructive/10 text-destructive dark:bg-destructive/20"><Eraser /></AlertDialog.Media>
			<AlertDialog.Title>Vider la table ?</AlertDialog.Title>
			<AlertDialog.Description>Tous les enregistrements de « {table.plural_name} » seront supprimés. Cette action est irréversible.</AlertDialog.Description>
		</AlertDialog.Header>
		<AlertDialog.Footer>
			<AlertDialog.Cancel variant="outline">Annuler</AlertDialog.Cancel>
			<AlertDialog.Action variant="destructive" onclick={clearTable}>Vider</AlertDialog.Action>
		</AlertDialog.Footer>
	</AlertDialog.Content>
</AlertDialog.Root>

<AlertDialog.Root bind:open={deleteOpen}>
	<AlertDialog.Content size="sm">
		<AlertDialog.Header>
			<AlertDialog.Media class="bg-destructive/10 text-destructive dark:bg-destructive/20"><Trash2 /></AlertDialog.Media>
			<AlertDialog.Title>Supprimer la table ?</AlertDialog.Title>
			<AlertDialog.Description>La table « {table.plural_name} », ses colonnes et tous ses enregistrements seront supprimés. Cette action est irréversible.</AlertDialog.Description>
		</AlertDialog.Header>
		<AlertDialog.Footer>
			<AlertDialog.Cancel variant="outline">Annuler</AlertDialog.Cancel>
			<AlertDialog.Action variant="destructive" onclick={deleteTable}>Supprimer</AlertDialog.Action>
		</AlertDialog.Footer>
	</AlertDialog.Content>
</AlertDialog.Root>

<RelationMetadataDialog bind:open={relationOpen} {table} onSaved={saveRelationMetadata} />
<TableDetailsDialog bind:open={generalOpen} {table} onSaved={saveTableDetails} />
<PortalAccessDialog bind:open={portalOpen} table_uuid={table.uuid} />
<CsvImportDialog bind:open={importOpen} table_uuid={table.uuid} onComplete={reload} />
<CsvExportDialog bind:open={exportOpen} table_uuid={table.uuid} table_name={table.plural_name} current_filter={current_filter} />
<DuplicateTableDialog bind:open={duplicateOpen} table_uuid={table.uuid} />
<FilterPerformanceDialog bind:open={performanceOpen} table_uuid={table.uuid} table_name={table.plural_name} />
<WritePerformanceDialog bind:open={writePerformanceOpen} table_uuid={table.uuid} table_name={table.plural_name} />
<PdfProjectionMappingsDialog mode="uuid" table_uuid={table.uuid} allowConstants={true} bind:open={pdfOpen} />
<ChooseFieldTypeDialog bind:open={chooseFieldOpen} onSelectFieldType={selectFieldType} />
<CreateFieldDialog tableUuid={page.params.table_uuid} bind:open={createFieldOpen} field={targetField} fields={table.custom_fields ?? []} {fieldType} />
<DeleteFieldDialog confirm={deleteField} bind:open={deleteFieldOpen} />
<AlertDialog.Root bind:open={clearFieldOpen}>
	<AlertDialog.Content size="sm">
		<AlertDialog.Header>
			<AlertDialog.Media class="bg-destructive/10 text-destructive dark:bg-destructive/20"><Eraser /></AlertDialog.Media>
			<AlertDialog.Title>Vider la colonne ?</AlertDialog.Title>
			<AlertDialog.Description>Toutes les valeurs de « {targetField?.name} » seront supprimées des enregistrements. Les enregistrements seront conservés.</AlertDialog.Description>
		</AlertDialog.Header>
		<AlertDialog.Footer>
			<AlertDialog.Cancel variant="outline" disabled={clearingField}>Annuler</AlertDialog.Cancel>
			<Button variant="destructive" disabled={clearingField} onclick={clearFieldValues}>{clearingField ? 'Vidage...' : 'Vider la colonne'}</Button>
		</AlertDialog.Footer>
	</AlertDialog.Content>
</AlertDialog.Root>
