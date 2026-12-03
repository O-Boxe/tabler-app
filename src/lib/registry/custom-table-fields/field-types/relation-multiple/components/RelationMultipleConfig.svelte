<script lang="ts">
	import { Plus, Trash2, X } from '@lucide/svelte';
	import * as Field from '#lib/components/ui/field/index.js';
	import { Input } from '#lib/components/ui/input/index.js';
	import Checkbox from '#lib/components/ui/checkbox/checkbox.svelte';
	import Button from '#lib/components/ui/button/button.svelte';
	import { customTables } from '#lib/registry/custom-tables/custom-tables-registry.ts';
	import type { LineManagementConfig, RelationMultipleFieldConfig } from '../types';

	const DEFAULT_LINE_MANAGEMENT: LineManagementConfig = {
		enabled: false,
		hide_column_labels: false,
		hide_field_labels: false,
		show_row_numbers: false,
		columns: []
	};

	let {
		config,
		onChange
	}: {
		config: RelationMultipleFieldConfig;
		onChange: (config: RelationMultipleFieldConfig) => void;
	} = $props();

	const tables = customTables.selectAll();
	const relatedTable = $derived($tables.find((table) => table.uuid === config.table_uuid));
	const lineManagement = $derived(config.line_management ?? DEFAULT_LINE_MANAGEMENT);

	function updateLineManagement(update: Partial<LineManagementConfig>) {
		onChange({
			...config,
			line_management: { ...lineManagement, ...update }
		});
	}

	function updateColumn(index: number, update: Partial<LineManagementConfig['columns'][number]>) {
		updateLineManagement({
			columns: lineManagement.columns.map((column, columnIndex) =>
				columnIndex === index ? { ...column, ...update } : column
			)
		});
	}

	function updateField(
		columnIndex: number,
		fieldIndex: number,
		update: Partial<LineManagementConfig['columns'][number]['fields'][number]>
	) {
		const column = lineManagement.columns[columnIndex];
		if (!column) return;

		updateColumn(columnIndex, {
			fields: column.fields.map((field, index) =>
				index === fieldIndex ? { ...field, ...update } : field
			)
		});
	}

	function addColumn() {
		updateLineManagement({
			columns: [
				...lineManagement.columns,
				{ label: `Colonne ${lineManagement.columns.length + 1}`, fields: [] }
			]
		});
	}

	function removeColumn(index: number) {
		updateLineManagement({
			columns: lineManagement.columns.filter((_, columnIndex) => columnIndex !== index)
		});
	}

	function addField(columnIndex: number, fieldUuid: string) {
		if (!fieldUuid) return;
		const column = lineManagement.columns[columnIndex];
		if (!column || column.fields.some((field) => field.field_uuid === fieldUuid)) return;

		updateColumn(columnIndex, {
			fields: [...column.fields, { field_uuid: fieldUuid }]
		});
	}

	function updateTable(tableUuid: string) {
		if (tableUuid === config.table_uuid) return;
		onChange({
			...config,
			table_uuid: tableUuid,
			line_management: { ...DEFAULT_LINE_MANAGEMENT, columns: [] }
		});
	}

	function fieldName(fieldUuid: string) {
		const field = relatedTable?.custom_fields.find((candidate) => candidate.uuid === fieldUuid);
		return field?.name ?? field?.normalized_name ?? 'Champ supprimé';
	}
</script>

