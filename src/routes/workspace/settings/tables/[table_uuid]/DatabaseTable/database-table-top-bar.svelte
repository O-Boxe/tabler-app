<script>
	import Button from '#lib/components/ui/button/button.svelte';
	import * as AlertDialog from '#lib/components/ui/alert-dialog/index.js';
	import * as Tooltip from '#lib/components/ui/tooltip/index.js';
	import { Check, Edit, Eraser, Plus, Trash, X } from '@lucide/svelte';
	import CreateFieldDialog from '../../../../../../lib/registry/custom-table-fields/components/create-field-dialog.svelte';
	import ChooseFieldTypeDialog from '../../../../../../lib/registry/custom-table-fields/components/choose-field-type-dialog.svelte';
	import { page } from '$app/state';
	import DeleteFieldDialog from '../../../../../../lib/registry/custom-table-fields/components/delete-field-dialog.svelte';
	import { del, post } from '#lib/api.js';
	import { registerCustomTables } from '#lib/registry/custom-tables/custom-tables-registry.ts';
	import { customTableFieldTypes } from '#lib/registry/custom-table-fields/custom-table-field-types-registry.ts';
	import { toast } from 'svelte-sonner';

	let { ctx, addMode = $bindable(false), edited = $bindable({}) } = $props();

	let chooseFieldIsOpen = $state(false);
	let createFieldIsOpen = $state(false);
	let deleteFieldIsOpen = $state(false);

	let loading = $state(false);
	let clearingColumn = $state(false);

	let targetColumn = $state(null);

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

	$effect(() => {
		if (addMode) {
			form = {};
		}
	});

	function handleChange(field, value) {
		form = {
			...form,
			[field.normalized_name]: value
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

		loading = true;

		toast.promise(post(`/custom-tables/${ctx.table.uuid}/records`, form), {
			loading: 'Création...',
			position: 'top-center',
			success: () => {
				addMode = false;
				ctx.reload();
				return `Entrée crée avec succès !`;
			},
			error: (error) => error?.response?.data?.error ?? 'Une erreur est survenue.'
		});

		loading = false;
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
	{fieldType}
></CreateFieldDialog>
<div class="sticky top-0 z-10 flex min-w-max items-center border-b border-border bg-muted">
	{#each ctx.columns as column}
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
		{#each ctx.table.custom_fields as field}
			{@const fieldType = customTableFieldTypes.get(field.field_type)}
			<div
				style="--width:{field.width ?? 100}px; "
				class="min-h-full w-(--width) shrink-0 border-e border-border"
			>
				{#if fieldType && fieldType.InputComponent}
					<svelte:component
						this={fieldType.InputComponent}
						value={form[field.normalized_name]}
						onChange={(newValue) => {
							handleChange(field, newValue);
						}}
						config={field.props}
						required={field.is_required}
					></svelte:component>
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
	<div
		style="--width:{column.width ?? 100}px;"
		class="group/parent relative flex min-h-full w-(--width) shrink-0 items-center gap-x-1 border-r border-border px-2 py-1"
	>
		<h5
			class="m-0.5 w-full overflow-hidden text-xs text-ellipsis whitespace-nowrap text-muted-foreground"
		>
			{column.name}
		</h5>
		{#if column.field_type != 'id'}
			<Tooltip.Provider>
				<div
					class="transition-translate absolute top-0 right-0 flex h-full -translate-y-1 items-center justify-end gap-x-1 p-1 opacity-0 duration-75 ease-out group-hover/parent:translate-0 group-hover/parent:opacity-100"
				>
					{#if !column.is_required}
						<Tooltip.Root>
							<Tooltip.Trigger>
								{#snippet child({ props })}
									<Button
										{...props}
										onclick={() => {
											targetColumn = column;
											clearColumnDialogIsOpen = true;
										}}
										variant="outline"
										size="icon-xs"
										aria-label={`Vider toutes les valeurs de ${column.name}`}
									>
										<Eraser></Eraser>
									</Button>
								{/snippet}
							</Tooltip.Trigger>
							<Tooltip.Content>Vider la colonne</Tooltip.Content>
						</Tooltip.Root>
					{/if}
					<Tooltip.Root>
						<Tooltip.Trigger>
							{#snippet child({ props })}
								<Button
									{...props}
									onclick={() => {
										fieldType = customTableFieldTypes.get(column.field_type);
										console.log(fieldType);
										targetColumn = column;
										createFieldIsOpen = true;
									}}
									variant="outline"
									size="icon-xs"
									aria-label="Éditer la colonne"
								>
									<Edit></Edit>
								</Button>
							{/snippet}
						</Tooltip.Trigger>
						<Tooltip.Content>Éditer la colonne</Tooltip.Content>
					</Tooltip.Root>
					<Tooltip.Root>
						<Tooltip.Trigger>
							{#snippet child({ props })}
								<Button
									{...props}
									onclick={() => {
										targetColumn = column;
										deleteFieldIsOpen = true;
									}}
									variant="destructive"
									size="icon-xs"
									aria-label="Supprimer la colonne"
								>
									<Trash></Trash>
								</Button>
							{/snippet}
						</Tooltip.Trigger>
						<Tooltip.Content>Supprimer la colonne</Tooltip.Content>
					</Tooltip.Root>
				</div>
			</Tooltip.Provider>
		{/if}
	</div>
{/snippet}
