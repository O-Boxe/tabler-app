<script lang="ts">
	import { Button } from '#lib/components/ui/button/index.js';
	import { Input } from '#lib/components/ui/input/index.js';
	import { dashboardApi } from '../dashboard-api';
	import type { DashboardRow, DashboardWidget, DashboardWidgetDetails } from '../dashboard-types';
	import DashboardWidgetDialog from './dashboard-widget-dialog.svelte';
	import DashboardDeleteConfirmDialog from './dashboard-delete-confirm-dialog.svelte';
	import { getDashboardWidgetType } from '../widget-type-registry';
	import Plus from '@lucide/svelte/icons/plus';
	import Pencil from '@lucide/svelte/icons/pencil';
	import Trash2 from '@lucide/svelte/icons/trash-2';
	import GripVertical from '@lucide/svelte/icons/grip-vertical';
	import ArrowLeftRight from '@lucide/svelte/icons/arrow-left-right';
	let {
		row,
		refreshVersion = 0,
		onChanged = () => {},
		onDeleted = () => {}
	}: { row: DashboardRow; refreshVersion?: number; onChanged?: () => void; onDeleted?: () => void } = $props();
	let widgets = $state<DashboardWidget[]>([]);
	let columns = $state(String(row.columns_count));
	let dialogOpen = $state(false);
	let selected = $state<DashboardWidget | null>(null);
	let loading = $state(false);
	let error = $state('');
	let draggingWidget = $state<string | null>(null);
	let dropTarget = $state<number | null>(null);
	let deleteDialogOpen = $state(false);
	let deleteTarget = $state<{ kind: 'row' } | { kind: 'widget'; widget: DashboardWidget } | null>(null);
	async function refresh() {
		loading = true;
		try {
			widgets = (await dashboardApi.widgets(row.uuid)).sort((a, b) => a.position - b.position);
		} catch {
			error = 'Chargement des widgets impossible.';
		} finally {
			loading = false;
		}
	}
	$effect(() => {
		row.uuid;
		refreshVersion;
		void refresh();
	});
	async function saveColumns() {
		const value = Math.max(1, Math.min(4, Number(columns) || 1));
		columns = String(value);
		try {
			await dashboardApi.updateRow(row.uuid, { columns_count: value });
			onChanged();
		} catch {
			error = 'Impossible de modifier le nombre de colonnes.';
		}
	}
	function requestRemoveRow() {
		deleteTarget = { kind: 'row' };
		deleteDialogOpen = true;
	}
	async function removeRow() {
		try {
			await dashboardApi.deleteRow(row.uuid);
			onDeleted();
		} catch {
			error = 'Suppression impossible.';
		}
	}
	function requestRemoveWidget(widget: DashboardWidget) {
		deleteTarget = { kind: 'widget', widget };
		deleteDialogOpen = true;
	}
	async function removeWidget(widget: DashboardWidget) {
		try {
			await dashboardApi.deleteWidget(widget.uuid);
			await refresh();
			onChanged();
		} catch {
			error = 'Suppression du widget impossible.';
		}
	}
	async function confirmDelete() {
		const target = deleteTarget;
		if (!target) return;
		if (target.kind === 'row') await removeRow();
		else await removeWidget(target.widget);
		deleteTarget = null;
	}
	function edit(widget: DashboardWidget | null) {
		selected = widget;
		dialogOpen = true;
	}
	async function saved() {
		await refresh();
		onChanged();
	}
	function typeLabel(type: DashboardWidget['widget_type']) {
		return getDashboardWidgetType(type)?.name ?? type;
	}
	function dragStart(event: DragEvent, widget: DashboardWidget) {
		draggingWidget = widget.uuid;
		event.dataTransfer?.setData('text/plain', widget.uuid);
		if (event.dataTransfer) event.dataTransfer.effectAllowed = 'move';
	}
	function dragOver(event: DragEvent, position: number) {
		event.preventDefault();
		dropTarget = position;
		if (event.dataTransfer) event.dataTransfer.dropEffect = 'move';
	}
	async function dropWidget(event: DragEvent, targetPosition: number) {
		event.preventDefault();
		const sourceId = event.dataTransfer?.getData('text/plain') || draggingWidget;
		const source = widgets.find((w) => w.uuid === sourceId);
		const target = widgets.find((w) => w.position === targetPosition);
		draggingWidget = null;
		dropTarget = null;
		if (!sourceId || (source && source.position === targetPosition)) return;
		try {
			// Le widget peut venir d'une autre ligne : son UUID est transporté par le drag.
			if (!source) {
				await dashboardApi.moveWidget(sourceId, row.uuid, targetPosition, target?.uuid);
			} else if (target) {
				const details = await Promise.all([
					dashboardApi.widget(source.uuid),
					dashboardApi.widget(target.uuid)
				]);
				await Promise.all([
					savePosition(details[0], targetPosition),
					savePosition(details[1], source.position)
				]);
			} else {
				await savePosition(await dashboardApi.widget(source.uuid), targetPosition);
			}
			await refresh();
			onChanged();
		} catch {
			error = 'Impossible de déplacer le widget. Vérifiez que la ligne de destination dispose d’une place.';
		}
	}

	async function savePosition(details: DashboardWidgetDetails, position: number) {
		await dashboardApi.updateWidget(details.widget.uuid, {
			widget: {
				name: details.widget.name,
				widget_type: details.widget.widget_type,
				frequency: details.widget.frequency,
				position
			},
			searches: details.searches.map(
				({ uuid, name, table_uuid, filter, date_field_uuid, position }) => ({
					uuid,
					name,
					table_uuid,
					filter: filter ?? {},
					date_field_uuid,
					position
				})
			),
			calculations: details.calculations.map(
				({
					uuid,
					search_uuid,
					field_uuid,
					name,
					operation,
					left_calculation_uuid,
					right_calculation_uuid,
					hidden
				}) => ({
					uuid,
					search_uuid,
					field_uuid,
					name,
					operation,
					left_calculation_uuid,
					right_calculation_uuid,
					hidden: hidden ?? false
				})
			)
		});
	}
