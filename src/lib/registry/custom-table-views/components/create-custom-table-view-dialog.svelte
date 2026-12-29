<script lang="ts">
	import { post } from '#lib/api.js';
	import Button from '#lib/components/ui/button/button.svelte';
	import Input from '#lib/components/ui/input/input.svelte';
	import Label from '#lib/components/ui/label/label.svelte';
	import * as Dialog from '#lib/components/ui/dialog/index.js';
	import * as Select from '#lib/components/ui/select/index.js';
	import { customTables } from '#lib/registry/custom-tables/custom-tables-registry';
	import type { CustomTableViewTypeDefinition } from '../custom-table-view-type';

	interface Props {
		open: boolean;
		tableUuid: string;
		definition: CustomTableViewTypeDefinition | null;
		onCreated: (view: any) => void;
	}
	let { open = $bindable(false), tableUuid, definition, onCreated }: Props = $props();

	const tablesStore = customTables.selectAll();
	const table = $derived($tablesStore.find((item) => item.uuid === tableUuid));
	const fields = $derived(table?.custom_fields ?? []);
	const selectFields = $derived(fields.filter((field) => field.field_type === 'select'));
	const dateFields = $derived(fields.filter((field) => field.field_type === 'date' || field.field_type === 'date_time'));
	const dateTimeFields = $derived(fields.filter((field) => field.field_type === 'date_time'));

	let name = $state('');
	let selectField = $state('');
	let dateField = $state('');
	let startField = $state('');
	let endField = $state('');
	let orientation = $state('horizontal');
	let saving = $state(false);
	let errorMessage = $state('');

	$effect(() => {
		if (!open || !definition) return;
		name = definition.label;
		selectField = selectFields[0]?.uuid ?? '';
		dateField = dateFields[0]?.uuid ?? '';
		startField = dateTimeFields[0]?.uuid ?? '';
		endField = dateTimeFields.find((field) => field.uuid !== startField) ?.uuid ?? '';
		orientation = 'horizontal';
		errorMessage = '';
	});

	function buildConfig() {
		if (definition?.type === 'kanban') return selectField ? { select_field: selectField } : {};
		if (definition?.type === 'calendar') return dateField ? { date_field: dateField } : {};
		if (definition?.type === 'planning') return {
			...(startField ? { start_field: startField } : {}),
			...(endField ? { end_field: endField } : {}),
			orientation
		};
		return {};
	}

	async function create() {
		if (!definition || saving || !name.trim()) return;
		saving = true;
		errorMessage = '';
		try {
			const response = await post(`/custom-tables/${tableUuid}/saved-views`, {
				view_type: definition.type,
				name: name.trim(),
				config: buildConfig()
			});
			const saved = response?.view ?? response?.data ?? response;
			onCreated({
				uuid: saved.uuid,
				table_uuid: tableUuid,
				type: saved.view_type ?? definition.type,
				name: saved.name ?? name.trim(),
				props: saved.config ?? buildConfig()
			});
			open = false;
		} catch (error: any) {
			errorMessage = error?.response?.data?.message ?? error?.response?.data?.error ?? 'Impossible d’enregistrer cette vue.';
		} finally {
			saving = false;
		}
	}
</script>

<Dialog.Root bind:open>
	<Dialog.Content class="sm:max-w-lg">
		<Dialog.Header>
			<Dialog.Title>Créer une vue {definition?.label ?? ''}</Dialog.Title>
			<Dialog.Description>Donnez un nom à cette vue et configurez les champs utilisés.</Dialog.Description>
		</Dialog.Header>

		<div class="space-y-4 py-2">
			<div class="space-y-2">
				<Label for="saved-view-name">Nom de la vue</Label>
				<Input id="saved-view-name" bind:value={name} placeholder="Nom de la vue" />
			</div>

			{#if definition?.type === 'kanban' && selectFields.length}
				<div class="space-y-2">
					<Label>Champ de regroupement</Label>
					<Select.Root type="single" bind:value={selectField}>
						<Select.Trigger class="w-full">{selectFields.find((field) => field.uuid === selectField)?.name ?? 'Choisir un champ'}</Select.Trigger>
						<Select.Content>
							{#each selectFields as field (field.uuid)}
								<Select.Item value={field.uuid}>{field.name}</Select.Item>
							{/each}
						</Select.Content>
					</Select.Root>
				</div>
			{:else if definition?.type === 'calendar' && dateFields.length}
				<div class="space-y-2">
					<Label>Champ de date</Label>
					<Select.Root type="single" bind:value={dateField}>
						<Select.Trigger class="w-full">{dateFields.find((field) => field.uuid === dateField)?.name ?? 'Choisir un champ'}</Select.Trigger>
						<Select.Content>
							{#each dateFields as field (field.uuid)}
								<Select.Item value={field.uuid}>{field.name}</Select.Item>
							{/each}
						</Select.Content>
					</Select.Root>
				</div>
			{:else if definition?.type === 'planning' && dateTimeFields.length}
				<div class="space-y-2">
					<Label>Champ de début</Label>
					<Select.Root type="single" bind:value={startField}>
						<Select.Trigger class="w-full">{dateTimeFields.find((field) => field.uuid === startField)?.name ?? 'Choisir un champ'}</Select.Trigger>
						<Select.Content>
							{#each dateTimeFields as field (field.uuid)}
								<Select.Item value={field.uuid} disabled={field.uuid === endField}>{field.name}</Select.Item>
							{/each}
						</Select.Content>
					</Select.Root>
				</div>
				<div class="space-y-2">
					<Label>Champ de fin</Label>
					<Select.Root type="single" bind:value={endField}>
						<Select.Trigger class="w-full">{dateTimeFields.find((field) => field.uuid === endField)?.name ?? 'Choisir un champ'}</Select.Trigger>
						<Select.Content>
							{#each dateTimeFields as field (field.uuid)}
								<Select.Item value={field.uuid} disabled={field.uuid === startField}>{field.name}</Select.Item>
							{/each}
						</Select.Content>
					</Select.Root>
				</div>
				<div class="space-y-2">
					<Label>Orientation</Label>
					<Select.Root type="single" bind:value={orientation}>
						<Select.Trigger class="w-full">{orientation === 'horizontal' ? 'Horizontale' : 'Verticale'}</Select.Trigger>
						<Select.Content>
							<Select.Item value="horizontal">Horizontale</Select.Item>
							<Select.Item value="vertical">Verticale</Select.Item>
						</Select.Content>
					</Select.Root>
				</div>
			{/if}

			{#if errorMessage}
				<p class="text-sm text-destructive">{errorMessage}</p>
			{/if}
		</div>

		<Dialog.Footer>
			<Button variant="outline" onclick={() => (open = false)} disabled={saving}>Annuler</Button>
			<Button onclick={create} disabled={saving || !name.trim()}>{saving ? 'Enregistrement…' : 'Créer la vue'}</Button>
		</Dialog.Footer>
	</Dialog.Content>
</Dialog.Root>
