<script lang="ts">
	import { CircleCheck, CircleX } from '@lucide/svelte';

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
		create: 'Création',
		update: 'Modification',
		unchanged: 'Identique',
		ignored: 'Ignoré'
	};

	const actionClass: Record<PreviewAction, string> = {
		create: 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-400',
		update: 'bg-amber-500/10 text-amber-700 dark:text-amber-400',
		unchanged: 'bg-muted text-muted-foreground',
		ignored: 'bg-muted text-muted-foreground'
	};
</script>

<section class="min-w-0 rounded-xl border border-border bg-card p-3 shadow-sm sm:p-4">
	<header class="flex flex-wrap items-center justify-between gap-2">
		<div class="flex min-w-0 items-center gap-2">
			<div class="flex size-8 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
				<span class="text-sm font-semibold">{table.plural_name.slice(0, 1).toUpperCase()}</span>
			</div>
			<div class="min-w-0">
				<h3 class="truncate text-sm font-semibold">{table.plural_name}</h3>
				<p class="text-[11px] text-muted-foreground">{table.fields.length} champ{table.fields.length > 1 ? 's' : ''} · {table.records.create + table.records.update + table.records.unchanged + table.records.ignored} enregistrement{table.records.create + table.records.update + table.records.unchanged + table.records.ignored > 1 ? 's' : ''}</p>
			</div>
		</div>
		<span class="shrink-0 rounded-full px-2.5 py-1 text-[11px] font-medium {actionClass[table.action]}">{actionLabel[table.action]}</span>
	</header>

	<div class="mt-3 flex flex-wrap gap-1.5 border-y border-border/70 py-2">
		<div class="rounded-md bg-muted/60 px-2 py-1 text-[11px]"><span class="text-muted-foreground">Champs</span> <strong class="ml-1 tabular-nums">{table.fields.length}</strong></div>
		<div class="rounded-md bg-muted/60 px-2 py-1 text-[11px]"><span class="text-muted-foreground">À créer</span> <strong class="ml-1 tabular-nums">{table.fields.filter((field) => field.action === 'create').length}</strong></div>
		<div class="rounded-md bg-muted/60 px-2 py-1 text-[11px]"><span class="text-muted-foreground">À modifier</span> <strong class="ml-1 tabular-nums">{table.fields.filter((field) => field.action === 'update').length}</strong></div>
		<div class="rounded-md bg-muted/60 px-2 py-1 text-[11px]"><span class="text-muted-foreground">Enregistrements</span> <strong class="ml-1 tabular-nums">{table.records.create + table.records.update + table.records.unchanged + table.records.ignored}</strong></div>
	</div>

	{#if mode === 'preview'}
		<div class="mt-3 grid grid-cols-1 gap-1.5 sm:grid-cols-2">
			{#each table.fields as field (field.original_field_uuid)}
				<div class="group flex min-w-0 items-center justify-between gap-2 rounded-lg border border-transparent bg-muted/35 px-2.5 py-2 transition-all hover:z-10 hover:col-span-2 hover:border-primary/30 hover:bg-accent/70">
					<span class="min-w-0 truncate text-xs font-medium group-hover:whitespace-normal">{field.name}</span>
					<span class="shrink-0 rounded px-1.5 py-0.5 text-[10px] font-medium {actionClass[field.action]}">{actionLabel[field.action]}</span>
				</div>
			{/each}
			{#if table.records.create + table.records.update + table.records.unchanged + table.records.ignored > 0}
				<div class="col-span-full flex flex-wrap items-center gap-2 rounded-lg border border-dashed border-border px-2.5 py-2 text-[11px]">
					<span class="font-medium">Enregistrements</span>
					{#if table.records.create}<span class="rounded bg-emerald-500/10 px-1.5 py-0.5 text-emerald-700 dark:text-emerald-400">{table.records.create} à créer</span>{/if}
					{#if table.records.update}<span class="rounded bg-amber-500/10 px-1.5 py-0.5 text-amber-700 dark:text-amber-400">{table.records.update} à modifier</span>{/if}
					{#if table.records.unchanged}<span class="rounded bg-muted px-1.5 py-0.5 text-muted-foreground">{table.records.unchanged} identiques</span>{/if}
					{#if table.records.ignored}<span class="rounded bg-muted px-1.5 py-0.5 text-muted-foreground">{table.records.ignored} ignorés</span>{/if}
				</div>
			{/if}
		</div>
	{:else}
		<div class="mt-3 grid grid-cols-1 gap-1.5 sm:grid-cols-2">
			{#each operations as operation (operation.operation_index)}
				<div class="group flex min-w-0 items-center gap-2 rounded-lg border border-transparent bg-muted/35 px-2.5 py-2 transition-all hover:z-10 hover:col-span-2 hover:border-primary/30 hover:bg-accent/70">
					{#if operation.success}
						<CircleCheck class="size-3.5 shrink-0 text-emerald-600" />
					{:else}
						<CircleX class="size-3.5 shrink-0 text-destructive" />
					{/if}
					<span class="min-w-0 flex-1 truncate text-xs font-medium group-hover:whitespace-normal">{operation.label}</span>
					<span class="shrink-0 text-[10px] text-muted-foreground">#{operation.operation_index}</span>
					<span class="shrink-0 rounded px-1.5 py-0.5 text-[10px] font-medium {actionClass[operation.action]}">{actionLabel[operation.action]}</span>
				</div>
				{#if operation.error}
					<p class="col-span-full -mt-1 rounded-md bg-destructive/5 px-2.5 py-2 text-[11px] text-destructive">{operation.error}</p>
				{/if}
			{/each}
		</div>
	{/if}
</section>
