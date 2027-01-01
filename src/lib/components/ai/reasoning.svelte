<script lang="ts">
	import BrainIcon from '@lucide/svelte/icons/brain';
	import LoaderCircleIcon from '@lucide/svelte/icons/loader-circle';
	import CheckIcon from '@lucide/svelte/icons/check';
	import * as Trace from '#lib/components/ui/trace/index.js';

	let { text = '', running = false }: { text?: string; running?: boolean } = $props();
	let open = $state(running);
	$effect(() => { if (running) open = true; });
</script>

<Trace.Root class="mb-3">
	<Trace.Collapsible bind:open>
		<Trace.CollapsibleTrigger>
			<Trace.Line status={running ? 'running' : undefined}>
				<Trace.Icon>
					{#if running}<LoaderCircleIcon class="animate-spin" />{:else if text}<BrainIcon />{:else}<CheckIcon />{/if}
				</Trace.Icon>
				<Trace.Title>{running ? 'Réflexion en cours' : 'Raisonnement'}</Trace.Title>
				{#if !running && text}<Trace.Description>Terminé</Trace.Description>{/if}
			</Trace.Line>
		</Trace.CollapsibleTrigger>
		<Trace.CollapsibleContent>
			<p class="whitespace-pre-wrap text-xs leading-relaxed">{text || 'Le modèle prépare son raisonnement…'}</p>
		</Trace.CollapsibleContent>
	</Trace.Collapsible>
</Trace.Root>
