<script lang="ts">
	import { Gauge } from '@lucide/svelte';
	import { Button } from '#lib/components/ui/button/index.js';
	import * as HoverCard from '#lib/components/ui/hover-card/index.js';
	import { Progress } from '#lib/components/ui/progress/index.js';

	let { inputTokens = 0, outputTokens = 0, limit = 0 }: { inputTokens?: number; outputTokens?: number; limit?: number } = $props();
	const format = (value: number) => value >= 1000 ? `${(value / 1000).toFixed(1).replace(/\\.0$/, '')}k` : String(value);
	let used = $derived(Math.max(0, inputTokens + outputTokens));
	let percent = $derived(limit > 0 ? Math.min(100, Math.round((inputTokens / limit) * 100)) : 0);
</script>

{#if limit > 0}
	<HoverCard.Root openDelay={100} closeDelay={100}>
		<HoverCard.Trigger>
			{#snippet child({ props })}
				<Button {...props} variant="outline" size="sm" class="h-7 gap-1.5 px-2 text-[11px]">
					<Gauge class="size-3.5" /> {percent}% contexte
				</Button>
			{/snippet}
		</HoverCard.Trigger>
		<HoverCard.Content class="w-64 space-y-3">
			<div class="flex items-center justify-between gap-3 text-sm"><span class="font-medium">Fenêtre de contexte</span><span class="text-muted-foreground">{format(inputTokens)} / {format(limit)}</span></div>
			<Progress value={percent} aria-label="Contexte utilisé" />
			<div class="space-y-1 text-xs">
				<div class="flex justify-between"><span class="text-muted-foreground">Entrée utilisée</span><span>{inputTokens.toLocaleString('fr-FR')}</span></div>
				<div class="flex justify-between"><span class="text-muted-foreground">Sortie générée</span><span>{outputTokens.toLocaleString('fr-FR')}</span></div>
				<div class="flex justify-between"><span class="text-muted-foreground">Limite du modèle</span><span>{limit.toLocaleString('fr-FR')}</span></div>
			</div>
		</HoverCard.Content>
	</HoverCard.Root>
{/if}
