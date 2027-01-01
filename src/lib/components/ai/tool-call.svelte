<script lang="ts">
	import CheckIcon from '@lucide/svelte/icons/check';
	import CircleAlertIcon from '@lucide/svelte/icons/circle-alert';
	import LoaderCircleIcon from '@lucide/svelte/icons/loader-circle';
	import WrenchIcon from '@lucide/svelte/icons/wrench';
	import * as Trace from '#lib/components/ui/trace/index.js';
	import * as CodeBlock from '#lib/components/ui/code-block/index.js';

	let { name, arguments: args = {}, result, error, status = 'completed' }: {
		name: string; arguments?: unknown; result?: unknown; error?: string | null; status?: string;
	} = $props();
	let open = $state(false);
	const format = (value: unknown) => {
		try { return typeof value === 'string' ? value : JSON.stringify(value ?? {}, null, 2); } catch { return String(value); }
	};
</script>

<Trace.Root class="relative z-10 w-full overflow-visible">
	<Trace.Collapsible bind:open>
		<Trace.CollapsibleTrigger class="sticky top-0 px-2 z-30 isolate w-full self-start shrink-0 rounded-md border border-border/70 bg-background py-2 shadow-sm">
			<Trace.Line status={status === 'running' ? 'running' : status === 'failed' ? 'error' : undefined}>
				<Trace.Icon>
					{#if status === 'running'}<LoaderCircleIcon class="animate-spin" />{:else if status === 'failed'}<CircleAlertIcon />{:else}<CheckIcon />{/if}
				</Trace.Icon>
				<Trace.Title class="font-mono">{name}</Trace.Title>
				<Trace.Description>{status === 'running' ? 'En cours' : status === 'failed' ? 'Échec' : 'Terminé'}</Trace.Description>
			</Trace.Line>
		</Trace.CollapsibleTrigger>
		<Trace.CollapsibleContent>
			<div class="space-y-2">
				<CodeBlock.Root size="sm">
					<CodeBlock.Header><CodeBlock.Title>Arguments</CodeBlock.Title><CodeBlock.Actions><CodeBlock.CopyButton value={format(args)} /></CodeBlock.Actions></CodeBlock.Header>
					<CodeBlock.Content code={format(args)} wrap />
				</CodeBlock.Root>
				{#if result !== undefined}
					<CodeBlock.Root size="sm">
						<CodeBlock.Header><CodeBlock.Title>Résultat</CodeBlock.Title><CodeBlock.Actions><CodeBlock.CopyButton value={format(result)} /></CodeBlock.Actions></CodeBlock.Header>
						<CodeBlock.Content code={format(result)} wrap />
					</CodeBlock.Root>
				{/if}
				{#if error}<p class="text-xs text-destructive">{error}</p>{/if}
			</div>
		</Trace.CollapsibleContent>
	</Trace.Collapsible>
</Trace.Root>
