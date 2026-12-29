<script lang="ts">
	import { post, put } from '#lib/api.js';
	import Button from '#lib/components/ui/button/button.svelte';
	import Input from '#lib/components/ui/input/input.svelte';
	import Label from '#lib/components/ui/label/label.svelte';
	import * as Dialog from '#lib/components/ui/dialog/index.js';
	import { customTables } from '#lib/registry/custom-tables/custom-tables-registry';
	import type { CustomTableView, CustomTableViewTypeDefinition, CustomTableViewProps } from '../custom-table-view-type';

	interface Props {
		open: boolean;
		tableUuid: string;
		definition: CustomTableViewTypeDefinition | null;
		view?: CustomTableView | null;
		onCreated: (view: any) => void;
		onUpdated: (view: any) => void;
	}
	let { open = $bindable(false), tableUuid, definition, view = null, onCreated, onUpdated }: Props = $props();

	const tablesStore = customTables.selectAll();
	const table = $derived($tablesStore.find((item) => item.uuid === tableUuid));
	let name = $state('');
	let config = $state<CustomTableViewProps>({});
	let saving = $state(false);
	let errorMessage = $state('');

	$effect(() => {
		if (!open || !definition) return;
		name = view?.name ?? definition.label;
		config = { ...(view?.props ?? {}) };
		errorMessage = '';
	});

	function updateConfig(next: CustomTableViewProps) {
		config = next;
	}

	async function save() {
		if (!definition || saving || !name.trim()) return;
		saving = true;
		errorMessage = '';
		try {
			if (view) {
				const response = await put(`/custom-tables/${tableUuid}/saved-views/${view.uuid}`, {
					name: name.trim(),
					config
				});
				const saved = response?.view ?? response?.data ?? response;
				onUpdated({ ...view, name: saved?.name ?? name.trim(), props: saved?.config ?? config });
			} else {
				const response = await post(`/custom-tables/${tableUuid}/saved-views`, {
					view_type: definition.type,
					name: name.trim(),
					config
				});
				const saved = response?.view ?? response?.data ?? response;
				onCreated({
					uuid: saved.uuid,
					table_uuid: tableUuid,
					type: saved.view_type ?? definition.type,
					name: saved.name ?? name.trim(),
					props: saved.config ?? config
				});
			}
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
			<Dialog.Title>{view ? 'Modifier la vue' : 'Créer une vue'} {definition?.label ?? ''}</Dialog.Title>
			<Dialog.Description>Définissez le nom et les paramètres de cette vue.</Dialog.Description>
		</Dialog.Header>
		<div class="space-y-4 py-2">
			<div class="space-y-2">
				<Label for="saved-view-name">Nom de la vue</Label>
				<Input id="saved-view-name" bind:value={name} placeholder="Nom de la vue" />
			</div>
			{#if definition && table}
				{@const ConfigComponent = definition.ConfigComponent}
				<ConfigComponent {table} value={config} onChange={updateConfig} />
			{/if}
			{#if errorMessage}<p class="text-sm text-destructive">{errorMessage}</p>{/if}
		</div>
		<Dialog.Footer>
			<Button variant="outline" onclick={() => (open = false)} disabled={saving}>Annuler</Button>
			<Button onclick={save} disabled={saving || !name.trim()}>{saving ? 'Enregistrement…' : view ? 'Enregistrer' : 'Créer la vue'}</Button>
		</Dialog.Footer>
	</Dialog.Content>
</Dialog.Root>
