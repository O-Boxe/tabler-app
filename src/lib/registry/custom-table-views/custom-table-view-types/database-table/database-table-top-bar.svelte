<script>
	import Button from '#lib/components/ui/button/button.svelte';
	import * as AlertDialog from '#lib/components/ui/alert-dialog/index.js';
	import * as DropdownMenu from '#lib/components/ui/dropdown-menu/index.js';
	import { Check, Edit, Eraser, Filter, Plus, Settings2, Trash, X } from '@lucide/svelte';
	import CreateFieldDialog from '../../../../../lib/registry/custom-table-fields/components/create-field-dialog.svelte';
	import ChooseFieldTypeDialog from '../../../../../lib/registry/custom-table-fields/components/choose-field-type-dialog.svelte';
	import { page } from '$app/state';
	import DeleteFieldDialog from '../../../../../lib/registry/custom-table-fields/components/delete-field-dialog.svelte';
	import { del, post } from '#lib/api.js';
	import { registerCustomTables } from '#lib/registry/custom-tables/custom-tables-registry.ts';
	import { customTableFieldTypes } from '#lib/registry/custom-table-fields/custom-table-field-types-registry.ts';
	import FieldInput from '#lib/registry/custom-table-fields/components/field-input.svelte';
	import { resolveFieldDefaultValue } from '#lib/registry/custom-table-fields/field-default-value.ts';
	import { constants } from '#lib/registry/constants/constant-registry.ts';
	import { resolveCalculationValues } from '#lib/registry/custom-table-fields/field-types/calculation/calculation-resolution';
	import { getLineManagementMinimumWidth } from '#lib/registry/custom-table-fields/field-types/relation-multiple/line-management-width';
	import { createFilterRule } from '#lib/registry/custom-tables/components/advanced-filter-types.ts';
	import { toast } from 'svelte-sonner';

	let {
		ctx,
		addMode = $bindable(false),
		edited = $bindable({}),
		columnWidths = $bindable({}),
		simpleFilters = $bindable([]),
		advancedFilterEnabled = false
	} = $props();

	let chooseFieldIsOpen = $state(false);
	let createFieldIsOpen = $state(false);
	let deleteFieldIsOpen = $state(false);

	let loading = $state(false);
	let clearingColumn = $state(false);

	let targetColumn = $state(null);
	let resizingColumn = $state(null);

	let fieldType = $state(null);
	let clearColumnDialogIsOpen = $state(false);

	function selectFieldType(choosedfieldType) {
		fieldType = choosedfieldType;
		chooseFieldIsOpen = false;
		createFieldIsOpen = true;
	}

	async function handleDelete() {
		await del('/custom-fields/' + targetColumn.uuid);
		await registerCustomTables();
		deleteFieldIsOpen = false;
	}

	async function clearColumnValues() {
		if (!targetColumn || clearingColumn) return;

		const column = targetColumn;
		clearingColumn = true;
		try {
			await del(
				`/custom-tables/${encodeURIComponent(ctx.table.uuid)}/fields/${encodeURIComponent(column.uuid)}/values`
			);
			edited = Object.fromEntries(
				Object.entries(edited)
					.map(([rowId, rowValues]) => {
						const nextValues = { ...rowValues };
						delete nextValues[column.normalized_name];
						return [rowId, nextValues];
					})
					.filter(([, rowValues]) => Object.keys(rowValues).length > 0)
			);
			await ctx.reload();
			clearColumnDialogIsOpen = false;
			toast.success(`La colonne « ${column.name} » a été vidée.`);
		} catch (error) {
			toast.error(error?.response?.data?.error ?? 'Impossible de vider cette colonne.');
		} finally {
			clearingColumn = false;
		}
	}

	let form = $state({});
	const allConstants = constants.selectAll();
	const calculationResolution = $derived(resolveCalculationValues(ctx.table.custom_fields, form));

	$effect(() => {
		if (addMode) {
			form = Object.fromEntries(
				ctx.table.custom_fields.flatMap((field) => {
					const value = resolveFieldDefaultValue(field, $allConstants ?? []);
					return value === null || value === undefined
						? []
						: [[field.normalized_name, value]];
				})
			);
		}
	});

	function handleChange(field, value) {
		form = {
			...form,
			[field.normalized_name]: value
		};
	}

	function addSimpleFilter(column) {
		if (advancedFilterEnabled) return;

		simpleFilters = [...simpleFilters, createFilterRule(column)];
		ctx.offset = 0;
		ctx.reload();
	}

	function startColumnResize(event, column) {
		event.preventDefault();
		event.currentTarget.setPointerCapture(event.pointerId);
		resizingColumn = {
			uuid: column.uuid,
			pointerId: event.pointerId,
			startX: event.clientX,
			startWidth: columnWidths[column.uuid] ?? column.width ?? 100
		};
	}

	function resizeColumn(event, column) {
		if (resizingColumn?.uuid !== column.uuid || resizingColumn.pointerId !== event.pointerId)
			return;

		columnWidths = {
			...columnWidths,
			[column.uuid]: Math.max(80, resizingColumn.startWidth + event.clientX - resizingColumn.startX)
		};
	}

	function stopColumnResize(event, column) {
		if (resizingColumn?.uuid === column.uuid && resizingColumn.pointerId === event.pointerId) {
			resizingColumn = null;
		}
	}

	function resizeColumnWithKeyboard(event, column) {
		if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;

		event.preventDefault();
		const width = columnWidths[column.uuid] ?? column.width ?? 100;
		columnWidths = {
			...columnWidths,
			[column.uuid]: Math.max(80, width + (event.key === 'ArrowRight' ? 10 : -10))
		};
	}

	async function handleAdd() {
		// const hasMissingRequiredField = ctx.table.custom_fields.some((field) => {
		// 	if (!field.is_required) return false;

		// 	const value = form[field.normalized_name];
		// 	return value == null || value === '' || (Array.isArray(value) && value.length === 0);
		// });

		// if (hasMissingRequiredField) {
		// 	toast.error('Veuillez renseigner tous les champs obligatoires.');
		// 	return;
		// }

		const firstError = Object.entries(calculationResolution.errors)[0];
		if (firstError) {
			const [fieldName, message] = firstError;
			const field = ctx.table.custom_fields.find(
				(candidate) => candidate.normalized_name === fieldName
			);
			toast.error(`Calcul « ${field?.name ?? fieldName} » : ${message}`);
			return;
		}

		loading = true;
		try {
			await post(`/custom-tables/${ctx.table.uuid}/records`, calculationResolution.values);
		} catch (error) {
			toast.error(error?.response?.data?.error ?? 'Impossible de créer cette entrée.');
			return;
		} finally {
			loading = false;
		}

		addMode = false;
		toast.success('Entrée créée avec succès !', { position: 'top-center' });
		try {
			await ctx.reload();
		} catch {
			toast.error('Entrée créée, mais la table n’a pas pu être actualisée.');
		}
	}
