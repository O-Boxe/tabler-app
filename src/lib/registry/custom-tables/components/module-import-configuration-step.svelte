<script lang="ts">
	import { Database, Pencil, Sheet, TextCursorInput } from '@lucide/svelte';
	import Button from '#lib/components/ui/button/button.svelte';
	import CreateFieldValueDialog, { type CustomFieldValue } from '#lib/registry/custom-table-fields/components/create-field-value-dialog.svelte';
	import type { CustomFieldType, CustomTableField } from '#lib/registry/custom-table-fields/custom-table-field-type';
	import { customTableFieldTypes } from '#lib/registry/custom-table-fields/custom-table-field-types-registry';

	type DefinitionOperation = {
		op: string;
		data: Record<string, unknown>;
	};
	type ModuleDefinition = {
		module_uuid: string;
		operations: DefinitionOperation[];
	};
	type GroupedOperation = {
		index: number;
		operation: DefinitionOperation;
	};

	let { definition, onChange }: {
		definition: ModuleDefinition;
		onChange: (definition: ModuleDefinition) => void;
	} = $props();

	let fieldDialogOpen = $state(false);
	let editingFieldType = $state<CustomFieldType<any, any> | null>(null);
	let editingField = $state<CustomTableField | null>(null);
	let editingOperationIndex = $state<number | null>(null);
	let editingTableUuid = $state<string | null>(null);
	let editingTableOperationIndex = $state<number | null>(null);

	const groups = $derived.by(() => {
		const grouped = new Map<string, GroupedOperation[]>();
		for (const [index, operation] of definition.operations.entries()) {
			const tableUuid = operation.op === 'create_custom_table'
				? String(operation.data.uuid ?? '')
				: String(operation.data.table_uuid ?? '');
			if (!tableUuid) continue;
			const items = grouped.get(tableUuid) ?? [];
			items.push({ index, operation });
			grouped.set(tableUuid, items);
		}
		return Array.from(grouped.entries()).map(([uuid, operations]) => {
			const tableOperation = operations.find(({ operation }) => operation.op === 'create_custom_table');
			const tableData = tableOperation?.operation.data;
			const label = String(tableData?.plural_name ?? tableData?.name ?? uuid);
			return { uuid, label, operations };
		});
	});

	const groupedOperationIndexes = $derived(new Set(groups.flatMap((group) => group.operations.map((item) => item.index))));
	const standaloneOperations = $derived(definition.operations
		.map((operation, index) => ({ operation, index }))
		.filter((item) => !groupedOperationIndexes.has(item.index)));

	function operationLabel(operation: DefinitionOperation) {
		switch (operation.op) {
			case 'create_custom_table': return 'Table';
			case 'create_custom_table_field': return String(operation.data.name ?? 'Champ sans nom');
			case 'create_custom_table_record': return 'Enregistrement';
			case 'create_role': return String(operation.data.name ?? 'Rôle');
			case 'create_pdf_document': return String(operation.data.name ?? 'Document PDF');
			case 'create_pdf_projection_mapping': return 'Mapping de projection PDF';
			case 'create_navigation_group': return String(operation.data.name ?? 'Groupe de navigation');
			case 'link_custom_table_to_navigation_group': return 'Lien table / navigation';
			case 'link_dashboard_sheet_to_navigation_group': return 'Lien feuille / navigation';
			case 'hide_custom_table': return 'Masquer une table';
			case 'create_portal_access': return 'Accès au portail';
			case 'create_dashboard_sheet': return String(operation.data.name ?? 'Feuille de calcul');
			case 'create_dashboard_row': return 'Rangée de feuille';
			case 'create_dashboard_widget': return String(operation.data.name ?? 'Widget');
			default: return operation.op;
		}
	}

	function operationDescription(operation: DefinitionOperation) {
		const data = operation.data;
		switch (operation.op) {
			case 'create_role': return 'Création d’un rôle et de ses permissions';
			case 'create_pdf_document': return 'Création d’un document PDF';
			case 'create_pdf_projection_mapping': return 'Association d’une projection à un document PDF';
			case 'create_navigation_group': return 'Création d’un groupe de navigation';
			case 'link_custom_table_to_navigation_group': return 'Ajout d’un onglet de tableau au groupe';
			case 'link_dashboard_sheet_to_navigation_group': return 'Ajout d’un onglet de feuille au groupe';
			case 'hide_custom_table': return 'Masquage de la table dans la navigation';
			case 'create_portal_access': return 'Configuration de l’accès portail pour une table';
			case 'create_dashboard_sheet': return 'Création d’une feuille de calcul';
			case 'create_dashboard_row': return 'Création d’une rangée dans la feuille';
			case 'create_dashboard_widget': return `${String(data.widget_type ?? 'Widget')} · ${Array.isArray(data.searches) ? data.searches.length : 0} recherche(s)`;
			default: return operation.op === 'create_custom_table' ? 'Configuration de la table' : '';
		}
	}

	function operationDescription(operation: DefinitionOperation) {
		if (operation.op === 'create_custom_table_record') {
			const values = operation.data.values;
			if (values && typeof values === 'object') return JSON.stringify(values);
		}
		if (operation.op === 'create_custom_table_field') {
			return String(operation.data.field_type ?? 'Type inconnu');
		}
		return operation.op === 'create_custom_table' ? 'Configuration de la table' : '';
	}

	function updateOperation(index: number, patch: Record<string, unknown>) {
		const next = JSON.parse(JSON.stringify(definition)) as ModuleDefinition;
		next.operations[index].data = { ...next.operations[index].data, ...patch };
		onChange(next);
	}

	function setIgnored(index: number, ignored: boolean) {
		updateOperation(index, { ignore: ignored });
	}

	function openTableEditor(index: number) {
		editingTableOperationIndex = index;
	}

	function saveTable(patch: Record<string, unknown>) {
		if (editingTableOperationIndex === null) return;
		updateOperation(editingTableOperationIndex, patch);
		editingTableOperationIndex = null;
	}

	function openFieldEditor(index: number, operation: DefinitionOperation) {
		const fieldTypeName = String(operation.data.field_type ?? '');
		const fieldType = customTableFieldTypes.get(fieldTypeName);
		if (!fieldType) return;

		const field: CustomTableField = {
			uuid: String(operation.data.uuid ?? ''),
			name: String(operation.data.name ?? ''),
			normalized_name: String(operation.data.normalized_name ?? ''),
			field_type: fieldTypeName,
			props: operation.data.props as Record<string, unknown> | null,
			is_unique: Boolean(operation.data.is_unique),
			is_required: Boolean(operation.data.is_required)
		};

		editingOperationIndex = index;
		editingTableUuid = String(operation.data.table_uuid ?? '');
		editingFieldType = fieldType;
		editingField = field;
		fieldDialogOpen = true;
	}

	function saveField(value: CustomFieldValue) {
		if (editingOperationIndex === null) return;
		updateOperation(editingOperationIndex, {
			name: value.name,
			normalized_name: value.normalized_name,
			is_unique: value.is_unique,
			is_required: value.is_required,
			props: value.props
		});
	}
