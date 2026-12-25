<script lang="ts">
	import { onMount } from 'svelte';
	import { goto } from '$app/navigation';
	import { localizeHref } from '#lib/path.js';
	import { Button } from '#lib/components/ui/button/index.js';
	import { dashboardApi, notifyDashboardSheetsChanged } from '../dashboard-api';
	import type { DashboardRow, DashboardSheet } from '../dashboard-types';
	import DashboardRowEditor from './dashboard-row-editor.svelte';
	import DashboardDeleteConfirmDialog from './dashboard-delete-confirm-dialog.svelte';
	import Plus from '@lucide/svelte/icons/plus';
	import Trash2 from '@lucide/svelte/icons/trash-2';
	import Pencil from '@lucide/svelte/icons/pencil';
	import Eye from '@lucide/svelte/icons/eye';
	import GripVertical from '@lucide/svelte/icons/grip-vertical';
	import DashboardSheetDialog from './dashboard-sheet-dialog.svelte';
	let { sheetId }: { sheetId: string } = $props();
	let sheet = $state<DashboardSheet | null>(null);
	let rows = $state<DashboardRow[]>([]);
	let loading = $state(true);
	let refreshVersion = $state(0);
	let error = $state('');
	let editOpen = $state(false);
	let draggingRow = $state<string | null>(null);
	let dropRow = $state<string | null>(null);
	let deleteDialogOpen = $state(false);
	async function load() {
		loading = true;
		error = '';
		try {
			const [currentSheet, nextRows] = await Promise.all([
				dashboardApi.sheet(sheetId),
				dashboardApi.rows(sheetId)
			]);
			sheet = currentSheet;
			rows = nextRows.sort((a, b) => a.position - b.position);
			refreshVersion++;
			if (!sheet) error = 'Cette feuille est introuvable.';
		} catch {
			error = 'Impossible de charger cette feuille de dashboard.';
		} finally {
			loading = false;
		}
	}
	onMount(() => {
		void load();
	});
	async function addRow() {
		try {
			await dashboardApi.createRow(sheetId, rows.length, 2);
			await load();
		} catch {
			error = 'Impossible d’ajouter une ligne.';
		}
	}
	function requestRemoveSheet() {
		deleteDialogOpen = true;
	}
	async function removeSheet() {
		try {
			await dashboardApi.deleteSheet(sheetId);
			notifyDashboardSheetsChanged();
			await goto(localizeHref('/workspace'));
		} catch {
			error = 'Suppression de la feuille impossible.';
		}
	}
	function startRowDrag(event: DragEvent, row: DashboardRow) {
		draggingRow = row.uuid;
		event.dataTransfer?.setData('text/plain', row.uuid);
		if (event.dataTransfer) event.dataTransfer.effectAllowed = 'move';
	}
	function overRow(event: DragEvent, row: DashboardRow) {
		event.preventDefault();
		dropRow = row.uuid;
		if (event.dataTransfer) event.dataTransfer.dropEffect = 'move';
	}
	async function dropOnRow(event: DragEvent, target: DashboardRow) {
		event.preventDefault();
		const sourceId = event.dataTransfer?.getData('text/plain') || draggingRow;
		const source = rows.find((item) => item.uuid === sourceId);
		draggingRow = null;
		dropRow = null;
		if (!source || source.uuid === target.uuid) return;
		try {
			await Promise.all([
				dashboardApi.updateRow(source.uuid, { position: target.position }),
				dashboardApi.updateRow(target.uuid, { position: source.position })
			]);
			await load();
		} catch {
			error = 'Impossible de réorganiser les lignes.';
		}
	}
</script>

<div class="mx-auto w-full max-w-6xl space-y-5 p-6">
	{#if loading}<div class="py-16 text-center text-sm text-muted-foreground">
			Chargement de la feuille…
		</div>{:else if sheet}
		<header class="flex flex-wrap items-start justify-between gap-4">
			<div>
				<p class="text-sm text-muted-foreground">Tableau de bord · Édition</p>
				<h1 class="text-2xl font-semibold tracking-tight">{sheet.name}</h1>
				<p class="mt-1 text-sm text-muted-foreground">
					Glissez les lignes et les widgets pour organiser votre feuille.
				</p>
			</div>
			<div class="flex gap-2">
				<Button
					variant="outline"
					onclick={() => goto(localizeHref('/workspace/dashboards/' + sheetId))}
					><Eye class="mr-2 size-4" />Consulter</Button
				><Button variant="outline" onclick={() => (editOpen = true)}
					><Pencil class="mr-2 size-4" />Renommer</Button
				><Button variant="destructive" onclick={requestRemoveSheet}
					><Trash2 class="mr-2 size-4" />Supprimer</Button
				>
			</div>
		</header>
		{#if error}<p class="text-sm text-destructive" role="alert">{error}</p>{/if}
		<div class="space-y-3">
			{#each rows as row (row.uuid)}<div
					class="rounded-xl transition-colors"
					class:ring-2={dropRow === row.uuid}
					class:ring-primary={dropRow === row.uuid}
					ondragover={(event) => overRow(event, row)}
					ondragleave={() => {
						if (dropRow === row.uuid) dropRow = null;
					}}
					ondrop={(event) => void dropOnRow(event, row)}
				>
					<div class="flex items-center gap-2 px-1 pb-1">
						<button
							type="button"
							draggable="true"
							ondragstart={(event) => startRowDrag(event, row)}
							ondragend={() => {
								draggingRow = null;
								dropRow = null;
							}}
							class="cursor-grab rounded p-1 text-muted-foreground hover:bg-muted hover:text-foreground"
							aria-label="Déplacer la ligne"><GripVertical class="size-4" /></button
						><span class="text-[11px] text-muted-foreground"
							>Déplacer la ligne {row.position + 1}</span
						>
					</div>
					<DashboardRowEditor {row} {refreshVersion} onChanged={load} onDeleted={load} />
				</div>{/each}
			<Button variant="outline" class="w-full border-dashed" onclick={addRow}
				><Plus class="mr-2 size-4" />Ajouter une ligne</Button
			>
			{#if rows.length === 0}<div
					class="rounded-xl border border-dashed p-8 text-center text-sm text-muted-foreground"
				>
					Cette feuille est vide. Ajoutez une ligne pour commencer à placer vos widgets.
				</div>{/if}
		</div>
		<DashboardSheetDialog bind:open={editOpen} {sheet} onSaved={load} />
	{:else}<div class="py-16 text-center text-sm text-muted-foreground">
			{error || 'Feuille introuvable.'}
		</div>{/if}
</div>

<DashboardDeleteConfirmDialog
	bind:open={deleteDialogOpen}
	title="Supprimer cette feuille ?"
	description="Cette action supprimera définitivement la feuille ainsi que toutes ses lignes et tous ses widgets."
	confirmLabel="Supprimer la feuille"
	onConfirm={removeSheet}
/>
