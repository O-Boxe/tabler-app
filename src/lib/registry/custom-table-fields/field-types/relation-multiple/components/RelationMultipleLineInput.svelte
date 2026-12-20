<script lang="ts">
	import { getContext, setContext, untrack } from 'svelte';
	import { ChevronDown, Plus, Trash2 } from '@lucide/svelte';
	import { get } from '#lib/api.js';
	import Button from '#lib/components/ui/button/button.svelte';
	import { Input } from '#lib/components/ui/input/index.js';
	import { customTableFieldTypes } from '#lib/registry/custom-table-fields/custom-table-field-types-registry.ts';
	import { customTables } from '#lib/registry/custom-tables/custom-tables-registry.ts';
	import { resolveCalculationValues } from '../../calculation/calculation-resolution';
	import type { CustomTableField } from '../../../custom-table-field-type';
	import type { RelationRecordId } from '../../relation/types';
	import type {
		RelationMultipleFieldConfig,
		RelationMultipleFieldValue,
		RelationMultipleLineValue
	} from '../types';
	import { RELATION_MULTIPLE_LINE_CONTEXT } from './line-management-context';

	type RelatedRecord = {
		id: RelationRecordId;
		table_uuid: string;
		values: Record<string, unknown>;
	};

	let {
		value,
		config,
		onChange,
		required = false
	}: {
		value: RelationMultipleFieldValue | null;
		config: RelationMultipleFieldConfig;
		onChange: (value: RelationMultipleFieldValue) => void;
		required?: boolean;
	} = $props();

	const nestingDepth = getContext<number>(RELATION_MULTIPLE_LINE_CONTEXT) ?? 0;
	const isNested = nestingDepth > 0;
	setContext(RELATION_MULTIPLE_LINE_CONTEXT, nestingDepth + 1);

	const tables = customTables.selectAll();
	const relatedTable = $derived($tables.find((table) => table.uuid === config.table_uuid));
	const lineManagement = $derived(config.line_management);
	let lines = $state<RelationMultipleLineValue[]>([]);
	const headerField = $derived(
		relatedTable?.custom_fields.find((field) => field.uuid === lineManagement?.header_field_uuid)
	);
	const footerField = $derived(
		relatedTable?.custom_fields.find((field) => field.uuid === lineManagement?.footer_field_uuid)
	);
	const loadSignature = $derived.by(() =>
		JSON.stringify({ tableUuid: config.table_uuid, value: value ?? [] })
	);

	let expandedLines = $state<Record<string, boolean>>({});
	let loading = $state(false);
	let error = $state('');
	let retrySequence = $state(0);
	let lastLoadSignature = '';
	let requestSequence = 0;

	function isObject(value: unknown): value is Record<string, unknown> {
		return typeof value === 'object' && value !== null && !Array.isArray(value);
	}

	function isRecordId(value: unknown): value is RelationRecordId {
		return typeof value === 'string' || typeof value === 'number';
	}

	function normalizeLine(value: Record<string, unknown>): RelationMultipleLineValue {
		if (isObject(value.values)) {
			return {
				...value.values,
				...(isRecordId(value.id) ? { id: value.id } : {})
			};
		}

		const { id, ...fieldValues } = value;
		return {
			...fieldValues,
			...(isRecordId(id) ? { id } : {})
		};
	}

	function isRelatedRecord(value: unknown): value is RelatedRecord {
		return (
			isObject(value) &&
			isRecordId(value.id) &&
			value.table_uuid === config.table_uuid &&
			isObject(value.values)
		);
	}

	function errorMessage(requestError: unknown) {
		if (requestError instanceof Error && requestError.message) return requestError.message;
		if (
			isObject(requestError) &&
			isObject(requestError.response) &&
			isObject(requestError.response.data) &&
			typeof requestError.response.data.error === 'string'
		) {
			return requestError.response.data.error;
		}
		return 'Impossible de charger les lignes liées.';
	}

	async function loadLine(tableUuid: string, recordId: RelationRecordId) {
		const response: unknown = await get(
			`/custom-tables/${encodeURIComponent(tableUuid)}/records/${encodeURIComponent(String(recordId))}`
		);
		if (!isRelatedRecord(response)) throw new Error(`La ligne ${recordId} reçue est invalide.`);
		return { ...response.values, id: response.id };
	}

	function hasCachedLines(entries: RelationMultipleFieldValue) {
		return (
			entries.length === lines.length &&
			entries.every(
				(entry, index) =>
					isRecordId(entry) &&
					isRecordId(lines[index]?.id) &&
					String(entry) === String(lines[index].id)
			)
		);
	}

	$effect(() => {
		const signature = `${loadSignature}:${retrySequence}`;
		if (signature === lastLoadSignature) return;
		lastLoadSignature = signature;

		const currentValue = untrack(() => value);
		const tableUuid = untrack(() => config.table_uuid);
		const requestId = ++requestSequence;

		if (!currentValue || currentValue.length === 0) {
			lines = [];
			error = '';
			loading = false;
			return;
		}

		if (currentValue.every(isRecordId) && hasCachedLines(currentValue)) {
			loading = false;
			error = '';
			return;
		}

		if (!tableUuid) {
			lines = [];
			error = 'La table liée est introuvable.';
			loading = false;
			return;
		}

		error = '';
		loading = currentValue.some(isRecordId);
		if (loading) lines = [];

		Promise.all(
			currentValue.map((entry) =>
				isRecordId(entry) ? loadLine(tableUuid, entry) : Promise.resolve(normalizeLine(entry))
			)
		)
			.then((loadedLines) => {
				if (requestId === requestSequence) lines = loadedLines;
			})
			.catch((requestError: unknown) => {
				if (requestId !== requestSequence) return;
				lines = [];
				error = errorMessage(requestError);
			})
			.finally(() => {
				if (requestId === requestSequence) loading = false;
			});
	});

	function commitLines(nextLines: RelationMultipleLineValue[]) {
		lines = nextLines;
		onChange(nextLines.map((line) => ({ ...line })));
	}

	function updateLine(index: number, field: CustomTableField, nextValue: unknown) {
		commitLines(
			lines.map((line, lineIndex) =>
				lineIndex === index ? { ...line, [field.normalized_name]: nextValue } : line
			)
		);
	}

	function addLine() {
		commitLines([...lines, {}]);
	}

	function removeLine(index: number) {
		if (required && lines.length <= 1) return;
		commitLines(lines.filter((_, lineIndex) => lineIndex !== index));
	}

	function lineKey(line: RelationMultipleLineValue, index: number) {
		return line.id == null ? `new-${index}` : String(line.id);
	}

	function isExpanded(line: RelationMultipleLineValue, index: number) {
		return expandedLines[lineKey(line, index)] ?? true;
	}

	function toggleExpanded(line: RelationMultipleLineValue, index: number) {
		const key = lineKey(line, index);
		expandedLines = { ...expandedLines, [key]: !isExpanded(line, index) };
	}

	function fieldValue(line: RelationMultipleLineValue, field: CustomTableField) {
		return field.field_type === 'calculation' && relatedTable
			? resolveCalculationValues(relatedTable.custom_fields, line).values[field.normalized_name]
			: line[field.normalized_name];
	}

	function columnHasNestedLineInput(column: { fields: { field_uuid: string }[] }) {
		return column.fields.some(({ field_uuid }) => {
			const field = relatedTable?.custom_fields.find((candidate) => candidate.uuid === field_uuid);
			const nestedConfig = field?.props?.line_management;
			return (
				field?.field_type === 'relation_multiple' &&
				isObject(nestedConfig) &&
				nestedConfig.enabled === true
			);
		});
	}

	const hasNestedLineInput = $derived(
		lineManagement?.columns.some(columnHasNestedLineInput) ?? false
	);
