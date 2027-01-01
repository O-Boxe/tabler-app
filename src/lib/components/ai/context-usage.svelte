<script lang="ts">
	import { Gauge } from '@lucide/svelte';
	import { Button } from '#lib/components/ui/button/index.js';
	import * as HoverCard from '#lib/components/ui/hover-card/index.js';
	import { Progress } from '#lib/components/ui/progress/index.js';

	let {
		inputTokens = 0,
		outputTokens = 0,
		limit = 0,
		cumulativeInputTokens = 0,
		cumulativeOutputTokens = 0,
		generationCount = 0,
		loading = false
	}: {
		inputTokens?: number;
		outputTokens?: number;
		limit?: number;
		cumulativeInputTokens?: number;
		cumulativeOutputTokens?: number;
		generationCount?: number;
		loading?: boolean;
	} = $props();
	const format = (value: number) => value >= 1000 ? `${(value / 1000).toFixed(1).replace(/\\.0$/, '')}k` : String(value);
	let percent = $derived(limit > 0 ? Math.min(100, Math.round((inputTokens / limit) * 100)) : 0);
</script>

<HoverCard.Root openDelay={100} closeDelay={100}>
	<HoverCard.Trigger>
		{#snippet child({ props })}
			<Button {...props} variant="outline" size="sm" class="h-7 gap-1.5 px-2 text-[11px]" disabled={loading || generationCount === 0}>
				<Gauge class="size-3.5" /> {#if loading}…{:else if generationCount === 0}Contexte —{:else}{percent}% contexte{/if}
			</Button>
		{/snippet}
	</HoverCard.Trigger>
	<HoverCard.Content class="w-72 space-y-3">
		<div class="space-y-1">
			<p class="text-sm font-medium">Contexte de la discussion</p>
			<p class="text-xs text-muted-foreground">Mesure de la dernière génération et cumul des tokens enregistrés pour cette discussion.</p>
		</div>
		{#if limit > 0}
			<div class="flex items-center justify-between gap-3 text-sm"><span class="font-medium">Dernière entrée</span><span class="text-muted-foreground">{format(inputTokens)} / {format(limit)}</span></div>
			<Progress value={percent} aria-label="Contexte utilisé lors de la dernière génération" />
		{:else}
			<p class="text-xs text-muted-foreground">La limite de contexte du modèle n’est pas disponible.</p>
		{/if}
		<div class="space-y-1 border-t pt-2 text-xs">
			<div class="flex justify-between"><span class="text-muted-foreground">Entrée, dernière génération</span><span>{inputTokens.toLocaleString('fr-FR')}</span></div>
			<div class="flex justify-between"><span class="text-muted-foreground">Sortie, dernière génération</span><span>{outputTokens.toLocaleString('fr-FR')}</span></div>
			<div class="flex justify-between"><span class="text-muted-foreground">Entrée cumulée</span><span>{cumulativeInputTokens.toLocaleString('fr-FR')}</span></div>
			<div class="flex justify-between"><span class="text-muted-foreground">Sortie cumulée</span><span>{cumulativeOutputTokens.toLocaleString('fr-FR')}</span></div>
			<div class="flex justify-between"><span class="text-muted-foreground">Générations enregistrées</span><span>{generationCount}</span></div>
		</div>
	</HoverCard.Content>
</HoverCard.Root>