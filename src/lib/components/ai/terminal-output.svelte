<script lang="ts">
	import { Terminal } from '@lucide/svelte';
	import * as Collapsible from '#lib/components/ui/collapsible/index.js';

	let { command, output = '', status = 'completed', error = '' }: { command: string; output?: string; status?: string; error?: string } = $props();
	let open = $state(status === 'running' || status === 'failed');
</script>

<Collapsible.Root bind:open class="rounded-lg border bg-background/70 px-3 py-2 text-xs">
	<Collapsible.Trigger class="flex w-full items-center gap-2 text-left font-medium">
		<Terminal class="size-3.5 text-muted-foreground" />
		<span class="min-w-0 flex-1 truncate font-mono">{command}</span>
		<span class="text-muted-foreground">{status === 'running' ? 'En cours' : status === 'failed' ? 'Échec' : 'Terminé'}</span>
	</Collapsible.Trigger>
	<Collapsible.Content>
		<pre class="mt-2 max-h-64 overflow-auto whitespace-pre-wrap break-all rounded-md bg-zinc-950 p-3 font-mono text-[11px] leading-relaxed text-zinc-100">{error || output || 'Aucune sortie.'}</pre>
	</Collapsible.Content>
</Collapsible.Root>
