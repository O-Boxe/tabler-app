<script lang="ts">
	import { Check, ChevronRight, CircleAlert, LoaderCircle, Wrench } from '@lucide/svelte';
	import * as Collapsible from '#lib/components/ui/collapsible/index.js';

	let { name, arguments: args = {}, result, error, status = 'completed' }: {
		name: string; arguments?: unknown; result?: unknown; error?: string | null; status?: string;
	} = $props();
	let open = $state(status === 'running' || status === 'failed');
	$effect(() => { if (status === 'running' || status === 'failed') open = true; });
	const format = (value: unknown) => {
		try { return JSON.stringify(value ?? {}, null, 2); } catch { return String(value); }
	};
</script>

<Collapsible.Root bind:open class="rounded-lg border bg-background/70 px-3 py-2 text-xs">
	<Collapsible.Trigger class="flex w-full items-center gap-2 text-left font-medium">
		<Wrench class="size-3.5 text-primary" />
		<span class="min-w-0 flex-1 truncate font-mono">{name}</span>
		{#if status === 'running'}<LoaderCircle class="size-3.5 animate-spin text-muted-foreground" />
		{:else if status === 'failed'}<CircleAlert class="size-3.5 text-destructive" />
		{:else}<Check class="size-3.5 text-emerald-600" />{/if}
		<ChevronRight class="size-3.5 text-muted-foreground transition-transform" class:rotate-90={open} />
	</Collapsible.Trigger>
	<Collapsible.Content>
		<div class="mt-2 space-y-2 border-t pt-2">
			<div><p class="mb-1 text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">Arguments</p><pre class="max-h-48 overflow-auto whitespace-pre-wrap break-all rounded-md bg-muted/70 p-2 font-mono text-[11px] leading-relaxed">{format(args)}</pre></div>
			{#if result !== undefined}<div><p class="mb-1 text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">Résultat</p><pre class="max-h-64 overflow-auto whitespace-pre-wrap break-all rounded-md bg-muted/70 p-2 font-mono text-[11px] leading-relaxed">{format(result)}</pre></div>{/if}
			{#if error}<p class="text-destructive">{error}</p>{/if}
		</div>
	</Collapsible.Content>
</Collapsible.Root>
