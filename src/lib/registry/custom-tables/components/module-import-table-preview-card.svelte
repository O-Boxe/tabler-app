<script lang="ts">
	import { Sheet, TextCursorInput } from '@lucide/svelte';

	type PreviewAction = 'create' | 'update' | 'unchanged' | 'ignored';
	type TablePreview = {
		original_table_uuid: string;
		target_table_uuid: string | null;
		plural_name: string;
		action: PreviewAction;
		fields: { original_field_uuid: string; target_field_uuid: string | null; name: string; action: PreviewAction }[];
		records: { create: number; update: number; unchanged: number; ignored: number };
	};

	let { table }: { table: TablePreview } = $props();

	const actionLabel: Record<PreviewAction, string> = {
		create: 'À créer',
		update: 'À modifier',
		unchanged: 'Identique',
		ignored: 'Ignoré'
	};

	const actionClass: Record<PreviewAction, string> = {
		create: 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-400',
		update: 'bg-amber-500/10 text-amber-700 dark:text-amber-400',
		unchanged: 'bg-muted text-muted-foreground',
		ignored: 'bg-muted text-muted-foreground'
	};

	function countAction(items: { action: PreviewAction }[], action: PreviewAction) {
		return items.filter((item) => item.action === action).length;
	}
</script>

<section class="w-full min-w-0 rounded-xl border border-border bg-card p-3 shadow-sm sm:p-4">
	<header class="flex min-w-0 items-center justify-between gap-3">
		<div class="flex min-w-0 items-center gap-2.5">
			<div class="flex size-9 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
				<Sheet class="size-4" />
			</div>
			<div class="min-w-0">
				<h3 class="truncate text-sm font-semibold">{table.plural_name}</h3>
				<p class="text-[11px] text-muted-foreground">
					{table.fields.length} champ{table.fields.length > 1 ? 's' : ''} · {table.records.create + table.records.update + table.records.unchanged + table.records.ignored} enregistrement{table.records.create + table.records.update + table.records.unchanged + table.records.ignored > 1 ? 's' : ''}
				</p>
			</div>
		</div>
		<span class="shrink-0 rounded-full px-2.5 py-1 text-[11px] font-medium {actionClass[table.action]}">{actionLabel[table.action]}</span>
	</header>

	<div class="mt-3 space-y-2 border-t border-border/70 pt-3">
		<div class="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
			<span class="w-24 shrink-0 text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">Champs</span>
			<div class="flex flex-wrap gap-1.5 text-[11px]">
				<span class="rounded-md bg-emerald-500/10 px-2 py-1 text-emerald-700 dark:text-emerald-400">{countAction(table.fields, 'create')} créés</span>
				<span class="rounded-md bg-amber-500/10 px-2 py-1 text-amber-700 dark:text-amber-400">{countAction(table.fields, 'update')} modifiés</span>
				<span class="rounded-md bg-muted px-2 py-1 text-muted-foreground">{countAction(table.fields, 'unchanged')} identiques</span>
				<span class="rounded-md bg-muted px-2 py-1 text-muted-foreground">{countAction(table.fields, 'ignored')} ignorés</span>
			</div>
		</div>
		<div class="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
			<span class="w-24 shrink-0 text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">Enregistrements</span>
			<div class="flex flex-wrap gap-1.5 text-[11px]">
				<span class="rounded-md bg-emerald-500/10 px-2 py-1 text-emerald-700 dark:text-emerald-400">{table.records.create} créés</span>
				<span class="rounded-md bg-amber-500/10 px-2 py-1 text-amber-700 dark:text-amber-400">{table.records.update} modifiés</span>
				<span class="rounded-md bg-muted px-2 py-1 text-muted-foreground">{table.records.unchanged} identiques</span>
				<span class="rounded-md bg-muted px-2 py-1 text-muted-foreground">{table.records.ignored} ignorés</span>
			</div>
		</div>
	</div>

	{#if table.fields.length > 0}
		<div class="mt-3 border-t border-border/70 pt-2">
			<p class="mb-1.5 flex items-center gap-1.5 text-[11px] font-medium text-muted-foreground"><TextCursorInput class="size-3.5" /> Détail des champs</p>
			<div class="space-y-1">
				{#each table.fields as field (field.original_field_uuid)}
					<div class="flex w-full min-w-0 items-center justify-between gap-3 rounded-md bg-muted/35 px-2.5 py-2">
						<span class="min-w-0 truncate text-xs font-medium">{field.name}</span>
						<span class="shrink-0 rounded px-1.5 py-0.5 text-[10px] font-medium {actionClass[field.action]}">{actionLabel[field.action]}</span>
					</div>
				{/each}
			</div>
		</div>
	{/if}
</section>