</script>

<div class="space-y-3">
	<div class="flex flex-wrap items-end justify-between gap-2">
		<div>
			<h3 class="text-sm font-semibold">Configurer l’import</h3>
			<p class="text-xs text-muted-foreground">Choisissez les éléments à importer et ajustez la configuration des champs avant la prévisualisation.</p>
		</div>
		<p class="text-xs text-muted-foreground">{definition.operations.length} opérations</p>
	</div>

	{#each groups as group (group.uuid)}
		<section class="overflow-hidden rounded-xl border border-border bg-card">
			<header class="flex min-w-0 items-center gap-2.5 border-b border-border bg-muted/25 px-3 py-2.5">
				<div class="flex size-8 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary"><Sheet class="size-4" /></div>
				<div class="min-w-0 flex-1">
					<h4 class="truncate text-sm font-semibold">{group.label}</h4>
					<p class="text-[11px] text-muted-foreground">{group.operations.length} élément{group.operations.length > 1 ? 's' : ''}</p>
				</div>
			</header>
			<div class="divide-y divide-border/70">
				{#each group.operations as item (item.index)}
					{@const operation = item.operation}
					{@const ignored = Boolean(operation.data.ignore)}
					<div class="flex min-w-0 items-center gap-3 px-3 py-2.5 {ignored ? 'bg-muted/30 opacity-60' : ''}">
						<div class="min-w-0 flex-1">
							<div class="flex min-w-0 items-center gap-2">
								{#if operation.op === 'create_custom_table'}<Sheet class="size-3.5 shrink-0 text-muted-foreground" />
								{:else if operation.op === 'create_custom_table_field'}<TextCursorInput class="size-3.5 shrink-0 text-muted-foreground" />
								{:else}<Database class="size-3.5 shrink-0 text-muted-foreground" />{/if}
								<span class="truncate text-xs font-medium {ignored ? 'line-through' : ''}">{operationLabel(operation)}</span>
							</div>
							<p class="mt-0.5 truncate pl-5 text-[10px] text-muted-foreground">{operationDescription(operation)}</p>
						</div>
						{#if operation.op === 'create_custom_table'}
							<Button variant="ghost" size="sm" class="h-8 shrink-0 px-2" onclick={() => openTableEditor(item.index)} title="Modifier la configuration de la table">
								<Pencil class="mr-1.5 size-3.5" />Modifier
							</Button>
						{:else if operation.op === 'create_custom_table_field'}
							{@const fieldType = customTableFieldTypes.get(String(operation.data.field_type ?? ''))}
							<Button variant="ghost" size="sm" class="h-8 shrink-0 px-2" disabled={!fieldType} onclick={() => openFieldEditor(item.index, operation)} title="Modifier la configuration du champ">
								<Pencil class="mr-1.5 size-3.5" />Modifier
							</Button>
						{/if}
						<label class="flex shrink-0 cursor-pointer items-center gap-1.5 text-[11px] text-muted-foreground">
							<input
								type="checkbox"
								checked={ignored}
								onchange={(event) => setIgnored(item.index, event.currentTarget.checked)}
								class="size-3.5 rounded border-input accent-primary"
							/>
							Ignorer
						</label>
					</div>
				{/each}
			</div>
		</section>
	{/each}

	{#if standaloneOperations.length > 0}
		<section class="overflow-hidden rounded-xl border border-border bg-card">
			<header class="flex items-center gap-2.5 border-b border-border bg-muted/25 px-3 py-2.5">
				<div class="flex size-8 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary"><Database class="size-4" /></div>
				<div><h4 class="text-sm font-semibold">Autres éléments du module</h4><p class="text-[11px] text-muted-foreground">{standaloneOperations.length} opération(s)</p></div>
			</header>
			<div class="divide-y divide-border/70">
				{#each standaloneOperations as item (item.index)}
					{@const operation = item.operation}
					{@const ignored = Boolean(operation.data.ignore)}
					<div class="flex min-w-0 items-center gap-3 px-3 py-2.5 {ignored ? 'bg-muted/30 opacity-60' : ''}">
						<div class="min-w-0 flex-1">
							<p class="truncate text-xs font-medium {ignored ? 'line-through' : ''}">{operationLabel(operation)}</p>
							<p class="mt-0.5 truncate text-[10px] text-muted-foreground">{operationDescription(operation)}</p>
						</div>
						{#if operation.op !== 'create_role'}
							<label class="flex shrink-0 cursor-pointer items-center gap-1.5 text-[11px] text-muted-foreground">
								<input type="checkbox" checked={ignored} onchange={(event) => setIgnored(item.index, event.currentTarget.checked)} class="size-3.5 rounded border-input accent-primary" />
								Ignorer
							</label>
						{/if}
					</div>
				{/each}
			</div>
		</section>
	{/if}
	{#if groups.length === 0 && standaloneOperations.length === 0}
		<p class="rounded-lg border border-dashed border-border p-6 text-center text-sm text-muted-foreground">Aucune opération à configurer.</p>
	{/if}
</div>

{#if editingTableOperationIndex !== null}
	{@const tableData = definition.operations[editingTableOperationIndex].data}
	<div class="fixed inset-0 z-[100] flex items-center justify-center bg-black/50 p-4" role="presentation" onclick={(event) => { if (event.target === event.currentTarget) editingTableOperationIndex = null; }}>
		<div class="w-full max-w-md space-y-4 rounded-xl border border-border bg-background p-4 shadow-xl" role="dialog" aria-modal="true" aria-labelledby="edit-import-table-title">
			<div>
				<h3 id="edit-import-table-title" class="text-sm font-semibold">Modifier la table</h3>
				<p class="mt-1 text-xs text-muted-foreground">Ces changements seront appliqués à la définition du module importé.</p>
			</div>
			<label class="block space-y-1.5">
				<span class="text-xs font-medium">Nom au pluriel</span>
				<input class="h-9 w-full rounded-md border border-input bg-background px-3 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring" value={String(tableData.plural_name ?? '')} oninput={(event) => { const value = event.currentTarget.value; tableData.plural_name = value; }} />
			</label>
			<label class="block space-y-1.5">
				<span class="text-xs font-medium">Nom au singulier</span>
				<input class="h-9 w-full rounded-md border border-input bg-background px-3 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring" value={String(tableData.singular_name ?? '')} oninput={(event) => { const value = event.currentTarget.value; tableData.singular_name = value; }} />
			</label>
			<label class="block space-y-1.5">
				<span class="text-xs font-medium">Symbole</span>
				<input class="h-9 w-full rounded-md border border-input bg-background px-3 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring" value={String(tableData.symbol ?? '')} oninput={(event) => { const value = event.currentTarget.value; tableData.symbol = value; }} />
			</label>
			<div class="flex justify-end gap-2 pt-1">
				<Button variant="outline" size="sm" onclick={() => editingTableOperationIndex = null}>Annuler</Button>
				<Button size="sm" onclick={() => saveTable({ plural_name: tableData.plural_name, singular_name: tableData.singular_name, symbol: tableData.symbol })}>Enregistrer</Button>
			</div>
		</div>
	</div>
{/if}

{#if editingFieldType}
	<CreateFieldValueDialog
		bind:open={fieldDialogOpen}
		fieldType={editingFieldType}
		field={editingField}
		fields={definition.operations
			.filter((operation) => operation.op === 'create_custom_table_field' && operation.data.table_uuid === editingTableUuid)
			.map((operation) => ({
				uuid: String(operation.data.uuid ?? ''),
				name: String(operation.data.name ?? ''),
				normalized_name: String(operation.data.normalized_name ?? ''),
				field_type: String(operation.data.field_type ?? ''),
				props: operation.data.props as Record<string, unknown> | null
			}))}
		onChange={saveField}
	/>
{/if}