<Field.Field>
	<Field.Label for="relation-table">Table liée</Field.Label>
	{#if $tables.length > 0}
		<select
			id="relation-table"
			class="h-9 w-full rounded-md border border-input bg-background px-3 text-sm text-foreground shadow-xs outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
			value={config.table_uuid}
			onchange={(event) => updateTable(event.currentTarget.value)}
		>
			<option value="">Choisir une table</option>
			{#each $tables as table (table.uuid)}
				<option value={table.uuid}>{table.singular_name}</option>
			{/each}
		</select>
	{:else}
		<Input
			id="relation-table"
			value={config.table_uuid}
			placeholder="UUID de la table"
			oninput={(event) => updateTable(event.currentTarget.value)}
		/>
	{/if}
	<Field.Description>Choisissez la table contenant les enregistrements liés.</Field.Description>
</Field.Field>

<Field.Field orientation="horizontal">
	<Checkbox
		id="line-management-enabled"
		checked={lineManagement.enabled}
		onCheckedChange={(checked) => updateLineManagement({ enabled: checked === true })}
	/>
	<Field.Content>
		<Field.Label for="line-management-enabled">Activer la gestion des lignes</Field.Label>
		<Field.Description
			>Configurer l’affichage des lignes de cette relation multiple.</Field.Description
		>
	</Field.Content>
</Field.Field>

{#if lineManagement.enabled}
	{#if !relatedTable}
		<p class="text-sm text-muted-foreground">
			Choisissez une table liée pour configurer ses lignes.
		</p>
	{:else}
		<Field.FieldGroup class="gap-4 rounded-md border border-border p-3">
			<Field.Field orientation="horizontal">
				<Checkbox
					id="line-management-hide-column-labels"
					checked={lineManagement.hide_column_labels}
					onCheckedChange={(checked) =>
						updateLineManagement({ hide_column_labels: checked === true })}
				/>
				<Field.Label for="line-management-hide-column-labels"
					>Masquer les libellés des colonnes</Field.Label
				>
			</Field.Field>
			<Field.Field orientation="horizontal">
				<Checkbox
					id="line-management-hide-field-labels"
					checked={lineManagement.hide_field_labels}
					onCheckedChange={(checked) =>
						updateLineManagement({ hide_field_labels: checked === true })}
				/>
				<Field.Label for="line-management-hide-field-labels"
					>Masquer les libellés des champs</Field.Label
				>
			</Field.Field>
			<Field.Field orientation="horizontal">
				<Checkbox
					id="line-management-show-row-numbers"
					checked={lineManagement.show_row_numbers ?? false}
					onCheckedChange={(checked) =>
						updateLineManagement({ show_row_numbers: checked === true })}
				/>
				<Field.Label for="line-management-show-row-numbers"
					>Afficher la numérotation des lignes</Field.Label
				>
			</Field.Field>

			<div class="flex flex-col gap-3">
				<div class="flex items-center justify-between gap-2">
					<h4 class="text-sm font-medium">Colonnes du tableau</h4>
					<Button type="button" variant="outline" size="xs" onclick={addColumn}>
						<Plus class="size-3.5" />
						Ajouter une colonne
					</Button>
				</div>

				{#each lineManagement.columns as column, columnIndex (columnIndex)}
					<div class="flex flex-col gap-3 rounded-md border border-border p-3">
						<div class="flex items-center gap-2">
							<Input
								aria-label={`Libellé de la colonne ${columnIndex + 1}`}
								value={column.label}
								placeholder={`Colonne ${columnIndex + 1}`}
								oninput={(event) => updateColumn(columnIndex, { label: event.currentTarget.value })}
							/>
							<Button
								type="button"
								variant="ghost"
								size="icon-xs"
								aria-label={`Supprimer la colonne ${columnIndex + 1}`}
								onclick={() => removeColumn(columnIndex)}
							>
								<Trash2 class="size-4" />
							</Button>
						</div>

						{#each column.fields as field, fieldIndex (`${columnIndex}-${fieldIndex}`)}
							<div class="flex items-center gap-2 rounded-sm bg-muted/50 px-2 py-1.5">
								<span class="min-w-0 flex-1 truncate text-sm">{fieldName(field.field_uuid)}</span>
								<label class="flex shrink-0 items-center gap-2 text-xs text-muted-foreground">
									<Checkbox
										checked={field.hidden ?? false}
										aria-label={`Masquer le champ ${fieldName(field.field_uuid)}`}
										onCheckedChange={(checked) =>
											updateField(columnIndex, fieldIndex, { hidden: checked === true })}
									/>
									Masqué
								</label>
								<Button
									type="button"
									variant="ghost"
									size="icon-xs"
									aria-label={`Retirer le champ ${fieldName(field.field_uuid)}`}
									onclick={() =>
										updateColumn(columnIndex, {
											fields: column.fields.filter((_, index) => index !== fieldIndex)
										})}
								>
									<X class="size-3.5" />
								</Button>
							</div>
						{/each}

						<select
							aria-label={`Ajouter un champ à la colonne ${columnIndex + 1}`}
							class="h-9 w-full rounded-md border border-input bg-background px-3 text-sm text-foreground shadow-xs outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
							value=""
							onchange={(event) => addField(columnIndex, event.currentTarget.value)}
						>
							<option value="">Ajouter un champ…</option>
							{#each relatedTable.custom_fields.filter((field) => !column.fields.some((selected) => selected.field_uuid === field.uuid)) as field (field.uuid)}
								<option value={field.uuid}>{field.name}</option>
							{/each}
						</select>
					</div>
				{:else}
					<p class="text-sm text-muted-foreground">Aucune colonne configurée.</p>
				{/each}
			</div>

			<Field.Field>
				<Field.Label for="line-management-header"
					>Champ affiché dans l’en-tête du tableau</Field.Label
				>
				<select
					id="line-management-header"
					class="h-9 w-full rounded-md border border-input bg-background px-3 text-sm text-foreground shadow-xs outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
					value={lineManagement.header_field_uuid ?? ''}
					onchange={(event) =>
						updateLineManagement({
							header_field_uuid: event.currentTarget.value || undefined
						})}
				>
					<option value="">Aucun</option>
					{#each relatedTable.custom_fields as field (field.uuid)}
						<option value={field.uuid}>{field.name}</option>
					{/each}
				</select>
			</Field.Field>

			<Field.Field>
				<Field.Label for="line-management-footer">Champ affiché en bas du tableau</Field.Label>
				<select
					id="line-management-footer"
					class="h-9 w-full rounded-md border border-input bg-background px-3 text-sm text-foreground shadow-xs outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
					value={lineManagement.footer_field_uuid ?? ''}
					onchange={(event) =>
						updateLineManagement({
							footer_field_uuid: event.currentTarget.value || undefined
						})}
				>
					<option value="">Aucun</option>
					{#each relatedTable.custom_fields as field (field.uuid)}
						<option value={field.uuid}>{field.name}</option>
					{/each}
				</select>
				<Field.Description
					>Ce champ peut servir de total ou d’autre valeur récapitulative.</Field.Description
				>
			</Field.Field>
		</Field.FieldGroup>
	{/if}
{/if}
