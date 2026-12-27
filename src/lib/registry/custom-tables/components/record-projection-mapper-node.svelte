<script lang="ts">
	import { Braces, ChevronDown, ChevronRight, ListTree } from '@lucide/svelte';
	import RecordProjectionMapperNode from './record-projection-mapper-node.svelte';

	type ProjectionConfig = Record<string, unknown> | unknown[];
	type FieldOption = { value: string; label: string };

	let {
		value,
		options,
		depth = 0,
		onChange
	}: {
		value: unknown;
		options: FieldOption[];
		depth?: number;
		onChange: (value: unknown) => void;
	} = $props();

	const isArray = $derived(Array.isArray(value));
	const isObject = $derived(typeof value === 'object' && value !== null && !Array.isArray(value));
	const entries = $derived(
		isArray
			? (value as unknown[]).map((item, index) => [String(index), item] as const)
			: isObject
				? Object.entries(value as Record<string, unknown>)
				: []
	);
	let expanded = $state(true);

	function updateEntry(index: number, nextValue: unknown) {
		if (isArray) {
			const next = [...(value as unknown[])];
			next[index] = nextValue;
			onChange(next);
			return;
		}
		const next = { ...(value as Record<string, unknown>) };
		const key = entries[index]?.[0];
		next[key] = nextValue;
		onChange(next);
	}
</script>

{#if value === null || typeof value === 'string'}
	<div class="flex min-w-0 flex-wrap items-center gap-3 rounded-lg border bg-background px-3 py-2">
		<div class="min-w-0 flex-1">
			<p class="truncate text-xs font-medium">{typeof value === 'string' ? value : 'Champ à associer'}</p>
			<p class="text-[11px] text-muted-foreground">{typeof value === 'string' ? 'Association actuelle' : 'Aucune association'}</p>
		</div>
		<div class="w-full min-w-48 sm:w-64">
			<select
				class="h-9 w-full rounded-md border border-input bg-background px-3 text-xs outline-none focus-visible:ring-2 focus-visible:ring-ring"
				value={typeof value === 'string' ? value : ''}
				onchange={(event) => onChange(event.currentTarget.value || null)}
			>
				<option value="">Sélectionner un champ…</option>
				{#each options as option (option.value)}
					<option value={option.value}>{option.label}</option>
				{/each}
			</select>
		</div>
	</div>
{:else if isObject || isArray}
	<div class="min-w-0 space-y-2" style="margin-left: {depth === 0 ? 0 : 12}px">
		<div class="flex items-center gap-2 rounded-lg bg-muted/50 px-2 py-2">
			<button type="button" class="flex min-w-0 flex-1 items-center gap-2 text-left" onclick={() => (expanded = !expanded)}>
				{#if expanded}<ChevronDown class="size-3.5 shrink-0" />{:else}<ChevronRight class="size-3.5 shrink-0" />{/if}
				{#if isArray}<ListTree class="size-4 shrink-0 text-muted-foreground" />{:else}<Braces class="size-4 shrink-0 text-muted-foreground" />{/if}
				<span class="text-xs font-medium">{isArray ? 'Élément de tableau' : 'Objet'}</span>
				<span class="text-[11px] text-muted-foreground">{entries.length} propriété{entries.length > 1 ? 's' : ''}</span>
			</button>
		</div>
		{#if expanded}
			<div class="space-y-2 border-s-2 border-dashed ps-3">
				{#each entries as [key, child], index (key)}
					<div class="space-y-1">
						{#if !isArray}
							<p class="px-1 text-xs font-semibold text-foreground">{key}</p>
						{/if}
						<RecordProjectionMapperNode
							value={child}
							{options}
							depth={depth + 1}
							onChange={(next) => updateEntry(index, next)}
						/>
					</div>
				{/each}
			</div>
		{/if}
	</div>
{:else}
	<div class="rounded-md border border-dashed px-3 py-2 text-xs text-muted-foreground">
		Valeur non prise en charge dans la configuration.
	</div>
{/if}