</script>

{#if relatedTable && lineManagement}
	<div class={isNested ? 'min-w-0 space-y-0' : 'min-w-0 space-y-1.5'}>
		{#if loading}
			<p
				class={isNested
					? 'border-y border-border py-2 text-xs text-muted-foreground'
					: 'px-1 py-2 text-xs text-muted-foreground'}
				role="status"
			>
				Chargement des lignes…
			</p>
		{:else if error}
			<div
				class={isNested
					? 'flex items-center justify-between gap-2 border-y border-border py-2'
					: 'flex items-center justify-between gap-2 px-1 py-2'}
			>
				<p class="text-xs text-destructive" role="alert">{error}</p>
				<Button type="button" variant="outline" size="xs" onclick={() => retrySequence++}>
					Réessayer
				</Button>
			</div>
		{:else}
			{#each lines as line, lineIndex (lineKey(line, lineIndex))}
				{@const expanded = isExpanded(line, lineIndex)}
				{@const rowHeaderField = headerField}
				{@const headerFieldType = rowHeaderField
					? customTableFieldTypes.get(rowHeaderField.field_type)
					: null}
				<div
					class={isNested
						? 'min-w-0 border-y border-border bg-background'
						: 'min-w-0 overflow-hidden rounded-md border border-border bg-background'}
				>
					<div
						class={isNested
							? 'flex min-w-0 items-center gap-1 border-b border-border bg-muted/40 py-1'
							: 'flex min-w-0 items-center gap-1 border-b border-border bg-muted/40 px-1.5 py-1'}
						style={isNested ? `padding-left: ${6 + nestingDepth * 8}px` : undefined}
					>
						<Button
							type="button"
							variant="ghost"
							size="icon-xs"
							aria-label={`${expanded ? 'Réduire' : 'Déplier'} la ligne ${lineIndex + 1}`}
							aria-expanded={expanded}
							onclick={() => toggleExpanded(line, lineIndex)}
						>
							<ChevronDown class={expanded ? 'size-3.5 rotate-180' : 'size-3.5'} />
						</Button>
						{#if lineManagement.show_row_numbers}
							<span class="shrink-0 rounded bg-muted px-1.5 py-0.5 text-xs font-medium">
								{lineIndex + 1}
							</span>
						{/if}
						{#if rowHeaderField}
							<div class="min-w-0 flex-1">
								{#if headerFieldType?.LineInputComponent}
									<svelte:component
										this={headerFieldType.LineInputComponent}
										value={line[rowHeaderField.normalized_name] ?? null}
										config={rowHeaderField.props ?? {}}
										required={rowHeaderField.is_required}
										onChange={(nextValue) => updateLine(lineIndex, rowHeaderField, nextValue)}
									/>
								{:else if headerFieldType?.InputComponent}
									<svelte:component
										this={headerFieldType.InputComponent}
										value={line[rowHeaderField.normalized_name] ?? null}
										config={rowHeaderField.props ?? {}}
										onChange={(nextValue) => updateLine(lineIndex, rowHeaderField, nextValue)}
									/>
								{:else if headerFieldType?.DisplayComponent}
									<svelte:component
										this={headerFieldType.DisplayComponent}
										value={line[rowHeaderField.normalized_name]}
										config={rowHeaderField.props ?? {}}
									/>
								{:else}
									<Input
										value={String(line[rowHeaderField.normalized_name] ?? '')}
										aria-label={rowHeaderField.name}
										oninput={(event) =>
											updateLine(lineIndex, rowHeaderField, event.currentTarget.value)}
									/>
								{/if}
							</div>
						{:else}
							<span class="min-w-0 flex-1 truncate text-sm">
								{relatedTable.singular_name}
								{lineIndex + 1}
							</span>
						{/if}
						<Button
							type="button"
							variant="ghost"
							size="icon-xs"
							aria-label={`Supprimer la ligne ${lineIndex + 1}`}
							disabled={required && lines.length <= 1}
							onclick={() => removeLine(lineIndex)}
						>
							<Trash2 class="size-3.5" />
						</Button>
					</div>

					{#if expanded}
						{#if lineManagement.columns.length > 0}
							{@const calculations = resolveCalculationValues(relatedTable.custom_fields, line)}
							<div
								class={isNested || hasNestedLineInput
									? 'grid min-w-max gap-0 p-0'
									: 'grid min-w-max gap-1.5 p-1.5'}
								style={`grid-template-columns: repeat(${lineManagement.columns.length}, minmax(128px, 1fr));${isNested ? ` padding-left: ${6 + nestingDepth * 8}px;` : ''}`}
							>
								{#each lineManagement.columns as column, columnIndex (`${lineKey(line, lineIndex)}-${columnIndex}`)}
									<div
										class={isNested || columnHasNestedLineInput(column)
											? 'min-w-0'
											: 'min-w-0 border-e border-border/70 px-1 last:border-e-0'}
									>
										{#if !lineManagement.hide_column_labels}
											<div
												class="mb-1 truncate border-b border-border pb-1 text-xs font-medium text-muted-foreground"
											>
												{column.label}
											</div>
										{/if}
										<div
											class={columnHasNestedLineInput(column)
												? 'flex min-w-0 flex-col gap-0'
												: 'flex min-w-0 flex-col gap-1'}
										>
											{#each column.fields as configuredField, fieldIndex (`${columnIndex}-${configuredField.field_uuid}-${fieldIndex}`)}
												{@const field = relatedTable.custom_fields.find(
													(candidate) => candidate.uuid === configuredField.field_uuid
												)}
												{#if field}
													{@const fieldType = customTableFieldTypes.get(field.field_type)}
													<div
														class="min-w-0"
														style={configuredField.hidden ? 'display: none;' : undefined}
													>
														{#if !lineManagement.hide_field_labels}
															<span class="mb-0.5 block truncate text-[11px] text-muted-foreground">
																{field.name}
															</span>
														{/if}
														{#if field.field_type === 'calculation' && calculations.errors[field.normalized_name]}
															<span
																class="text-xs text-destructive"
																role="alert"
																title={calculations.errors[field.normalized_name]}
															>
																Erreur
															</span>
														{:else if fieldType?.LineInputComponent}
															<svelte:component
																this={fieldType.LineInputComponent}
																value={fieldValue(line, field) ?? null}
																config={field.props ?? {}}
																required={field.is_required}
																onChange={(nextValue) => updateLine(lineIndex, field, nextValue)}
															/>
														{:else if fieldType?.InputComponent}
															<svelte:component
																this={fieldType.InputComponent}
																value={fieldValue(line, field) ?? null}
																config={field.props ?? {}}
																onChange={(nextValue) => updateLine(lineIndex, field, nextValue)}
															/>
														{:else if fieldType?.DisplayComponent}
															<svelte:component
																this={fieldType.DisplayComponent}
																value={fieldValue(line, field)}
																config={field.props ?? {}}
															/>
														{/if}
													</div>
												{/if}
											{/each}
										</div>
									</div>
								{/each}
							</div>
						{:else}
							<!-- <p
								class={isNested
									? 'border-y border-border py-2 text-xs text-muted-foreground'
									: 'px-2 py-2 text-xs text-muted-foreground'}
							>
								Configurez les colonnes pour afficher les champs de chaque ligne.
							</p> -->
						{/if}
						{#if footerField}
							{@const footerFieldType = customTableFieldTypes.get(footerField.field_type)}
							<div
								class={isNested || footerFieldType?.LineInputComponent
									? 'border-t border-border bg-muted/20 p-0'
									: 'border-t border-border bg-muted/20 p-1.5'}
							>
								{#if footerFieldType?.LineInputComponent}
									<svelte:component
										this={footerFieldType.LineInputComponent}
										value={fieldValue(line, footerField) ?? null}
										config={footerField.props ?? {}}
										required={footerField.is_required}
										onChange={(nextValue) => updateLine(lineIndex, footerField, nextValue)}
									/>
								{:else if footerFieldType?.InputComponent}
									<svelte:component
										this={footerFieldType.InputComponent}
										value={fieldValue(line, footerField) ?? null}
										config={footerField.props ?? {}}
										onChange={(nextValue) => updateLine(lineIndex, footerField, nextValue)}
									/>
								{:else if footerFieldType?.DisplayComponent}
									<svelte:component
										this={footerFieldType.DisplayComponent}
										value={fieldValue(line, footerField)}
										config={footerField.props ?? {}}
									/>
								{:else}
									<Input
										value={String(fieldValue(line, footerField) ?? '')}
										aria-label={footerField.name}
										oninput={(event) =>
											updateLine(lineIndex, footerField, event.currentTarget.value)}
									/>
								{/if}
							</div>
						{/if}
					{/if}
				</div>
			{:else}
				<p
					class={isNested
						? 'border-y border-border py-2 text-xs text-muted-foreground'
						: 'px-1 py-2 text-xs text-muted-foreground'}
				>
					Aucune ligne.
				</p>
			{/each}

			<Button
				type="button"
				variant={isNested ? 'ghost' : 'outline'}
				size="xs"
				class={isNested ? 'w-full rounded-none border-0 border-y border-border' : 'w-full'}
				onclick={addLine}
			>
				<Plus class="size-3.5" />
				Ajouter une ligne
			</Button>
		{/if}
	</div>
{:else}
	<p
		class={isNested
			? 'border-y border-border py-2 text-xs text-destructive'
			: 'px-1 py-2 text-xs text-destructive'}
		role="alert"
	>
		La table liée est introuvable.
	</p>
{/if}