</script>

<DeleteFieldDialog confirm={handleDelete} bind:open={deleteFieldIsOpen}></DeleteFieldDialog>
<AlertDialog.Root bind:open={clearColumnDialogIsOpen}>
	<AlertDialog.Content size="sm">
		<AlertDialog.Header>
			<AlertDialog.Media class="bg-destructive/10 text-destructive dark:bg-destructive/20">
				<Eraser />
			</AlertDialog.Media>
			<AlertDialog.Title>Vider la colonne ?</AlertDialog.Title>
			<AlertDialog.Description>
				Toutes les valeurs de « {targetColumn?.name} » seront supprimées des enregistrements. Les enregistrements
				eux-mêmes seront conservés.
			</AlertDialog.Description>
		</AlertDialog.Header>
		<AlertDialog.Footer>
			<AlertDialog.Cancel variant="outline" disabled={clearingColumn}>Annuler</AlertDialog.Cancel>
			<Button variant="destructive" onclick={clearColumnValues} disabled={clearingColumn}>
				{clearingColumn ? 'Vidage...' : 'Vider la colonne'}
			</Button>
		</AlertDialog.Footer>
	</AlertDialog.Content>
</AlertDialog.Root>
<ChooseFieldTypeDialog bind:open={chooseFieldIsOpen} onSelectFieldType={selectFieldType}
></ChooseFieldTypeDialog>
<CreateFieldDialog
	tableUuid={page.params.table_uuid}
	bind:open={createFieldIsOpen}
	field={targetColumn}
	fields={ctx.table.custom_fields}
	{fieldType}
