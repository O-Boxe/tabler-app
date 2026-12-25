<script lang="ts">
	import { CircleCheck, CircleX, Database, Sheet, TextCursorInput } from '@lucide/svelte';

	type PreviewAction = 'create' | 'update' | 'unchanged' | 'ignored';
	type FieldPreview = {
		original_field_uuid: string;
		target_field_uuid: string | null;
		name: string;
		action: PreviewAction;
	};
	type TablePreview = {
		original_table_uuid: string;
		target_table_uuid: string | null;
		plural_name: string;
		action: PreviewAction;
		fields: FieldPreview[];
		records: { create: number; update: number; unchanged: number; ignored: number };
	};
	type TableOperation = {
		operation_index: number;
		label: string;
		kind: 'table' | 'field' | 'record';
		action: PreviewAction;
		success: boolean;
		error: string | null;
	};

	let {
		table,
		mode = 'preview',
		operations = []
	}: {
		table: TablePreview;
		mode?: 'preview' | 'test';
		operations?: TableOperation[];
	} = $props();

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

	let fieldOperations = $derived(operations.filter((operation) => operation.kind === 'field'));
	let recordOperations = $derived(operations.filter((operation) => operation.kind === 'record'));
	let tableOperation = $derived(operations.find((operation) => operation.kind === 'table'));

	function countAction(items: { action: PreviewAction }[], action: PreviewAction) {
		return items.filter((item) => item.action === action).length;
	}

	function countErrors(items: { success: boolean }[]) {
		return items.filter((item) => !item.success).length;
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
					{#if mode === 'test' && tableOperation}
						{#if tableOperation.success}Table traitée avec succès{:else}Échec de l’opération sur la table{/if}
					{:else}
						{table.fields.length} champ{table.fields.length > 1 ? 's' : ''} · {table.records.create + table.records.update + table.records.unchanged + table.records.ignored} enregistrement{table.records.create + table.records.update + table.records.unchanged + table.records.ignored > 1 ? 's' : ''}
					{/if}
				</p>
			</div>
		</div>
		{#if mode === 'test' && tableOperation}
			{#if tableOperation.success}
				<span class="inline-flex shrink-0 items-center gap-1 rounded-full bg-emerald-500/10 px-2.5 py-1 text-[11px] font-medium text-emerald-700 dark:text-emerald-400"><CircleCheck class="size-3.5" /> Réussi</span>
			{:else}
				<span class="inline-flex shrink-0 items-center gap-1 rounded-full bg-destructive/10 px-2.5 py-1 text-[11px] font-medium text-destructive"><CircleX class="size-3.5" /> Erreur</span>
			{/if}
		{:else}
			<span class="shrink-0 rounded-full px-2.5 py-1 text-[11px] font-medium {actionClass[table.action]}">{actionLabel[table.action]}</span>
		{/if}
	</header>

	{#if mode === 'test' && tableOperation?.error}
		<div class="mt-3 flex items-start gap-2 rounded-md border border-destructive/20 bg-destructive/5 px-3 py-2.5">
			<CircleX class="mt-0.5 size-3.5 shrink-0 text-destructive" />
			<p class="min-w-0 text-xs text-destructive">{tableOperation.error}</p>
		</div>
	{/if}

	{#if mode === 'preview'}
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
	{:else}
		<div class="mt-3 space-y-3 border-t border-border/70 pt-3">
			{#if fieldOperations.length > 0}
				<div class="space-y-1.5">
					<div class="flex flex-wrap items-center justify-between gap-2">
						<p class="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wide text-muted-foreground"><TextCursorInput class="size-3.5" /> Opérations sur les champs</p>
						<p class="text-[10px] text-muted-foreground">{fieldOperations.length - countErrors(fieldOperations)}/{fieldOperations.length} réussies · {countErrors(fieldOperations)} erreurs</p>
					</div>
					{#each fieldOperations as operation (operation.operation_index)}
						<div class="flex w-full min-w-0 items-center gap-2 rounded-md border border-border/60 px-2.5 py-2">
							{#if operation.success}<CircleCheck class="size-3.5 shrink-0 text-emerald-600" />{:else}<CircleX class="size-3.5 shrink-0 text-destructive" />{/if}
							<span class="min-w-0 flex-1 truncate text-xs font-medium">{operation.label}</span>
							<span class="shrink-0 text-[10px] text-muted-foreground">#{operation.operation_index}</span>
							<span class="shrink-0 rounded px-1.5 py-0.5 text-[10px] font-medium {actionClass[operation.action]}">{actionLabel[operation.action]}</span>
						</div>
						{#if operation.error}
							<p class="rounded-md bg-destructive/5 px-2.5 py-2 text-[11px] text-destructive">{operation.error}</p>
						{/if}
					{/each}
				</div>
			{/if}

			{#if recordOperations.length > 0}
				<div class="space-y-1.5">
					<div class="flex flex-wrap items-center justify-between gap-2">
						<p class="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wide text-muted-foreground"><Database class="size-3.5" /> Opérations sur les enregistrements</p>
						<p class="text-[10px] text-muted-foreground">{recordOperations.length - countErrors(recordOperations)}/{recordOperations.length} réussies · {countErrors(recordOperations)} erreurs</p>
					</div>
					{#each recordOperations as operation (operation.operation_index)}
						<div class="flex w-full min-w-0 items-center gap-2 rounded-md border border-dashed border-border px-2.5 py-2">
							{#if operation.success}<CircleCheck class="size-3.5 shrink-0 text-emerald-600" />{:else}<CircleX class="size-3.5 shrink-0 text-destructive" />{/if}
							<span class="min-w-0 flex-1 truncate text-xs font-medium">{operation.label}</span>
							<span class="shrink-0 text-[10px] text-muted-foreground">#{operation.operation_index}</span>
							<span class="shrink-0 rounded px-1.5 py-0.5 text-[10px] font-medium {actionClass[operation.action]}">{actionLabel[operation.action]}</span>
						</div>
						{#if operation.error}
							<p class="rounded-md bg-destructive/5 px-2.5 py-2 text-[11px] text-destructive">{operation.error}</p>
						{/if}
					{/each}
				</div>
			{/if}
		</div>
	{/if}
</section>