</script>

<section class="rounded-xl border bg-card p-3 shadow-sm">
	<header class="mb-3 flex flex-wrap items-center justify-between gap-3">
		<div class="flex min-w-0 items-center gap-2">
			<span
				class="flex size-7 items-center justify-center rounded-md bg-muted text-xs font-semibold"
				>{row.position + 1}</span
			>
			<div>
				<p class="text-sm font-semibold">Ligne {row.position + 1}</p>
				<p class="text-xs text-muted-foreground">
					{widgets.length} widget{widgets.length > 1 ? 's' : ''} · {row.columns_count} colonnes
				</p>
			</div>
		</div>
		<div class="flex items-center gap-2">
			<label class="text-xs text-muted-foreground" for={'columns-' + row.uuid}>Colonnes</label
			><Input
				id={'columns-' + row.uuid}
				class="h-8 w-14"
				type="number"
				min="1"
				max="4"
				bind:value={columns}
				onchange={saveColumns}
			/><Button variant="ghost" size="icon" onclick={requestRemoveRow} aria-label="Supprimer la ligne"
				><Trash2 class="size-4" /></Button
			>
		</div>
	</header>
	{#if error}<p class="mb-2 text-sm text-destructive" role="alert">{error}</p>{/if}
	<div
		class="grid gap-2"
		style={'grid-template-columns: repeat(' + row.columns_count + ', minmax(0, 1fr))'}
	>
		{#each Array.from({ length: row.columns_count }) as _, i}{@const widget = widgets.find(
				(item) => item.position === i
			)}
			<div
				class="group/slot flex min-h-[104px] min-w-0 flex-col justify-between rounded-lg border p-2.5 transition-all duration-150 {dropTarget===i ? "border-primary bg-primary/10 ring-2 ring-primary/30 shadow-sm" : "hover:border-muted-foreground/40"}"
				class:border-dashed={!widget}
				class:scale-[1.01]={dropTarget === i}
				class:opacity-45={!!widget && draggingWidget === widget.uuid}
				class:border-primary={dropTarget === i}
				ondragover={(event) => dragOver(event, i)}
				ondragleave={() => {
					if (dropTarget === i) dropTarget = null;
				}}
				ondrop={(event) => void dropWidget(event, i)}
			>
				{#if widget}<div class="flex min-w-0 items-start gap-2 transition-opacity" class:opacity-35={draggingWidget === widget.uuid}>
						<button
							type="button"
							draggable="true"
							ondragstart={(event) => dragStart(event, widget)}
							ondragend={() => {
								draggingWidget = null;
								dropTarget = null;
							}}
							class="mt-0.5 cursor-grab text-muted-foreground transition-colors hover:text-foreground active:cursor-grabbing"
							aria-label="Déplacer le widget"><GripVertical class="size-4" /></button
						>
						<div class="min-w-0 flex-1">
							<p class="truncate text-sm font-medium">{widget.name}</p>
							<p class="mt-1 text-xs text-muted-foreground">
								{typeLabel(widget.widget_type)} · {widget.frequency === 'day'
									? 'Jour'
									: widget.frequency === 'month'
										? 'Mois'
										: 'Année'}
							</p>
						</div>
					</div>
					<div class="flex items-center justify-between pl-6">
						<span class="text-[10px] text-muted-foreground">Position {i + 1}</span>
						<div class="flex gap-1">
							<Button
								variant="ghost"
								size="icon"
								class="size-7"
								onclick={() => edit(widget)}
								aria-label="Configurer"><Pencil class="size-3.5" /></Button
							><Button
								variant="ghost"
								size="icon"
								class="size-7"
								onclick={() => requestRemoveWidget(widget)}
								aria-label="Supprimer"><Trash2 class="size-3.5" /></Button
							>
						</div>
					</div>
				{:else}<p class="text-xs text-muted-foreground">Emplacement {i + 1} · Vide</p>
					<Button
						variant="outline"
						size="sm"
						class="h-8"
						onclick={() => edit(null)}
						disabled={loading}><Plus class="mr-1.5 size-3.5" />Ajouter un widget</Button
					>{/if}
			</div>{/each}
	</div>
	<p class="mt-2 flex items-center gap-1 text-[10px] text-muted-foreground">
		<ArrowLeftRight class="size-3" /> Glissez la poignée d’un widget vers un autre emplacement pour les
		réorganiser.
	</p>
</section>
<DashboardWidgetDialog
	bind:open={dialogOpen}
	rowId={row.uuid}
	widget={selected}
	position={Array.from({ length: row.columns_count }, (_, i) => i).find(
		(i) => !widgets.some((item) => item.position === i)
	) ?? widgets.length}
	onSaved={saved}
/>

<DashboardDeleteConfirmDialog
	bind:open={deleteDialogOpen}
	title={deleteTarget?.kind === 'row' ? 'Supprimer cette ligne ?' : 'Supprimer ce widget ?'}
	description={deleteTarget?.kind === 'row'
		? 'Cette action supprimera également tous les widgets de cette ligne. Elle est définitive.'
		: `Le widget « ${deleteTarget?.kind === 'widget' ? deleteTarget.widget.name : ''} » sera définitivement supprimé.`}
	onConfirm={confirmDelete}
/>
