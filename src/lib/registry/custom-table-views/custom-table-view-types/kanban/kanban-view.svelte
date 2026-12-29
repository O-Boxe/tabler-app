<script>
	import { onMount } from 'svelte';
	import { get } from '#lib/api.js';
	import Button from '#lib/components/ui/button/button.svelte';
	import * as Select from '#lib/components/ui/select/index.js';
	import { customTableFieldTypes } from '#lib/registry/custom-table-fields/custom-table-field-types-registry.ts';
	import { optionValue, optionLabel } from '#lib/registry/custom-table-fields/field-types/select/types.ts';
	import ViewRowCountControl from '../../components/view-row-count-control.svelte';
	import { customTableViews } from '../../custom-table-views-registry';

	let { table, props = {}, viewUuid } = $props();
	let rows = $state([]);
	let loading = $state(false);
	let selectedFieldUuid = $state(props.select_field ?? null);
	let draftFieldUuid = $state(null);
	let savingField = $state(false);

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

	function confirmField() {
		if (!draftFieldUuid) return;
		selectedFieldUuid = draftFieldUuid;
		// The renderer receives the configured props; keep this choice in the view instance.
		props = { ...props, select_field: draftFieldUuid };
		if (viewUuid && !viewUuid.startsWith('default:')) {
			customTableViews.update(viewUuid, { props });
		}
	}

	function getColumnValue(row, option) {
		const value = row.values?.[selectedField.normalized_name];
		return value === optionValue(option) || String(value ?? '') === String(optionValue(option));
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
			<Button disabled={!draftFieldUuid || savingField} onclick={confirmField}>Confirmer</Button>
		</div>
		{#if suggestedField}
			<p class="text-xs text-muted-foreground">Suggestion : {suggestedField.name}</p>
		{/if}
	</div>
{:else}
	<div class="flex min-h-0 flex-1 flex-col">
		<div class="flex min-w-0 flex-1 gap-3 overflow-x-auto p-3">
			{#each (selectedField.props?.options ?? []) as option, index}
				{@const optionKey = optionValue(option)}
				{@const DisplayComponent = selectType?.DisplayComponent}
				<section class="flex w-72 shrink-0 flex-col overflow-hidden rounded-lg border bg-muted/30">
					<header class="flex items-center justify-between border-b bg-background px-3 py-2">
						<h3 class="truncate text-sm font-medium">{optionLabel(option)}</h3>
						<span class="text-xs text-muted-foreground">{rows.filter((row) => getColumnValue(row, option)).length}</span>
					</header>
					<div class="flex flex-1 flex-col gap-2 overflow-y-auto p-2">
						{#each rows.filter((row) => getColumnValue(row, option)) as row (String(row.id))}
							<article class="rounded-md border bg-background p-3 shadow-sm">
								<div class="mb-2 text-xs text-muted-foreground">#{row.id}</div>
								{#each table.custom_fields.filter((field) => field.field_type !== 'id' && field.uuid !== selectedField.uuid) as field (field.uuid)}
									{@const fieldType = customTableFieldTypes.get(field.field_type)}
									{#if fieldType?.DisplayComponent}
										<div class="mb-1 min-w-0">
										<div class="text-[10px] text-muted-foreground">{field.name}</div>
										<svelte:component this={fieldType.DisplayComponent} value={row.values?.[field.normalized_name]} config={field.props ?? {}} />
									</div>
								{/if}
								{/each}
							</article>
						{/each}
					</div>
				</section>
			{/each}
		</div>
		<div class="sticky bottom-0 flex items-center justify-between border-t bg-background p-2">
			<span class="text-sm text-muted-foreground">{rows.length} enregistrements affichés</span>
			<ViewRowCountControl {ctx} />
		</div>
	</div>
{/if}
