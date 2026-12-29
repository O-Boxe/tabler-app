<script>
	import Button from '#lib/components/ui/button/button.svelte';
	import * as DropdownMenu from '#lib/components/ui/dropdown-menu/index.js';
	import { Check, ChevronDown } from '@lucide/svelte';

	let { ctx } = $props();
</script>

<DropdownMenu.Root>
	<DropdownMenu.Trigger>
		{#snippet child({ props })}
			<Button {...props} variant="outline" size="xs" aria-label="Nombre de lignes">
				{ctx.limit} lignes
				<ChevronDown class="size-3" />
			</Button>
		{/snippet}
	</DropdownMenu.Trigger>
	<DropdownMenu.Content side="top" align="end">
		<DropdownMenu.Label>Nombre de lignes</DropdownMenu.Label>
		{#each ctx.pageSizeOptions as pageSize}
			<DropdownMenu.Item onclick={() => ctx.setLimit(pageSize)}>
				<span>{pageSize} lignes</span>
				{#if ctx.limit === pageSize}
					<Check class="ml-auto" />
				{/if}
			</DropdownMenu.Item>
		{/each}
	</DropdownMenu.Content>
</DropdownMenu.Root>