></CreateFieldDialog>
<div class="sticky top-0 z-10 flex min-w-max items-center border-b border-border bg-muted">
	{#each ctx.columns as column (column.uuid)}
		{@render columnHead(column)}
	{/each}
	<div
		class="group flex h-full cursor-pointer items-center justify-center border-r border-border px-2"
		onclick={() => {
			targetColumn = null;
			fieldType = null;
			chooseFieldIsOpen = true;
		}}
	>
		<Plus class="size-4 text-muted-foreground group-hover:text-foreground"></Plus>
	</div>
</div>
{#if addMode}
	<div class="flex min-w-max items-center border-y border-border">
		{#each ctx.table.custom_fields as field (field.uuid)}
			{@const fieldType = customTableFieldTypes.get(field.field_type)}
			{@const width = columnWidths[field.uuid] ?? field.width ?? 100}
			{@const value =
				field.field_type === 'calculation'
					? calculationResolution.values[field.normalized_name]
					: form[field.normalized_name]}
			<div
				style="--width:{width}px; "
				class="min-h-full w-(--width) shrink-0 border-e border-border"
			>
				{#if fieldType && fieldType.InputComponent}
					<FieldInput
						{field}
						{value}
						tableUuid={ctx.table.uuid}
						onChange={(newValue) => handleChange(field, newValue)}
					/>
				{:else if fieldType?.DisplayComponent}
					{#if field.field_type === 'calculation' && calculationResolution.errors[field.normalized_name]}
						<span
							class="px-1.5 py-1 text-xs text-destructive"
							title={calculationResolution.errors[field.normalized_name]}
							role="alert"
						>
							Erreur
						</span>
					{:else}
						<svelte:component this={fieldType.DisplayComponent} {value} config={field.props ?? {}}
						></svelte:component>
					{/if}
				{/if}
			</div>
		{/each}
		<div class="sticky right-0 ms-1 flex items-center gap-x-1">
			<Button
				disabled={loading}
				onclick={() => {
					addMode = false;
				}}
				variant="outline"
				size="icon-xs"
				aria-label="Annuler"
			>
				<X></X>
			</Button>
			<Button disabled={loading} onclick={handleAdd} size="icon-xs" aria-label="Ajouter">
				<Check></Check>
			</Button>
		</div>
	</div>
{/if}
{#snippet columnHead(column)}
	{@const width = columnWidths[column.uuid] ?? column.width ?? 100}
	<div
		style="--width:{width}px;"
		class="group/parent relative flex min-h-full w-(--width) shrink-0 items-center gap-x-1 border-r border-border px-2 py-1"
	>
		<h5
			class="m-0.5 w-full overflow-hidden text-xs text-ellipsis whitespace-nowrap text-muted-foreground"
		>
			{column.name}
		</h5>
		<div
			class="transition-translate absolute top-0 right-0 flex h-full -translate-y-1 items-center justify-end gap-x-1 p-1 opacity-0 duration-75 ease-out group-hover/parent:translate-0 group-hover/parent:opacity-100"
		>
			{#if (customTableFieldTypes.get(column.field_type)?.filterOperators.length ?? 0) > 0}
				<Button
					onclick={() => addSimpleFilter(column)}
					variant="outline"
					size="icon-xs"
					disabled={advancedFilterEnabled}
					aria-label={`Ajouter un filtre sur ${column.name}`}
				>
					<Filter></Filter>
				</Button>
			{/if}
			{#if column.field_type != 'id'}
				<DropdownMenu.Root>
					<DropdownMenu.Trigger>
						{#snippet child({ props })}
							<Button
								{...props}
								variant="outline"
								size="icon-xs"
								aria-label={`Paramètres de la colonne ${column.name}`}
							>
								<Settings2></Settings2>
							</Button>
						{/snippet}
					</DropdownMenu.Trigger>
					<DropdownMenu.Content align="end" class="w-42">
						{#if !column.is_required}
							<DropdownMenu.Item
								onclick={() => {
									// columnActionsOpen[column.uuid] = false;
									targetColumn = column;
									clearColumnDialogIsOpen = true;
								}}
								variant="ghost"
								size="xs"
								aria-label={`Vider toutes les valeurs de ${column.name}`}
							>
								<Eraser></Eraser>
								Vider la colonne
							</DropdownMenu.Item>
						{/if}
						<DropdownMenu.Item
							onclick={() => {
								// columnActionsOpen[column.uuid] = false;
								fieldType = customTableFieldTypes.get(column.field_type);
								console.log(fieldType);
								targetColumn = column;
								createFieldIsOpen = true;
							}}
							variant="ghost"
							size="xs"
							aria-label={`Éditer la colonne ${column.name}`}
						>
							<Edit></Edit>
							Éditer
						</DropdownMenu.Item>
						<DropdownMenu.Item
							onclick={() => {
								// columnActionsOpen[column.uuid] = false;
								targetColumn = column;
								deleteFieldIsOpen = true;
							}}
							variant="destructive"
							size="xs"
							aria-label={`Supprimer la colonne ${column.name}`}
						>
							<Trash></Trash>
							Supprimer
						</DropdownMenu.Item>
					</DropdownMenu.Content>
				</DropdownMenu.Root>
			{/if}
		</div>
		<button
			type="button"
			aria-label={`Redimensionner la colonne ${column.name}`}
			class="absolute top-0 right-0 z-10 h-full w-1 cursor-col-resize touch-none border-0 bg-transparent p-0 hover:bg-primary/40 focus-visible:bg-primary/40 focus-visible:outline-none"
			onpointerdown={(event) => startColumnResize(event, column)}
			onpointermove={(event) => resizeColumn(event, column)}
			onpointerup={(event) => stopColumnResize(event, column)}
			onpointercancel={(event) => stopColumnResize(event, column)}
			onkeydown={(event) => resizeColumnWithKeyboard(event, column)}
		></button>
	</div>
{/snippet}
