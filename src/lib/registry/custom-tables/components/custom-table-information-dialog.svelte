<script lang="ts">
	import { Database, Hash, Layers3 } from '@lucide/svelte';
	import * as Dialog from '#lib/components/ui/dialog/index.js';
	import type { CustomTable } from '../custom-table-type';

	let { open = $bindable(false), table }: { open?: boolean; table: CustomTable } = $props();

	const dateFormatter = new Intl.DateTimeFormat('fr-FR', { dateStyle: 'medium', timeStyle: 'short' });
	function formatDate(value: string | undefined) {
		if (!value) return '—';
		const date = new Date(value);
		return Number.isNaN(date.getTime()) ? value : dateFormatter.format(date);
	}
</script>

<Dialog.Root bind:open>
	<Dialog.Content class="flex max-h-[85vh] flex-col overflow-hidden sm:max-w-xl">
		<Dialog.Header>
			<Dialog.Title class="flex items-center gap-2">
				<Database class="size-4 text-muted-foreground" />
				{table.plural_name}
			</Dialog.Title>
			<Dialog.Description>Informations et structure de cette table Tabler.</Dialog.Description>
		</Dialog.Header>

		<div class="min-h-0 space-y-5 overflow-y-auto">
			<section class="grid gap-3 sm:grid-cols-2">
				<div class="rounded-lg border bg-muted/20 p-3">
					<p class="text-xs text-muted-foreground">Nom singulier</p>
					<p class="mt-1 font-medium">{table.singular_name}</p>
				</div>
				<div class="rounded-lg border bg-muted/20 p-3">
					<p class="text-xs text-muted-foreground">Nom pluriel</p>
					<p class="mt-1 font-medium">{table.plural_name}</p>
				</div>
				<div class="rounded-lg border bg-muted/20 p-3">
					<p class="text-xs text-muted-foreground">Slug</p>
					<p class="mt-1 break-all font-mono text-sm">{table.slug}</p>
				</div>
				<div class="rounded-lg border bg-muted/20 p-3">
					<p class="text-xs text-muted-foreground">Symbole</p>
					<p class="mt-1 font-mono text-sm">{table.symbol || '—'}</p>
				</div>
			</section>

			<section class="space-y-2">
				<div class="flex items-center justify-between">
					<h3 class="flex items-center gap-2 text-sm font-semibold"><Layers3 class="size-4 text-muted-foreground" /> Champs</h3>
					<span class="text-xs text-muted-foreground">{table.custom_fields.length} champ(s)</span>
				</div>
				{#if table.custom_fields.length}
					<div class="overflow-hidden rounded-lg border">
						{#each table.custom_fields as field, index (field.uuid)}
							<div class="flex items-center justify-between gap-3 px-3 py-2.5 {index > 0 ? 'border-t' : ''}">
								<div class="min-w-0">
									<p class="truncate text-sm font-medium">{field.name}</p>
									<p class="truncate font-mono text-[11px] text-muted-foreground">{field.normalized_name}</p>
								</div>
								<div class="flex shrink-0 items-center gap-2">
									{#if field.is_required}<span class="text-[10px] text-muted-foreground">Obligatoire</span>{/if}
									<span class="rounded-md bg-muted px-2 py-1 text-[11px] text-muted-foreground">{field.field_type}</span>
								</div>
							</div>
						{/each}
					</div>
				{:else}
					<p class="rounded-lg border border-dashed p-4 text-center text-sm text-muted-foreground">Aucun champ personnalisé.</p>
				{/if}
			</section>

			<section class="space-y-2 border-t pt-3">
				<h3 class="flex items-center gap-2 text-sm font-semibold"><Hash class="size-4 text-muted-foreground" /> Identifiants</h3>
				<p class="break-all rounded-md bg-muted/50 p-2 font-mono text-xs text-muted-foreground">{table.uuid}</p>
				<div class="grid gap-2 text-xs sm:grid-cols-2">
					<p><span class="text-muted-foreground">Créée le :</span> {formatDate(table.created_at)}</p>
					<p><span class="text-muted-foreground">Modifiée le :</span> {formatDate(table.updated_at)}</p>
				</div>
			</section>
		</div>
	</Dialog.Content>
</Dialog.Root>
