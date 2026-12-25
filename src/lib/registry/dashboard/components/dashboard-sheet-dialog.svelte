<script lang="ts">
	import * as Dialog from '#lib/components/ui/dialog/index.js';
	import { Button } from '#lib/components/ui/button/index.js';
	import { Input } from '#lib/components/ui/input/index.js';
	import { dashboardApi, notifyDashboardSheetsChanged } from '../dashboard-api';
	import type { DashboardSheet } from '../dashboard-types';

	let {
		open = $bindable(false),
		sheet = null,
		onSaved = () => {}
	}: {
		open?: boolean;
		sheet?: DashboardSheet | null;
		onSaved?: (sheet: DashboardSheet) => void;
	} = $props();
	let name = $state('');
	let busy = $state(false);
	let error = $state('');
	$effect(() => {
		if (open) {
			name = sheet?.name ?? '';
			error = '';
		}
	});
	async function save() {
		if (!name.trim()) {
			error = 'Le nom est obligatoire.';
			return;
		}
		busy = true;
		error = '';
		try {
			const saved = sheet
				? await dashboardApi.updateSheet(sheet.uuid, name.trim())
				: await dashboardApi.createSheet(name.trim());
			open = false;
			notifyDashboardSheetsChanged();
			onSaved(saved);
		} catch (e) {
			error = 'Impossible d’enregistrer la feuille.';
		} finally {
			busy = false;
		}
	}
</script>

<Dialog.Root bind:open>
	<Dialog.Content>
		<Dialog.Header
			><Dialog.Title>{sheet ? 'Renommer la feuille' : 'Nouvelle feuille'}</Dialog.Title
			><Dialog.Description>Donnez un nom clair à votre tableau de bord.</Dialog.Description
			></Dialog.Header
		>
		<form
			onsubmit={(e) => {
				e.preventDefault();
				save();
			}}
			class="space-y-4"
		>
			<Input bind:value={name} placeholder="Ex. Activité commerciale" disabled={busy} />
			{#if error}<p class="text-sm text-destructive">{error}</p>{/if}
			<Dialog.Footer
				><Button type="submit" disabled={busy}>{busy ? 'Enregistrement…' : 'Enregistrer'}</Button
				></Dialog.Footer
			>
		</form>
	</Dialog.Content>
</Dialog.Root>
