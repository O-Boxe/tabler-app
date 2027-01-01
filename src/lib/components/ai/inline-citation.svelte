<script lang="ts">
	import Button from '#lib/components/ui/button/button.svelte';
	import * as HoverCard from '#lib/components/ui/hover-card/index.js';

	let {
		kind,
		label,
		tableId,
		recordId,
		onOpen
	}: {
		kind: 'table' | 'record';
		label: string;
		tableId: string;
		recordId?: string;
		onOpen: () => void;
	} = $props();

	const kindLabel = $derived(kind === 'record' ? 'Enregistrement' : 'Table');
	const identity = $derived(kind === 'record' ? `ID : ${recordId ?? '—'}` : `UUID : ${tableId}`);
</script>

<HoverCard.Root openDelay={180} closeDelay={100}>
	<HoverCard.Trigger
		class="mx-0.5 inline-flex h-auto max-w-full cursor-pointer items-center rounded-md border border-border bg-muted/60 px-1.5 py-0.5 align-baseline text-[0.88em] font-medium leading-normal text-primary transition-colors hover:bg-muted hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
		type="button"
		onclick={onOpen}
	>
		{label}
	</HoverCard.Trigger>
	<HoverCard.Content side="top" align="start" class="z-[100] w-64 border border-border bg-popover text-popover-foreground shadow-lg">
		<div class="space-y-1">
			<p class="text-xs font-medium text-muted-foreground">{kindLabel}</p>
			<p class="break-words font-semibold">{label}</p>
			<p class="break-all font-mono text-xs text-muted-foreground">{identity}</p>
			<p class="pt-1 text-xs text-muted-foreground">Cliquer pour ouvrir</p>
		</div>
	</HoverCard.Content>
</HoverCard.Root>
