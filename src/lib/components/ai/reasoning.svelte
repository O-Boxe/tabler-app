<script lang="ts">
	import { Brain, Check, LoaderCircle } from '@lucide/svelte';
	import * as Collapsible from '#lib/components/ui/collapsible/index.js';

	let { text = '', running = false }: { text?: string; running?: boolean } = $props();
	let open = $state(running);
	$effect(() => { if (running) open = true; });
</script>

<Collapsible.Root bind:open class="mb-3 rounded-lg border bg-background/70 px-3 py-2 text-xs">
	<Collapsible.Trigger class="flex w-full items-center gap-2 text-left font-medium text-muted-foreground">
		{#if running}<LoaderCircle class="size-3.5 animate-spin" />{:else}<Brain class="size-3.5" />{/if}
		<span class="flex-1">{running ? 'Réflexion en cours' : 'Raisonnement'}</span>
		{#if !running && text}<Check class="size-3.5 text-emerald-600" />{/if}
	</Collapsible.Trigger>
	<Collapsible.Content>
		<div class="mt-2 whitespace-pre-wrap border-t pt-2 leading-relaxed text-muted-foreground">{text || 'Le modèle prépare son raisonnement…'}</div>
	</Collapsible.Content>
</Collapsible.Root>
