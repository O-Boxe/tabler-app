<script lang="ts">
	import TerminalIcon from '@lucide/svelte/icons/terminal';
	import * as CodeBlock from '#lib/components/ui/code-block/index.js';

	let { command, output = '', status = 'completed', error = '' }: { command: string; output?: string; status?: string; error?: string } = $props();
	let content = $derived(error || output || 'Aucune sortie.');
</script>

<CodeBlock.Root size="sm" variant={status === 'failed' ? 'destructive' : 'default'}>
	<CodeBlock.Header>
		<CodeBlock.Title><TerminalIcon class="mr-1 inline size-4" />{command}</CodeBlock.Title>
		<CodeBlock.Actions><span class="text-xs text-muted-foreground">{status === 'running' ? 'En cours' : status === 'failed' ? 'Échec' : 'Terminé'}</span><CodeBlock.CopyButton value={content} /></CodeBlock.Actions>
	</CodeBlock.Header>
	<CodeBlock.Content code={content} wrap />
</CodeBlock.Root>
